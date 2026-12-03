class Estado {
  #ambito;
  #descripcion;
  #nombre;

  constructor(ambito, descripcion, nombre) {
    this.#ambito = ambito;
    this.#descripcion = descripcion;
    this.#nombre = nombre;
  }

  esAmbitoRemito() {
    return this.#ambito === "Remito";
  }

  esAmbitoDocumentacion() {
    return this.#ambito === "Documentacion";
  }

  esAmbitoBolsin() {
    return this.#ambito === "Bolsin";
  }

  esEnviado() {
    return this.#nombre === "Enviado" ||
      (this.esAmbitoRemito() && this.#nombre === "En Bolsín Enviado");
  }

  esRecibido() {
    return this.#nombre === "Recibido en CM destino";
  }

  esRecibidoAceptado() {
    return this.#nombre === "Recibido y Aceptado";
  }

  esRecibidoAceptadoParcial() {
    return this.esAmbitoRemito() && this.#nombre === "Recibido y Aceptado Parcial";
  }

  getAmbito() {
    return this.#ambito;
  }

  getDescripcion() {
    return this.#descripcion;
  }

  getNombre() {
    return this.#nombre;
  }

  setAmbito(ambito) {
    this.#ambito = ambito;
  }

  setDescripcion(descripcion) {
    this.#descripcion = descripcion;
  }

  setNombre(nombre) {
    this.#nombre = nombre;
  }
}

module.exports = Estado;
