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

  actualizarEstadoDoc(estadoNuevoDocumentacion, fechaHoraActual, responsableCE = null, preparar = false) {
    return this.getDocumentacion().actualizarEstadoDoc(
      { ...estadoNuevoDocumentacion, areaCMDestino: this.#areaCMDestino },
      fechaHoraActual,
      responsableCE,
      preparar
    );
  }

  getAreaCMDestino() {
    return this.#areaCMDestino;
  }

  getDocumentacion() {
    return this.#documentacion;
  }

  getTipoDocumentacion() {
    return this.getDocumentacion().getTipoDocumentacion();
  }

  tieneAreaDestino() {
    return typeof this.#areaCMDestino === "string" && this.#areaCMDestino.trim().length > 0;
  }

  mostrarDocumentacion() {
    return {
      areaCMDestino: this.#areaCMDestino,
      documentacion: this.getDocumentacion().getDatos(),
    };
  }
}

module.exports = DetalleRemitos;
