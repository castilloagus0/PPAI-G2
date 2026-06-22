const CambioEstadoDocumentacion = require("./CambioEstadoDocumentacion");

class Documentacion {
  #asunto;
  #fechaBase;
  #numero;
  #tipoDocumentacion;
  #cambiosEstadoDocumentacion;

  constructor(asunto, fechaBase, numero, tipoDocumentacion, estado) {
    this.#asunto = asunto;
    this.#fechaBase = fechaBase;
    this.#numero = numero;
    this.#tipoDocumentacion = tipoDocumentacion;
    this.#cambiosEstadoDocumentacion = [
      new CambioEstadoDocumentacion(fechaBase, estado),
    ];
  }

  aceptar(estadoNuevo, fechaHoraActual) {
    this.setEstado(estadoNuevo, fechaHoraActual);
  }

  getAsunto() {
    return this.#asunto;
  }

  getDatos() {
    return {
      asunto: this.#asunto,
      fechaBase: this.#fechaBase,
      numero: this.#numero,
      tipoDocumentacion: this.getDocumentacion(),
      estado: this.#getCambioEstadoActual().getEstado().getNombre(),
    };
  }

  getDocumentacion() {
    return this.#tipoDocumentacion.getNombre();
  }

  getTipoDocumentacion() {
    return this.#tipoDocumentacion.getNombre();
  }

  remitir(estadoNuevo, fechaHoraActual) {
    this.crearCambioEstadoDocumentacion(estadoNuevo, fechaHoraActual);
  }

  actualizarEstadoDoc(estadoNuevo, fechaHoraActual) {
    this.crearCambioEstadoDocumentacion(estadoNuevo, fechaHoraActual);
  }

  crearCambioEstadoDocumentacion(estadoNuevo, fechaHoraActual) {
    const cambioActual = this.#getCambioEstadoActual();
    if (cambioActual) {
      cambioActual.setFechaHoraFin(fechaHoraActual);
    }
    this.#cambiosEstadoDocumentacion.push(
      new CambioEstadoDocumentacion(fechaHoraActual, estadoNuevo)
    );
  }

  #getCambioEstadoActual() {
    return this.#cambiosEstadoDocumentacion.find((cambio) =>
      cambio.sosActual()
    );
  }
}

module.exports = Documentacion;
