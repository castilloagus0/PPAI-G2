class DetalleRemitos {
  #areaCMDestino;
  #documentacion;

  constructor(areaCMDestino, documentacion) {
    this.#areaCMDestino = areaCMDestino;
    this.#documentacion = documentacion;
  }

  aceptarDocumentacion(estadoNuevoDocumentacion, fechaHoraActual) {
    this.#documentacion.aceptar(estadoNuevoDocumentacion, fechaHoraActual);
  }

  actualizarEstadoDoc(estadoNuevoDocumentacion, fechaHoraActual) {
    this.aceptarDocumentacion(estadoNuevoDocumentacion, fechaHoraActual);
  }

  getDocumentacion() {
    return this.#documentacion;
  }

  mostrarDocumentacion() {
    return {
      areaCMDestino: this.#areaCMDestino,
      documentacion: this.#documentacion.getDatos(),
    };
  }
}

module.exports = DetalleRemitos;
