class Usuario {
  #nombreUsuario;
  #empleado;

  constructor(empleado, nombreUsuario = null) {
    this.#empleado = empleado;
    this.#nombreUsuario = nombreUsuario;
  }

  getEmpleado() {
    return this.#empleado;
  }

  getNombreUsuario() {
    return this.#nombreUsuario;
  }
}

module.exports = Usuario;
