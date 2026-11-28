const assert = require("node:assert/strict");
const test = require("node:test");
const GestorRegistrarRecepcionBolsin = require("../gestor/GestorRegistrarRecepcionBolsin");
const NotificadorRecepcionBolsin = require("../clases/NotificadorRecepcionBolsin");
const Bolsin = require("../clases/Bolsin");
const CambioEstadoBolsin = require("../clases/CambioEstadoBolsin");
const CambioEstadoRemito = require("../clases/CambioEstadoRemito");
const CambioEstadoDocumentacion = require("../clases/CambioEstadoDocumentacion");
const ComisionMedica = require("../clases/ComisionMedica");
const DetalleRemitos = require("../clases/DetalleRemitos");
const Documentacion = require("../clases/Documentacion");
const Empleado = require("../clases/Empleado");
const Estado = require("../clases/Estado");
const Remito = require("../clases/Remito");
const TipoDocumentacion = require("../clases/TipoDocumentacion");
const { EnBolsinEnviado, RecibidaYAceptada } = require("../clases/EstadoDocumentacion");

const precinto = "B-9843-XC";
const fecha = "2026-06-20T12:00:00Z";

function registrar(gestor, opcionRecepcionBolsin, documentosAfectados = []) {
  assert.equal(gestor.solicitarConfirmacionOpc(precinto, opcionRecepcionBolsin, documentosAfectados).requiereConfirmacion, true);
  const resultado = gestor.tomarConfirmacionOpc(precinto, opcionRecepcionBolsin, true, documentosAfectados);
  assert.equal(resultado.registrado, true, resultado.mensaje);
  return resultado;
}

function estadosPorDocumento(resultado) {
  return Object.fromEntries(resultado.remitos.flatMap((remito) => remito.documentacion.map(({ documentacion }) =>
    [documentacion.numero, documentacion.estado])));
}

test("Villa María recibe por destino y el detalle recorre los documentos de ambos remitos", () => {
  const gestor = new GestorRegistrarRecepcionBolsin();
  const { bolsinesEstadoEnviado, cmUsuarioLog } = gestor.registrarRecepcionBolsin();
  assert.equal(cmUsuarioLog.nombre, "Villa Maria");
  assert.ok(bolsinesEstadoEnviado.some((bolsin) => bolsin.numeroPrecinto === precinto && bolsin.origen === "Cordoba"));
  assert.ok(bolsinesEstadoEnviado.every((bolsin) => bolsin.cmDestino === cmUsuarioLog.nombre && bolsin.estado === "Enviado"));
  assert.deepEqual(gestor.buscarRemitosAsociadosABolsin("B-7000-SL"), []);
  const remitos = gestor.buscarRemitosAsociadosABolsin(precinto);
  assert.deepEqual(remitos.map((remito) => remito.documentacion.length), [2, 1]);
  assert.deepEqual(remitos[0].documentacion.map(({ documentacion }) => documentacion.tipoDocumentacion), ["Original", "Copia"]);
});

test("la recepción básica cierra un historial por entidad y notifica el resultado a origen", (contexto) => {
  const tiposDeCambio = [CambioEstadoBolsin, CambioEstadoRemito, CambioEstadoDocumentacion];
  const cierres = tiposDeCambio.map(({ prototype }) => contexto.mock.method(prototype, "setFechaHoraFin"));
  const notificador = new NotificadorRecepcionBolsin();
  const gestor = new GestorRegistrarRecepcionBolsin(null, { notificador });
  const resultado = registrar(gestor, "contenido_igual");
  assert.equal(resultado.bolsin.estado, "Recibido en CM destino");
  assert.equal(resultado.bolsin.responsableCE, "Encargado de Bolsines");
  assert.ok(resultado.remitos.every((remito) => remito.estado === "Recibido y Aceptado"));
  assert.deepEqual(Object.values(estadosPorDocumento(resultado)), Array(3).fill("Recibida y Aceptada"));
  assert.ok(resultado.remitos.flatMap((r) => r.documentacion).every(({ documentacion }) =>
    documentacion.responsableCE === resultado.bolsin.responsableCE));
  assert.deepEqual(cierres.map((metodo) => metodo.mock.calls.length), [1, 2, 3]);
  assert.ok(cierres.flatMap((metodo) => metodo.mock.calls).every((llamada) =>
    llamada.arguments[0] === resultado.fechaHoraActual));
  assert.deepEqual(notificador.getNotificaciones()[0].remitos, resultado.remitos);
  assert.equal(notificador.getNotificaciones()[0].destinatario, "cordoba@comisionmedica.gob.ar");
  assert.equal(gestor.tomarConfirmacionOpc(precinto, "contenido_igual", true).registrado, false);
  assert.equal(notificador.getNotificaciones().length, 1);
});

test("faltantes y rechazo afectan sólo a los documentos marcados y a su remito según la regla acordada", () => {
  for (const [opcion, estadoDocumento, estadoRemito] of [
    ["falta_documentacion", "No Recibida", "Recibido y Aceptado Parcial"],
    ["documentacion_no_corresponde", "Recibida y Rechazada", "En Bolsín Enviado"],
  ]) {
    const resultado = registrar(new GestorRegistrarRecepcionBolsin(), opcion, ["DOC-445"]);
    assert.deepEqual(estadosPorDocumento(resultado), {
      "DOC-445": estadoDocumento, "DOC-446": "Recibida y Aceptada", "DOC-447": "Recibida y Aceptada",
    });
    assert.deepEqual(resultado.remitos.map((remito) => remito.estado), [estadoRemito, "Recibido y Aceptado"]);
  }
});

