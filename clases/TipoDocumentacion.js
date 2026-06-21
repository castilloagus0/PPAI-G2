class TipoDocumentacion {
  #descripcion;
  #nombre;

  constructor(descripcion, nombre) {
    this.#descripcion = descripcion;
    this.#nombre = nombre;
  }

  getDescripcion() {
    return this.#descripcion;
  }

  getNombre() {
    return this.#nombre;
  }

  setDescripcion(descripcion) {
    this.#descripcion = descripcion;
  }

  setNombre(nombre) {
    this.#nombre = nombre;
  }
}

module.exports = TipoDocumentacion;
