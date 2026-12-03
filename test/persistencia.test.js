const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const GestorRegistrarRecepcionBolsin = require("../gestor/GestorRegistrarRecepcionBolsin");
const CambioEstadoDocumentacion = require("../clases/CambioEstadoDocumentacion");
const Sesion = require("../clases/Sesion");
const { NoRecibida, RecibidaYAceptada } = require("../clases/EstadoDocumentacion");
const { crearPersistencia } = require("../persistencia");

const precinto = "B-9843-XC";

async function abrir(contexto, storage = ":memory:") {
  const persistencia = crearPersistencia({ storage });
  await persistencia.inicializar();
  contexto.after(() => persistencia.cerrar());
  return persistencia;
}

async function crearGestor(persistencia, nombreUsuario = "ebolsines") {
  const usuario = await persistencia.repositorios.usuarios.buscarPorNombreUsuario(nombreUsuario);
  return new GestorRegistrarRecepcionBolsin(null, {
    sesion: new Sesion(new Date().toISOString(), usuario),
    bolsinRepositorio: persistencia.repositorios.bolsines,
    estadoRepositorio: persistencia.repositorios.estados,
  });
}

async function registrar(gestor, opcion, documentos = []) {
  await gestor.solicitarConfirmacionOpc(precinto, opcion, documentos);
  return gestor.tomarConfirmacionOpc(precinto, opcion, true, documentos);
}

const documentos = (bolsin) => bolsin.getRemitos().flatMap((remito) =>
  remito.getDetalleRemitos().map((detalle) => detalle.getDocumentacion()));
const estadoActual = (entidad) => entidad.getCambiosEstado().find((cambio) => cambio.sosActual()).getEstado();

test("la recepción queda guardada en el archivo y se recupera al reabrir la base", async (contexto) => {
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "ppai-"));
  contexto.after(() => fs.rmSync(carpeta, { recursive: true, force: true }));
  const storage = path.join(carpeta, "ppai.sqlite");

  const primera = crearPersistencia({ storage });
  await primera.inicializar();
  const resultado = await registrar(await crearGestor(primera), "falta_documentacion", ["DOC-445"]);
  assert.equal(resultado.registrado, true, resultado.mensaje);
  await primera.cerrar();

  const segunda = await abrir(contexto, storage);
  const bolsin = await segunda.repositorios.bolsines.buscarPorPrecinto(precinto);
  assert.equal(bolsin.getEstadoActualNombre(), "Recibido en CM destino");
  assert.equal(bolsin.mostrarDatos().responsableCE, "Encargado de Bolsines");

  const historial = bolsin.getCambiosEstado();
  assert.deepEqual(historial.map((cambio) => cambio.getEstado().getNombre()), ["Enviado", "Recibido en CM destino"]);
  assert.equal(historial[0].getFechaHoraFin(), resultado.fechaHoraActual);
  assert.equal(historial[1].getFechaHoraFin(), null);

  assert.deepEqual(bolsin.getRemitos().map((remito) => remito.getDatos().estado),
    ["Recibido y Aceptado Parcial", "Recibido y Aceptado"]);
  const [faltante, ...recibidos] = documentos(bolsin);
  assert.ok(estadoActual(faltante) instanceof NoRecibida);
  assert.ok(recibidos.every((documento) => estadoActual(documento) instanceof RecibidaYAceptada));

  const gestor = await crearGestor(segunda);
  assert.ok(!(await gestor.buscarBolsinesEstadoEnviado()).some((b) => b.getNumeroPrecinto() === precinto));
});

test("el State rehidratado sigue validando transiciones", async (contexto) => {
  const persistencia = await abrir(contexto);
  const bolsin = await persistencia.repositorios.bolsines.buscarPorPrecinto(precinto);
  const [documento] = documentos(bolsin);
  assert.equal(documento.getDatos().estado, "En Bolsín Enviado");
  assert.throws(() => documento.remitar(new Date().toISOString()), /no está permitida/);
});

test("si falla una escritura, la transacción no deja la recepción a medias", async (contexto) => {
  const persistencia = await abrir(contexto);
  const gestor = await crearGestor(persistencia);
  const fallo = contexto.mock.method(CambioEstadoDocumentacion.prototype, "getFechaHoraInicio", () => null);

  const fallida = await registrar(gestor, "contenido_igual");
  assert.equal(fallida.registrado, false);

  const bolsin = await persistencia.repositorios.bolsines.buscarPorPrecinto(precinto);
  assert.equal(bolsin.getEstadoActualNombre(), "Enviado");
  assert.equal(bolsin.getCambiosEstado().length, 1);
  assert.ok(bolsin.getRemitos().every((remito) => remito.getDatos().estado === "En Bolsín Enviado"));
  assert.ok(documentos(bolsin).every((documento) => documento.getDatos().estado === "En Bolsín Enviado"));

  fallo.mock.restore();
  const exitosa = await registrar(gestor, "contenido_igual");
  assert.equal(exitosa.registrado, true, exitosa.mensaje);
});
