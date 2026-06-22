class DetalleRemitos {
  #areaCMDestino;
  #documentacion;

  constructor(areaCMDestino, documentacion) {
    this.#areaCMDestino = areaCMDestino;
    this.#documentacion = documentacion;
  }

  aceptarDocumentacion(estadoNuevoDocumentacion, fechaHoraActual, responsableCE = null) {
    this.#documentacion.aceptar(
      estadoNuevoDocumentacion,
      fechaHoraActual,
      responsableCE
    );
  }

  actualizarEstadoDoc(estadoNuevoDocumentacion, fechaHoraActual, responsableCE = null) {
    this.aceptarDocumentacion(
      estadoNuevoDocumentacion,
      fechaHoraActual,
      responsableCE
    );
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
