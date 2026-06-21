class Sesion {
  #fechaHoraIn;
  #fechaHoraEg;
  #usuario;

  constructor(fechaHoraIn, usuario) {
    this.#fechaHoraIn = fechaHoraIn;
    this.#fechaHoraEg = null;
    this.#usuario = usuario;
  }

  getUsuarioLog() {
    return this.#usuario;
  }

  conocerEmpleado() {
    return this.#usuario.getEmpleado();
  }
}

module.exports = Sesion;
