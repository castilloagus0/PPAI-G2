class ComisionMedica {
  #codigo;
  #direccion;
  #email;
  #nombre;
  #telefono;
  #empleados = new Set();
  #esCentral;

  constructor(codigo, direccion, email, nombre, telefono, esCentral = false) {
    this.#codigo = codigo;
    this.#direccion = direccion;
    this.#email = email;
    this.#nombre = nombre;
    this.#telefono = telefono;
    this.#esCentral = esCentral;
  }

  getCodigo() {
    return this.#codigo;
  }

  getNombre() {
    return this.#nombre;
  }

  getDireccion() {
    return this.#direccion;
  }

  getTelefono() {
    return this.#telefono;
  }

  getEmail() {
    return this.#email;
  }

  esComisionMedicaCentral() {
    return this.#esCentral;
  }

  registrarEmpleado(empleado) {
    this.#empleados.add(empleado);
  }

  getEmpleados() {
    return [...this.#empleados];
  }

  buscarBolsinesEstadoEnviado(bolsines) {
    return bolsines.filter((bolsin) => bolsin.getCMDestino() === this && bolsin.sosEnviado());
  }
}

module.exports = ComisionMedica;
