const Bolsin = require("../../clases/Bolsin");
const ComisionMedica = require("../../clases/ComisionMedica");
const DetalleRemitos = require("../../clases/DetalleRemitos");
const Documentacion = require("../../clases/Documentacion");
const Empleado = require("../../clases/Empleado");
const Estado = require("../../clases/Estado");
const Remito = require("../../clases/Remito");
const TipoDocumentacion = require("../../clases/TipoDocumentacion");
const Usuario = require("../../clases/Usuario");
const { EnBolsinEnviado } = require("../../clases/EstadoDocumentacion");
const EstadoMapper = require("../mappers/EstadoMapper");

/**
 * Datos iniciales del sistema, construidos como objetos de dominio
 * (antes vivían en GestorRegistrarRecepcionBolsin#crearDatosEnMemoria).
 */
function crearDatosIniciales() {
  const cmVillaMaria = new ComisionMedica("CM 01", "Sede Villa María", "villamaria@comisionmedica.gob.ar", "Villa Maria", "0353-400000");
  const cmCordoba = new ComisionMedica("CM 02", "Av. Colon 123", "cordoba@comisionmedica.gob.ar", "Cordoba", "0351-400000");
  const cmRioCuarto = new ComisionMedica("CM 03", "Sobremonte 456", "riocuarto@comisionmedica.gob.ar", "Rio Cuarto", "0358-400000");
  const cmSanFrancisco = new ComisionMedica("CM 04", "Iturraspe 789", "sanfrancisco@comisionmedica.gob.ar", "San Francisco", "03564-400000");
  const cmCarlosPaz = new ComisionMedica("CM 05", "San Martin 321", "carlospaz@comisionmedica.gob.ar", "Carlos Paz", "03541-400000");
  const cmCentral = new ComisionMedica("CMC", "Sede Central", "central@comisionmedica.gob.ar", "Comisión Médica Central", "0351-400010", true);

  // Catálogo de estados: Bolsín y Remito como Estado simple; Documentación con todas las clases del State.
  const enviadoBolsin = new Estado("Bolsin", "Bolsin despachado desde CM origen", "Enviado");
  const recibidoBolsin = new Estado("Bolsin", "Bolsin recibido en CM destino", "Recibido en CM destino");
  const enviadoRemito = new Estado("Remito", "Remito asociado a un bolsin enviado", "En Bolsín Enviado");
  const estados = [
    enviadoBolsin,
    recibidoBolsin,
    enviadoRemito,
    new Estado("Remito", "Remito recibido y aceptado", "Recibido y Aceptado"),
    new Estado("Remito", "Remito con documentación faltante", "Recibido y Aceptado Parcial"),
    ...EstadoMapper.clasesEstadoDocumentacion().map((ClaseEstado) => new ClaseEstado()),
  ];

  const tipoOriginal = new TipoDocumentacion("Documentacion original recibida desde la CM origen", "Original");
  const tipoCopia = new TipoDocumentacion("Copia de documentacion respaldatoria", "Copia");

  const usuarios = [
    new Usuario(new Empleado("EB-1024", "Gomez", "ebolsines@comisionmedica.gob.ar", "Encargado de Bolsines", cmVillaMaria), "ebolsines"),
    new Usuario(new Empleado("EB-0001", "Luna", "bolsines.central@comisionmedica.gob.ar", "Encargado de Bolsines Central", cmCentral), "ebolsines.central"),
    new Usuario(new Empleado("EB-2030", "Paz", "bolsines.cordoba@comisionmedica.gob.ar", "Encargado de Bolsines Córdoba", cmCordoba), "ebolsines.cordoba"),
  ];

  const documento = (asunto, fecha, numero, tipo, area = null) =>
    new DetalleRemitos(area, new Documentacion(asunto, fecha, numero, tipo, new EnBolsinEnviado()));
  const remito = (fecha, numero, descripcion, detalles) => new Remito(fecha, numero, descripcion, enviadoRemito, detalles);
  const bolsin = (fecha, precinto, numero, peso, origen, destino, remitos) =>
    new Bolsin(fecha, precinto, numero, "", peso, origen, destino, enviadoBolsin, remitos);
  const remitoDePrueba = (numero, numeroDocumento, tipo, area = null) => {
    const fecha = "2026-06-20T08:25:00.000Z";
    return remito(fecha, numero, "Remito de prueba", [documento("Informe médico", fecha, numeroDocumento, tipo, area)]);
  };

  const bolsines = [
    // Destino Villa María (usuario «ebolsines»)
    bolsin("2026-06-20T08:30:00.000Z", "B-9843-XC", "BOLSIN-9843", 1.7, cmCordoba, cmVillaMaria, [
      remito("2026-06-20T08:10:00.000Z", "RM-2023-00124", "Remito asociado al bolsin B-9843-XC", [
        documento("Expediente Medico Junta Medica #445", "2026-06-19T12:00:00.000Z", "DOC-445", tipoOriginal),
        documento("Estudios Complementarios (Rayos X)", "2026-06-19T12:15:00.000Z", "DOC-446", tipoCopia),
      ]),
      remito("2026-06-20T08:20:00.000Z", "RM-2023-00125", "Remito asociado al bolsin B-9843-XC", [
        documento("Informe de Evaluacion Medica Laboral", "2026-06-19T12:30:00.000Z", "DOC-447", tipoOriginal),
      ]),
    ]),
    bolsin("2026-06-20T08:35:00.000Z", "B-8821-KL", "BOLSIN-8821", 1.2, cmRioCuarto, cmVillaMaria,
      [remitoDePrueba("RM-2023-00126", "DOC-448", tipoOriginal)]),
    bolsin("2026-06-20T08:40:00.000Z", "B-7734-MN", "BOLSIN-7734", 1.4, cmSanFrancisco, cmVillaMaria,
      [remitoDePrueba("RM-2023-00127", "DOC-449", tipoCopia)]),
    bolsin("2026-06-20T08:45:00.000Z", "B-6612-PQ", "BOLSIN-6612", 1.1, cmCarlosPaz, cmVillaMaria,
      [remitoDePrueba("RM-2023-00128", "DOC-450", tipoOriginal)]),
    // Origen Villa María: no debe listarse para su propio usuario
    bolsin("2026-06-20T08:50:00.000Z", "B-7000-SL", "BOLSIN-7000", 1.0, cmVillaMaria, cmCordoba,
      [remitoDePrueba("RM-2023-00129", "DOC-451", tipoOriginal)]),

    // Destino Comisión Médica Central (usuario «ebolsines.central»): documentación con área de destino
    bolsin("2026-06-20T09:30:00.000Z", "C-9843-XC", "BOLSIN-9943", 1.7, cmCordoba, cmCentral, [
      remito("2026-06-20T09:10:00.000Z", "RM-2023-00224", "Remito asociado al bolsin C-9843-XC", [
        documento("Expediente Medico Junta Medica #545", "2026-06-19T13:00:00.000Z", "DOC-545", tipoOriginal, "Mesa de Entradas"),
        documento("Estudios Complementarios (Ecografía)", "2026-06-19T13:15:00.000Z", "DOC-546", tipoCopia, "Área de Evaluaciones"),
      ]),
      remito("2026-06-20T09:20:00.000Z", "RM-2023-00225", "Remito asociado al bolsin C-9843-XC", [
        documento("Informe de Evaluacion Medica Laboral", "2026-06-19T13:30:00.000Z", "DOC-547", tipoOriginal, "Área de Evaluaciones"),
      ]),
    ]),
    bolsin("2026-06-20T09:35:00.000Z", "C-8821-KL", "BOLSIN-9921", 1.2, cmRioCuarto, cmCentral,
      [remitoDePrueba("RM-2023-00226", "DOC-548", tipoOriginal, "Mesa de Entradas")]),
  ];

  return { estados, usuarios, bolsines };
}

/** Persiste los datos iniciales a través de los repositorios. */
async function sembrar(repositorios) {
  const { estados, usuarios, bolsines } = crearDatosIniciales();
  for (const estado of estados) await repositorios.estados.guardar(estado);
  for (const usuario of usuarios) await repositorios.usuarios.guardar(usuario);
  for (const bolsin of bolsines) await repositorios.bolsines.guardar(bolsin);
}

module.exports = { crearDatosIniciales, sembrar };
