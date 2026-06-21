class Usuario {
  #empleado;

  constructor(empleado) {
    this.#empleado = empleado;
  }

  getEmpleado() {
    return this.#empleado;
  }
}

module.exports = Usuario;
