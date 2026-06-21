class ComisionMedica {
  #codigo;
  #direccion;
  #email;
  #nombre;
  #telefono;

  constructor(codigo, direccion, email, nombre, telefono) {
    this.#codigo = codigo;
    this.#direccion = direccion;
    this.#email = email;
    this.#nombre = nombre;
    this.#telefono = telefono;
  }

  getCodigo() {
    return this.#codigo;
  }

  getNombre() {
    return this.#nombre;
  }
}

module.exports = ComisionMedica;
