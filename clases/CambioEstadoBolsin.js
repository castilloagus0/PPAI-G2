class CambioEstadoBolsin {
  #fechaHoraFin;
  #fechaHoraInicio;
  #estado;
  #responsableCE;

  constructor(fechaHoraInicio, estado, responsableCE = null) {
    this.#fechaHoraFin = null;
    this.#fechaHoraInicio = fechaHoraInicio;
    this.#estado = estado;
    this.#responsableCE = responsableCE;
  }

  // Persistencia: rehidrata un cambio ya registrado, con su fecha de fin si fue cerrado.
  static reconstruir(fechaHoraInicio, fechaHoraFin, estado, responsableCE = null) {
    const cambio = new CambioEstadoBolsin(fechaHoraInicio, estado, responsableCE);
    cambio.#fechaHoraFin = fechaHoraFin ?? null;
    return cambio;
  }

  new() {
    return this;
  }

  getFechaHoraInicio() {
    return this.#fechaHoraInicio;
  }

  getFechaHoraFin() {
    return this.#fechaHoraFin;
  }

  setFechaHoraFin(fechaHoraFin) {
    this.#fechaHoraFin = fechaHoraFin;
  }

  sosActual() {
    return this.#fechaHoraFin === null;
  }

  sosEnviado() {
    return this.#estado.esEnviado();
  }

  getCambioEstAct() {
    return this.sosActual() ? this : null;
  }

  sosInvalido() {
    return this.#fechaHoraFin !== null;
  }

  sosInvadido() {
    return this.sosInvalido();
  }

  getEstado() {
    return this.#estado;
  }

  getResponsableCE() {
    return this.#responsableCE;
  }

  getNombreResponsableCE() {
    return this.#responsableCE ? this.#responsableCE.getNombre() : null;
  }
}

module.exports = CambioEstadoBolsin;
