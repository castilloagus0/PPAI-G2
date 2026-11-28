const Bolsin = require("../clases/Bolsin");
const ComisionMedica = require("../clases/ComisionMedica");
const DetalleRemitos = require("../clases/DetalleRemitos");
const Documentacion = require("../clases/Documentacion");
const Empleado = require("../clases/Empleado");
const Estado = require("../clases/Estado");
const Remitos = require("../clases/Remito");
const Sesion = require("../clases/Sesion");
const TipoDocumentacion = require("../clases/TipoDocumentacion");
const Usuario = require("../clases/Usuario");
const { EnBolsinEnviado } = require("../clases/EstadoDocumentacion");
const NotificadorRecepcionBolsin = require("../clases/NotificadorRecepcionBolsin");

class GestorRegistrarRecepcionBolsin {
  #pantallaRegistrarRecepcionBolsin;
  #CMUsuarioLog;
  #bolsinesEstadoEnviado;
  #remitosAsociadosABolsin;
  #fechaHoraActual;
  #estadoAnteriorBolsin;
  #estadoNuevoBolsin;
  #estadoAnteriorRemito;
  #estadoNuevoRemito;
  #estadoAnteriorDocumentacion;
  #estadoNuevoDocumentacion;
  #sesion;
  #bolsines;
  #estadoEnviadoBolsin;
  #estadoRecibidoCMDestino;
  #estadoEnviadoRemito;
  #estadoRecibidoAceptadoRemito;
  #estadoEnviadaDocumentacion;
  #estadoRecibidaAceptadaDocumentacion;
  #opcionRecepcionBolsin;
  #confirmacionPendiente;
  #estadoRecibidoAceptadoParcialRemito;
  #notificador;

  constructor(pantallaRegistrarRecepcionBolsin = null, {
    usarComisionMedicaCentral = false,
    notificador = new NotificadorRecepcionBolsin(),
  } = {}) {
    this.#pantallaRegistrarRecepcionBolsin = pantallaRegistrarRecepcionBolsin;
    this.#CMUsuarioLog = null;
    this.#bolsinesEstadoEnviado = [];
    this.#remitosAsociadosABolsin = [];
    this.#fechaHoraActual = null;
    this.#estadoAnteriorBolsin = null;
    this.#estadoNuevoBolsin = null;
    this.#estadoAnteriorRemito = null;
    this.#estadoNuevoRemito = null;
    this.#estadoAnteriorDocumentacion = null;
    this.#estadoNuevoDocumentacion = null;
    this.#estadoRecibidaAceptadaDocumentacion = null;
    this.#sesion = null;
    this.#bolsines = [];
    this.#opcionRecepcionBolsin = null;
    this.#confirmacionPendiente = null;
    this.#notificador = notificador;

    this.#crearDatosEnMemoria(usarComisionMedicaCentral);
  }

