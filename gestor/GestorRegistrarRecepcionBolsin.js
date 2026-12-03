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
  #estadoRecibidaAceptadaDocumentacion;
  #opcionRecepcionBolsin;
  #confirmacionPendiente;
  #notificador;
  #bolsinRepositorio;
  #estadoRepositorio;
  #estadosBolsin;
  #estadosRemito;

  /**
   * @param pantallaRegistrarRecepcionBolsin boundary asociada (opcional)
   * @param sesion sesión del usuario logueado
   * @param bolsinRepositorio repositorio de bolsines (capa de persistencia)
   * @param estadoRepositorio repositorio de estados (capa de persistencia)
   */
  constructor(pantallaRegistrarRecepcionBolsin = null, {
    sesion,
    bolsinRepositorio,
    estadoRepositorio,
    notificador = new NotificadorRecepcionBolsin(),
  } = {}) {
    if (!sesion || !bolsinRepositorio || !estadoRepositorio) {
      throw new Error("El gestor necesita la sesión y los repositorios de persistencia.");
    }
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
    this.#sesion = sesion;
    this.#opcionRecepcionBolsin = null;
    this.#confirmacionPendiente = null;
    this.#notificador = notificador;
    this.#bolsinRepositorio = bolsinRepositorio;
    this.#estadoRepositorio = estadoRepositorio;
    this.#estadosBolsin = null;
    this.#estadosRemito = null;
  }

  async registrarRecepcionBolsin() {
    this.buscarCMUsuario();
    await this.buscarBolsinesEstadoEnviado();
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

  async buscarBolsinesEstadoEnviado() {
    const comisionMedicaUsuario = this.#sesion.conocerEmpleado().getCM();
    const bolsines = await this.#bolsinRepositorio.buscarEnviadosPorCMDestino(comisionMedicaUsuario);
    this.#bolsinesEstadoEnviado = comisionMedicaUsuario.buscarBolsinesEstadoEnviado(bolsines);
    return this.#bolsinesEstadoEnviado;
  }

  async buscarRemitosAsociadosABolsin(numeroPrecinto) {
    const bolsin = this.#buscarBolsinPorPrecinto(numeroPrecinto, await this.buscarBolsinesEstadoEnviado());
    this.#remitosAsociadosABolsin = bolsin ? bolsin.getRemitos() : [];
    return bolsin ? bolsin.buscarDatosRemitos() : [];
  }

  async solicitarConfirmacionOpc(numeroPrecinto, opcionRecepcionBolsin, documentosAfectados = []) {
    this.#confirmacionPendiente = null;
    try {
      const { bolsin, opcion, seleccion } = await this.#validarSeleccion(numeroPrecinto, opcionRecepcionBolsin, documentosAfectados);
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

  async tomarConfirmacionOpc(numeroPrecinto, opcionRecepcionBolsin, confirmado, documentosAfectados = []) {
    const pendiente = this.#confirmacionPendiente;
    this.#confirmacionPendiente = null;
    if (confirmado !== true) {
      return { registrado: false, mensaje: "La recepción no fue confirmada." };
    }

    let bolsin;
    try {
      const validacion = await this.#validarSeleccion(numeroPrecinto, opcionRecepcionBolsin, documentosAfectados);
      if (validacion.seleccion !== pendiente) {
        throw new Error("Solicitá la confirmación para el bolsín y los documentos seleccionados.");
      }
      bolsin = validacion.bolsin;
      this.#opcionRecepcionBolsin = opcionRecepcionBolsin;
      await this.#cargarEstados();
      if (!this.actualizarEstadoBolsin(numeroPrecinto, validacion)) {
        throw new Error("No se pudo registrar la recepción.");
      }
      // Bolsín, remitos, documentación e historiales se guardan en una sola transacción.
      await this.#bolsinRepositorio.guardar(bolsin);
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
    const estadoRecibido = this.#estadosBolsin.find((estado) => estado.esAmbitoBolsin() && estado.esRecibido());
    const estadosRemito = { aceptado: this.#estadosRemito.find((estado) => estado.esRecibidoAceptado()) };
    if (this.#opcionRecepcionBolsin === "falta_documentacion") {
      estadosRemito.parcial = this.#estadosRemito.find((estado) => estado.esRecibidoAceptadoParcial());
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

  async #cargarEstados() {
    this.#estadosBolsin ??= await this.#estadoRepositorio.buscarPorAmbito("Bolsin");
    this.#estadosRemito ??= await this.#estadoRepositorio.buscarPorAmbito("Remito");
  }

  #buscarBolsinPorPrecinto(numeroPrecinto, bolsines = this.#bolsinesEstadoEnviado) {
    return bolsines.find(
      (bolsin) => bolsin.getNumeroPrecinto() === numeroPrecinto
    );
  }

  async #validarSeleccion(numeroPrecinto, opcionRecepcionBolsin, documentosAfectados) {
    const bolsin = this.#buscarBolsinPorPrecinto(numeroPrecinto, await this.buscarBolsinesEstadoEnviado());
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
