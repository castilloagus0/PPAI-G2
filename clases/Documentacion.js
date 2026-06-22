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

  aceptar(estadoNuevo, fechaHoraActual, responsableCE = null) {
    this.setEstado(estadoNuevo, fechaHoraActual, responsableCE);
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
      responsableCE: this.#getCambioEstadoActual().getNombreResponsableCE(),
    };
  }

  getDocumentacion() {
    return this.#tipoDocumentacion.getNombre();
  }

  getTipoDocumentacion() {
    return this.#tipoDocumentacion.getNombre();
  }

  setEstado(estadoNuevo, fechaHoraActual, responsableCE = null) {
    this.crearCambioEstadoDocumentacion(
      estadoNuevo,
      fechaHoraActual,
      responsableCE
    );
  }

  remitir(estadoNuevo, fechaHoraActual, responsableCE = null) {
    this.crearCambioEstadoDocumentacion(
      estadoNuevo,
      fechaHoraActual,
      responsableCE
    );
  }

  actualizarEstadoDoc(estadoNuevo, fechaHoraActual, responsableCE = null) {
    this.crearCambioEstadoDocumentacion(
      estadoNuevo,
      fechaHoraActual,
      responsableCE
    );
  }

  crearCambioEstadoDocumentacion(estadoNuevo, fechaHoraActual, responsableCE = null) {
    const cambioActual = this.#getCambioEstadoActual();
    if (cambioActual) {
      cambioActual.setFechaHoraFin(fechaHoraActual);
    }
    this.#cambiosEstadoDocumentacion.push(
      new CambioEstadoDocumentacion(fechaHoraActual, estadoNuevo, responsableCE)
    );
  }

  #getCambioEstadoActual() {
    return this.#cambiosEstadoDocumentacion.find((cambio) =>
      cambio.sosActual()
    );
  }
}

module.exports = Documentacion;