test("la redirección exige la comisión central y deja pendiente la verificación del área", () => {
  const opcion = "redirigir_documentacion";
  const local = new GestorRegistrarRecepcionBolsin();
  assert.equal(local.solicitarConfirmacionOpc(precinto, opcion, ["DOC-447"]).requiereConfirmacion, false);
  const central = new GestorRegistrarRecepcionBolsin(null, { usarComisionMedicaCentral: true });
  const resultado = registrar(central, opcion, ["DOC-447"]);
  assert.deepEqual(resultado.remitos.map((remito) => remito.estado), ["Recibido y Aceptado", "En Bolsín Enviado"]);
  assert.equal(estadosPorDocumento(resultado)["DOC-447"], "Para Redirigir");
});

test("rechaza selección inválida, duplicados, confirmación sin solicitud y cambios en lo confirmado", () => {
  const notificador = new NotificadorRecepcionBolsin();
  const gestor = new GestorRegistrarRecepcionBolsin(null, { notificador });
  for (const [numero, opcion, documentos] of [
    ["inexistente", "contenido_igual", []], ["B-7000-SL", "contenido_igual", []],
    [precinto, "invalida", []], [precinto, "falta_documentacion", []],
    [precinto, "falta_documentacion", ["DOC-445", "DOC-445"]],
    [precinto, "falta_documentacion", ["DOC-450"]],
  ]) {
    assert.equal(gestor.solicitarConfirmacionOpc(numero, opcion, documentos).requiereConfirmacion, false);
  }
  assert.equal(gestor.tomarConfirmacionOpc(precinto, "contenido_igual", true).registrado, false);
  for (const valor of [false, "false"]) {
    gestor.solicitarConfirmacionOpc(precinto, "contenido_igual");
    assert.equal(gestor.tomarConfirmacionOpc(precinto, "contenido_igual", valor).registrado, false);
  }
  gestor.solicitarConfirmacionOpc(precinto, "falta_documentacion", ["DOC-445"]);
  assert.equal(gestor.tomarConfirmacionOpc(precinto, "falta_documentacion", true, ["DOC-446"]).registrado, false);
  assert.equal(gestor.buscarRemitosAsociadosABolsin(precinto)[0].estado, "En Bolsín Enviado");
  assert.equal(notificador.getNotificaciones().length, 0);
});

test("un documento que no admite recibir detiene el registro completo", () => {
  const origen = new ComisionMedica("1", "", "", "Origen", "");
  const destino = new ComisionMedica("2", "", "", "Destino", "");
  const responsable = new Empleado("1", "", "", "Responsable", destino);
  const remitido = new Estado("Remito", "", "En Bolsín Enviado");
  const enviado = new Estado("Bolsin", "", "Enviado");
  const recibido = new Estado("Bolsin", "", "Recibido en CM destino");
  const aceptado = new Estado("Remito", "", "Recibido y Aceptado");
  const tipo = new TipoDocumentacion("", "Original");
  const documentoValido = new Documentacion("Primero", fecha, "D1", tipo, new EnBolsinEnviado());
  const documentoInvalido = new Documentacion("Segundo", fecha, "D2", tipo, new RecibidaYAceptada());
  const remito = new Remito(fecha, "R1", "", remitido, [
    new DetalleRemitos(null, documentoValido), new DetalleRemitos(null, documentoInvalido),
  ]);
  const bolsin = new Bolsin(fecha, "P", "B", "", 1, origen, destino, enviado, [remito]);
  assert.deepEqual(destino.getEmpleados(), [responsable]);
  const datosRecepcion = bolsin.validarRecepcion("contenido_igual", []);
  assert.throws(() => bolsin.registrarRecepcion(recibido, fecha, responsable, { aceptado }, datosRecepcion), /no está permitida/);
  assert.equal(bolsin.getEstadoActualNombre(), "Enviado");
  assert.equal(remito.getDatos().estado, "En Bolsín Enviado");
  assert.equal(documentoValido.getDatos().estado, "En Bolsín Enviado");
});

test("State protege el historial y respeta las transiciones de redirección, revisión y baja", () => {
  const tipo = new TipoDocumentacion("", "Original");
  const responsable = { getNombre: () => "Responsable de prueba" };
  const documento = new Documentacion("Documento", fecha, "D1", tipo);
  assert.throws(() => documento.setEstado(new RecibidaYAceptada(), fecha), /evento de documentación/);
  documento.remitar(fecha, responsable);
  assert.throws(() => documento.agregarABolsin(false, fecha, responsable), /no está permitida/);
  documento.agregarABolsin(true, fecha, responsable);
  documento.modificarDocEnBolsin(true, fecha, responsable);
  documento.enviar(fecha, responsable);
  assert.throws(() => documento.aceptar(true, fecha, responsable), /no está permitida/);
  documento.recibir({ situacion: "redirigir_documentacion", esComisionMedicaCentral: true, areaCMDestino: "Archivo" }, fecha, responsable);
  documento.rechazar(false, fecha, responsable);
  documento.corregir(fecha, responsable);
  documento.darDebaja(fecha, responsable);
  assert.equal(documento.getDatos().estado, "De Baja");
  assert.throws(() => documento.remitar(fecha, responsable), /no está permitida/);
});

test("una falla de notificación informa el incidente después de registrar la recepción", () => {
  const notificador = { notificarRecepcion() { throw new Error("Correo no disponible"); } };
  const gestor = new GestorRegistrarRecepcionBolsin(null, { notificador });
  const resultado = registrar(gestor, "contenido_igual");
  assert.equal(resultado.notificacion, "fallida");
  assert.equal(resultado.bolsin.estado, "Recibido en CM destino");
  assert.ok(!gestor.buscarBolsinesEstadoEnviado().some((bolsin) => bolsin.getNumeroPrecinto() === precinto));
});
