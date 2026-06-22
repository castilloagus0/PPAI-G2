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
    return this.#getCambioEstadoActual().sosEnviado();
  }

  getCmOrigen() {
    return this.#origen;
  }

  buscarDatosRemitos() {
    return this.#remitos.map((remito) => {
      remito.obtenerTipoDocumentacion();
      return remito.getDatos();
    });
  }

  registrarRecepcion(estadoNuevoBolsin, fechaHoraActual, responsableCE) {
    this.actualizarEstado(estadoNuevoBolsin, fechaHoraActual, responsableCE);
  }

  actualizarEstado(estadoNuevoBolsin, fechaHoraActual, responsableCE = null) {
    const cambioActual = this.#getCambioEstadoActual();
    if (cambioActual) {
      cambioActual.setFechaHoraFin(fechaHoraActual);
    }
    this.#cambiosEstadoBolsin.push(
      new CambioEstadoBolsin(fechaHoraActual, estadoNuevoBolsin, responsableCE)
    );
  }

  #getCambioEstadoActual() {
    return this.#cambiosEstadoBolsin.find((cambio) => cambio.sosActual());
  }
}

module.exports = Bolsin;
