class CambioEstadoBolsin {
  #fechaHoraFin;
  #fechaHoraInicio;
  #estado;

  constructor(fechaHoraInicio, estado) {
    this.#fechaHoraFin = null;
    this.#fechaHoraInicio = fechaHoraInicio;
    this.#estado = estado;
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

  getEstado() {
    return this.#estado;
  }
}

module.exports = CambioEstadoBolsin;