  registrarRecepcionBolsin() {
    this.buscarCMUsuario();
    this.buscarBolsinesEstadoEnviado();
    return {
      cmUsuarioLog: this.#CMUsuarioLog,
      bolsinesEstadoEnviado: this.#bolsinesEstadoEnviado.map((bolsin) =>
        bolsin.mostrarDatos()
      ),
      opcionesRecepcionBolsin: this.#obtenerOpcionesRecepcion(),
    };
  }

  buscarCMUsuario() {
    const usuario = this.#sesion.getUsuarioLog();
    const empleado = usuario.getEmpleado();
    const comisionMedica = empleado.getCM();
    this.#CMUsuarioLog = {
      codigo: comisionMedica.getCodigo(),
      nombre: comisionMedica.getNombre(),
      esCentral: comisionMedica.esComisionMedicaCentral(),
    };
    return this.#CMUsuarioLog;
  }

  buscarBolsinesEstadoEnviado() {
    const comisionMedicaUsuario = this.#sesion.conocerEmpleado().getCM();
    this.#bolsinesEstadoEnviado = comisionMedicaUsuario.buscarBolsinesEstadoEnviado(this.#bolsines);
    return this.#bolsinesEstadoEnviado;
  }

  buscarRemitosAsociadosABolsin(numeroPrecinto) {
    const bolsin = this.#buscarBolsinPorPrecinto(numeroPrecinto, this.buscarBolsinesEstadoEnviado());
    this.#remitosAsociadosABolsin = bolsin ? bolsin.getRemitos() : [];
    return bolsin ? bolsin.buscarDatosRemitos() : [];
  }

  solicitarConfirmacionOpc(numeroPrecinto, opcionRecepcionBolsin, documentosAfectados = []) {
    this.#confirmacionPendiente = null;
    try {
      const { bolsin, opcion, seleccion } = this.#validarSeleccion(numeroPrecinto, opcionRecepcionBolsin, documentosAfectados);
      this.#confirmacionPendiente = seleccion;
      const detalle = documentosAfectados.length ? ` Documentos: ${documentosAfectados.join(", ")}.` : "";
      return {
        requiereConfirmacion: true,
        bolsin: bolsin.mostrarDatos(),
        opcionRecepcionBolsin: opcion,
        mensaje: `¿Confirmás la recepción del precinto ${numeroPrecinto}? ${opcion.descripcion}${detalle}`,
      };
    } catch (error) {
      return { requiereConfirmacion: false, bolsin: null, opcionRecepcionBolsin: null, mensaje: error.message };
    }
  }

  tomarConfirmacionOpc(numeroPrecinto, opcionRecepcionBolsin, confirmado, documentosAfectados = []) {
    const pendiente = this.#confirmacionPendiente;
    this.#confirmacionPendiente = null;
    if (confirmado !== true) {
      return { registrado: false, mensaje: "La recepción no fue confirmada." };
    }

    let bolsin;
    try {
      const validacion = this.#validarSeleccion(numeroPrecinto, opcionRecepcionBolsin, documentosAfectados);
      if (validacion.seleccion !== pendiente) {
        throw new Error("Solicitá la confirmación para el bolsín y los documentos seleccionados.");
      }
      bolsin = validacion.bolsin;
      this.#opcionRecepcionBolsin = opcionRecepcionBolsin;
      if (!this.actualizarEstadoBolsin(numeroPrecinto, validacion)) {
        throw new Error("No se pudo registrar la recepción.");
      }
    } catch (error) {
      return { registrado: false, mensaje: error.message };
    }

    const resultado = this.finCU(numeroPrecinto);
    try {
      resultado.notificacion = this.#notificador.notificarRecepcion(bolsin.getCmOrigen(), resultado);
      if (resultado.notificacion === "simulada") {
        resultado.mensaje = "Recepción registrada. Aviso a la comisión de origen simulado.";
      }
    } catch {
      resultado.notificacion = "fallida";
      resultado.mensaje = "Recepción registrada. No se pudo notificar a la comisión de origen.";
    }
    return resultado;
  }

  actualizarEstadoBolsin(numeroPrecinto, validacion) {
    if (!validacion || validacion.bolsin.getNumeroPrecinto() !== numeroPrecinto) return false;
    const { bolsin, datosRecepcion } = validacion;
    const fechaHoraActual = this.obtenerFechaHoraActual();
    const responsableCE = this.#sesion.conocerEmpleado();
    const estadosBolsin = [this.#estadoEnviadoBolsin, this.#estadoRecibidoCMDestino];
    const estadoRecibido = estadosBolsin.find((estado) => estado.esAmbitoBolsin() && estado.esRecibido());
    const estadosRemito = { aceptado: this.#estadoRecibidoAceptadoRemito };
    if (this.#opcionRecepcionBolsin === "falta_documentacion") {
      estadosRemito.parcial = this.#estadoRecibidoAceptadoParcialRemito;
    }
    const resultado = bolsin.registrarRecepcion(estadoRecibido, fechaHoraActual, responsableCE, estadosRemito, datosRecepcion);
    this.#fechaHoraActual = fechaHoraActual;
    this.#estadoAnteriorBolsin = resultado.estadoAnterior;
    this.#estadoNuevoBolsin = resultado.estadoNuevo;
    this.#estadoAnteriorRemito = resultado.remitos.map((remito) => remito.estadoAnterior);
    this.#estadoNuevoRemito = resultado.remitos.map((remito) => remito.estadoNuevo);
    const documentos = resultado.remitos.flatMap((remito) => remito.documentos);
    this.#estadoAnteriorDocumentacion = documentos.map((documento) => documento.estadoAnterior);
    this.#estadoNuevoDocumentacion = documentos.map((documento) => documento.estadoNuevo);
    this.#estadoRecibidaAceptadaDocumentacion = this.#estadoNuevoDocumentacion.find((estado) =>
      estado.esRecibidoAceptado()
    ) ?? null;
    return true;
  }

  obtenerFechaHoraActual() {
    return new Date().toISOString();
  }

  finCU(numeroPrecinto) {
    const bolsin = this.#buscarBolsinPorPrecinto(numeroPrecinto);
    return {
      registrado: true,
      mensaje: "La ejecucion exitosa del caso de uso queda registrada.",
      bolsin: bolsin ? bolsin.mostrarDatos() : null,
      remitos: bolsin
        ? bolsin.getRemitos().map((remito) => remito.getDatos())
        : [],
      fechaHoraActual: this.#fechaHoraActual,
    };
  }

  #crearDatosEnMemoria(usarComisionMedicaCentral) {
    const cmVillaMaria = new ComisionMedica(
      "CM 01",
      "Sede Villa María",
      "villamaria@comisionmedica.gob.ar",
      "Villa Maria",
      "0353-400000"
    );
    const cmCordoba = new ComisionMedica(
      "CM 02",
      "Av. Colon 123",
      "cordoba@comisionmedica.gob.ar",
      "Cordoba",
      "0351-400000"
    );
    const cmRioCuarto = new ComisionMedica(
      "CM 03",
      "Sobremonte 456",
      "riocuarto@comisionmedica.gob.ar",
      "Rio Cuarto",
      "0358-400000"
    );
    const cmSanFrancisco = new ComisionMedica(
      "CM 04",
      "Iturraspe 789",
      "sanfrancisco@comisionmedica.gob.ar",
      "San Francisco",
      "03564-400000"
    );
    const cmCarlosPaz = new ComisionMedica(
      "CM 05",
      "San Martin 321",
      "carlospaz@comisionmedica.gob.ar",
      "Carlos Paz",
      "03541-400000"
    );
    const comisionMedicaCentral = new ComisionMedica(
      "CMC", "Sede Central", "central@comisionmedica.gob.ar", "Comisión Médica Central", "0351-400010", true
    );
    const comisionMedicaUsuario = usarComisionMedicaCentral ? comisionMedicaCentral : cmVillaMaria;

    this.#estadoEnviadoBolsin = new Estado(
      "Bolsin",
      "Bolsin despachado desde CM origen",
      "Enviado"
    );
    this.#estadoRecibidoCMDestino = new Estado(
      "Bolsin",
      "Bolsin recibido en CM destino",
      "Recibido en CM destino"
    );
    this.#estadoEnviadoRemito = new Estado(
      "Remito",
      "Remito asociado a un bolsin enviado",
      "En Bolsín Enviado"
    );
    this.#estadoRecibidoAceptadoRemito = new Estado(
      "Remito",
      "Remito recibido y aceptado",
      "Recibido y Aceptado"
    );
    this.#estadoRecibidoAceptadoParcialRemito = new Estado(
      "Remito", "Remito con documentación faltante", "Recibido y Aceptado Parcial"
    );
    this.#estadoEnviadaDocumentacion = new EnBolsinEnviado();

    const tipoOriginal = new TipoDocumentacion(
      "Documentacion original recibida desde la CM origen",
      "Original"
    );
    const tipoCopia = new TipoDocumentacion(
      "Copia de documentacion respaldatoria",
      "Copia"
    );

    const empleado = new Empleado(
      "EB-1024",
      "Gomez",
      "ebolsines@comisionmedica.gob.ar",
      "Encargado de Bolsines",
      comisionMedicaUsuario
    );
    // El empleado de origen se registra en su comisión al ser asignado a ella.
    new Empleado("EB-2030", "Paz", "bolsines.cordoba@comisionmedica.gob.ar", "Encargado de Bolsines Córdoba", cmCordoba);
    const usuario = new Usuario(empleado);
    this.#sesion = new Sesion("2026-06-20T09:00:00.000Z", usuario);

    const remito00124 = new Remitos(
      "2026-06-20T08:10:00.000Z",
      "RM-2023-00124",
      "Remito asociado al bolsin B-9843-XC",
      this.#estadoEnviadoRemito,
      [
        new DetalleRemitos(
          usarComisionMedicaCentral ? "Mesa de Entradas" : null,
          new Documentacion(
            "Expediente Medico Junta Medica #445",
            "2026-06-19T12:00:00.000Z",
            "DOC-445",
            tipoOriginal,
            this.#estadoEnviadaDocumentacion
          )
        ),
        new DetalleRemitos(
          usarComisionMedicaCentral ? "Área de Evaluaciones" : null,
          new Documentacion(
            "Estudios Complementarios (Rayos X)",
            "2026-06-19T12:15:00.000Z",
            "DOC-446",
            tipoCopia,
            this.#estadoEnviadaDocumentacion
          )
        ),
      ]
    );

    const remito00125 = new Remitos(
      "2026-06-20T08:20:00.000Z",
      "RM-2023-00125",
      "Remito asociado al bolsin B-9843-XC",
      this.#estadoEnviadoRemito,
      [
        new DetalleRemitos(
          usarComisionMedicaCentral ? "Área de Evaluaciones" : null,
          new Documentacion(
            "Informe de Evaluacion Medica Laboral",
            "2026-06-19T12:30:00.000Z",
            "DOC-447",
            tipoOriginal,
            this.#estadoEnviadaDocumentacion
          )
        ),
      ]
    );

    this.#bolsines = [
      new Bolsin(
        "2026-06-20T08:30:00.000Z",
        "B-9843-XC",
        "BOLSIN-9843",
        "",
        1.7,
        cmCordoba,
        comisionMedicaUsuario,
        this.#estadoEnviadoBolsin,
        [remito00124, remito00125]
      ),
      new Bolsin(
        "2026-06-20T08:35:00.000Z",
        "B-8821-KL",
        "BOLSIN-8821",
        "",
        1.2,
        cmRioCuarto,
        comisionMedicaUsuario,
        this.#estadoEnviadoBolsin,
        [this.#crearRemitoDeEjemplo("RM-2023-00126", "DOC-448", tipoOriginal, usarComisionMedicaCentral)]
      ),
      new Bolsin(
        "2026-06-20T08:40:00.000Z",
        "B-7734-MN",
        "BOLSIN-7734",
        "",
        1.4,
        cmSanFrancisco,
        comisionMedicaUsuario,
        this.#estadoEnviadoBolsin,
        [this.#crearRemitoDeEjemplo("RM-2023-00127", "DOC-449", tipoCopia, usarComisionMedicaCentral)]
      ),
      new Bolsin(
        "2026-06-20T08:45:00.000Z",
        "B-6612-PQ",
        "BOLSIN-6612",
        "",
        1.1,
        cmCarlosPaz,
        comisionMedicaUsuario,
        this.#estadoEnviadoBolsin,
        [this.#crearRemitoDeEjemplo("RM-2023-00128", "DOC-450", tipoOriginal, usarComisionMedicaCentral)]
      ),
      new Bolsin(
        "2026-06-20T08:50:00.000Z", "B-7000-SL", "BOLSIN-7000", "", 1.0,
        comisionMedicaUsuario, cmCordoba, this.#estadoEnviadoBolsin,
        [this.#crearRemitoDeEjemplo("RM-2023-00129", "DOC-451", tipoOriginal, false)]
      ),
    ];
  }

  #crearRemitoDeEjemplo(numero, numeroDocumento, tipo, usarComisionMedicaCentral) {
    const fecha = "2026-06-20T08:25:00.000Z";
    return new Remitos(fecha, numero, "Remito de prueba", this.#estadoEnviadoRemito, [
      new DetalleRemitos(usarComisionMedicaCentral ? "Mesa de Entradas" : null,
        new Documentacion("Informe médico", fecha, numeroDocumento, tipo, this.#estadoEnviadaDocumentacion)),
    ]);
  }

  #buscarBolsinPorPrecinto(numeroPrecinto, bolsines = this.#bolsines) {
    return bolsines.find(
      (bolsin) => bolsin.getNumeroPrecinto() === numeroPrecinto
    );
  }

  #validarSeleccion(numeroPrecinto, opcionRecepcionBolsin, documentosAfectados) {
    const bolsin = this.#buscarBolsinPorPrecinto(numeroPrecinto, this.buscarBolsinesEstadoEnviado());
    const opcion = this.#obtenerOpcionesRecepcion().find((item) => item.codigo === opcionRecepcionBolsin);
    if (!bolsin || !opcion) throw new Error("El precinto no está disponible para tu comisión o la opción no es válida.");
    if (!Array.isArray(documentosAfectados) || !documentosAfectados.every((numero) => typeof numero === "string") ||
      new Set(documentosAfectados).size !== documentosAfectados.length) {
      throw new Error("Identificá los documentos afectados sin repetirlos.");
    }
    const datosRecepcion = bolsin.validarRecepcion(opcionRecepcionBolsin, documentosAfectados);
    const seleccion = JSON.stringify([numeroPrecinto, opcionRecepcionBolsin, [...documentosAfectados].sort()]);
    return { bolsin, opcion, datosRecepcion, seleccion };
  }

  #obtenerOpcionesRecepcion() {
    return [
      {
        codigo: "contenido_igual",
        descripcion: "El contenido del bolsin es igual al registrado.",
      },
      {
        codigo: "falta_documentacion",
        descripcion:
          "No se recibe toda la documentacion asociada a los remitos que contiene el bolsin.",
      },
      {
        codigo: "documentacion_no_corresponde",
        descripcion: "Existe documentacion que no corresponde al destino.",
      },
      {
        codigo: "redirigir_documentacion",
        descripcion: "La documentacion se debe redirigir a otra area.",
      },
    ];
  }
}

module.exports = GestorRegistrarRecepcionBolsin;
