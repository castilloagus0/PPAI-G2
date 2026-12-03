const CambioEstadoBolsin = require("./CambioEstadoBolsin");

class Bolsin {
  #fecha;
  #numeroPrecinto;
  #numeroBolsin;
  #numeroDerecinto;
  #peso;
  #origen;
  #cmDestino;
  #remitos;
  #cambiosEstadoBolsin;

  constructor(
    fecha,
    numeroPrecinto,
    numeroBolsin,
    numeroDerecinto,
    peso,
    origen,
    cmDestino,
    estado,
    remitos
  ) {
    this.#fecha = fecha;
    this.#numeroPrecinto = numeroPrecinto;
    this.#numeroBolsin = numeroBolsin;
    this.#numeroDerecinto = numeroDerecinto;
    this.#peso = peso;
    this.#origen = origen;
    this.#cmDestino = cmDestino;
    this.#remitos = remitos;
    this.#cambiosEstadoBolsin = [new CambioEstadoBolsin(fecha, estado)];
  }

  // Persistencia: rehidrata un bolsín con su historial de cambios de estado.
  static reconstruir({ fecha, numeroPrecinto, numeroBolsin, numeroDerecinto, peso, origen, cmDestino, remitos, cambiosEstado }) {
    const bolsin = new Bolsin(fecha, numeroPrecinto, numeroBolsin, numeroDerecinto, peso, origen, cmDestino,
      cambiosEstado[0].getEstado(), remitos);
    bolsin.#cambiosEstadoBolsin = [...cambiosEstado];
    return bolsin;
  }

  getFecha() {
    return this.#fecha;
  }

  getNumeroDerecinto() {
    return this.#numeroDerecinto;
  }

  getPeso() {
    return this.#peso;
  }

  getCambiosEstado() {
    return [...this.#cambiosEstadoBolsin];
  }

  asociarRemito(remito) {
    this.#remitos.push(remito);
  }

  crearCMOrigen() {
    return this.#origen;
  }

  esTuCMOrigen(comisionMedica) {
    return this.#origen === comisionMedica;
  }

  esCMdeOrigen(comisionMedicaDestino) {
    return this.#cmDestino === comisionMedicaDestino;
  }

  getNumeroBolsin() {
    return this.#numeroBolsin;
  }

  getNumeroPrecinto() {
    return this.#numeroPrecinto;
  }

  mostrarDatos() {
    return {
      fecha: this.#fecha,
      numeroPrecinto: this.#numeroPrecinto,
      numeroBolsin: this.#numeroBolsin,
      numeroDerecinto: this.#numeroDerecinto,
      peso: this.#peso,
      origen: this.#origen.getNombre(),
      codigoOrigen: this.#origen.getCodigo(),
      cmDestino: this.#cmDestino.getNombre(),
      estado: this.#getCambioEstadoActual().getEstado().getNombre(),
      responsableCE: this.#getCambioEstadoActual().getNombreResponsableCE(),
    };
  }

  getCMDestino() {
    return this.#cmDestino;
  }

  getRemitos() {
    return this.#remitos;
  }

  getEstadoActualNombre() {
    return this.#getCambioEstadoActual().getEstado().getNombre();
  }

  sosActual() {
    return this.#getCambioEstadoActual().sosActual();
  }

  sosEnviado() {
    return this.#getCambioEstadoActual()?.sosEnviado() ?? false;
  }

  getCmOrigen() {
    return this.#origen;
  }

  buscarDatosRemitos() {
    return this.#remitos.map((remito) => remito.getDatos());
  }

  validarRecepcion(situacion, documentosAfectados) {
    const numeros = this.#remitos.flatMap((remito) => remito.getNumerosDocumentacion());
    const numerosRegistrados = new Set(numeros);
    const afectados = new Set(documentosAfectados);
    if (!this.sosEnviado() || numeros.length === 0 || numerosRegistrados.size !== numeros.length) {
      throw new Error("El bolsín debe estar enviado y tener documentación identificada sin duplicados.");
    }
    if (situacion === "contenido_igual" ? afectados.size > 0 : afectados.size === 0) {
      throw new Error("Seleccioná los documentos afectados de acuerdo con la opción de recepción.");
    }
    if ([...afectados].some((numero) => !numerosRegistrados.has(numero))) {
      throw new Error("Algún documento seleccionado no pertenece al bolsín.");
    }
    const esComisionMedicaCentral = this.#cmDestino.esComisionMedicaCentral();
    if (situacion === "redirigir_documentacion") {
      if (!esComisionMedicaCentral) {
        throw new Error("Sólo la Comisión Médica Central puede registrar una redirección.");
      }
      const documentosConArea = new Set(this.#remitos.flatMap((remito) => remito.getNumerosDocumentacion(true)));
      if ([...afectados].some((numero) => !documentosConArea.has(numero))) {
        throw new Error("Los documentos para redirigir necesitan un área de destino.");
      }
    }
    return { situacion, afectados, esComisionMedicaCentral };
  }

  registrarRecepcion(estadoNuevoBolsin, fechaHoraActual, responsableCE, estadosRemito, datosRecepcion) {
    if (!datosRecepcion) return this.actualizarEstado(estadoNuevoBolsin, fechaHoraActual, responsableCE);
    if (!estadoNuevoBolsin?.esAmbitoBolsin() || !estadoNuevoBolsin.esRecibido()) {
      throw new Error("Falta el estado de recepción del bolsín.");
    }
    if (!this.sosEnviado() || !responsableCE || !Number.isFinite(Date.parse(fechaHoraActual))) {
      throw new Error("La recepción necesita un bolsín enviado, una fecha válida y un empleado responsable.");
    }
    const estadoAnterior = this.#getCambioEstadoActual().getEstado();
    const remitos = this.#remitos.map((remito) =>
      remito.actualizarEstadoRem(estadosRemito, datosRecepcion, fechaHoraActual, responsableCE, true)
    );

    // Las guardas se completan antes de aplicar cambios consecutivos en memoria.
    remitos.forEach((remito) => remito.aplicar());
    this.actualizarEstado(estadoNuevoBolsin, fechaHoraActual, responsableCE);
    return { estadoAnterior, estadoNuevo: estadoNuevoBolsin, remitos };
  }

  actualizarEstado(estadoNuevoBolsin, fechaHoraActual, responsableCE = null) {
    const cambioActual = this.#getCambioEstadoActual();
    const cambioNuevo = new CambioEstadoBolsin(fechaHoraActual, estadoNuevoBolsin, responsableCE);
    if (cambioActual) {
      cambioActual.setFechaHoraFin(fechaHoraActual);
    }
    this.#cambiosEstadoBolsin.push(cambioNuevo);
  }

  #getCambioEstadoActual() {
    return this.#cambiosEstadoBolsin.find((cambio) => cambio.sosActual());
  }
}

module.exports = Bolsin;
