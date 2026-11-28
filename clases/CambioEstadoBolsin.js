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

  new() {
    return this;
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
