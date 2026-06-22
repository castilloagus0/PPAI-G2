const CambioEstadoRemito = require("./CambioEstadoRemito");

class Remito {
  #fecha;
  #numero;
  #remito;
  #detalleRemitos;
  #cambiosEstadoRemitos;

  constructor(fecha, numero, remito, estado, detalleRemitos) {
    this.#fecha = fecha;
    this.#numero = numero;
    this.#remito = remito;
    this.#detalleRemitos = detalleRemitos;
    this.#cambiosEstadoRemitos = [new CambioEstadoRemitos(fecha, estado)];
  }

  actualizar(estadoNuevoRemito, estadoNuevoDocumentacion, fechaHoraActual) {
    this.aceptar(estadoNuevoRemito, estadoNuevoDocumentacion, fechaHoraActual);
  }

  aceptar(estadoNuevoRemito, estadoNuevoDocumentacion, fechaHoraActual) {
    this.setEstado(estadoNuevoRemito, fechaHoraActual);
    this.#detalleRemitos.forEach((detalle) =>
      detalle.aceptarDocumentacion(estadoNuevoDocumentacion, fechaHoraActual)
    );
  }

  getNumero() {
    return this.#numero;
  }

  getAsunto() {
    return this.#detalleRemitos
      .map((detalle) => detalle.getDocumentacion().getAsunto())
      .join(", ");
  }

  obtenerTipoDocumentacion() {
    return this.#detalleRemitos.map((detalle) =>
      detalle.getDocumentacion().getTipoDocumentacion()
    );
  }

  getDatos() {
    return {
      fecha: this.#fecha,
      numero: this.#numero,
      remito: this.#remito,
      documentacion: this.getDocumentacion(),
      estado: this.#getCambioEstadoActual().getEstado().getNombre(),
    };
  }

  getDocumentacion() {
    return this.#detalleRemitos.map((detalle) =>
      detalle.mostrarDocumentacion()
    );
  }

  remitir(estadoNuevoRemito, estadoNuevoDocumentacion, fechaHoraActual) {
    this.crearCambioEstadoRemito(estadoNuevoRemito, fechaHoraActual);
    this.#detalleRemitos.forEach((detalle) =>
      detalle.actualizarEstadoDoc(estadoNuevoDocumentacion, fechaHoraActual)
    );
  }

  actualizarEstadoRem(estadoNuevoRemito, estadoNuevoDocumentacion, fechaHoraActual) {
    this.crearCambioEstadoRemito(estadoNuevoRemito, fechaHoraActual);
    this.#detalleRemitos.forEach((detalle) =>
      detalle.actualizarEstadoDoc(estadoNuevoDocumentacion, fechaHoraActual)
    );
  }

  crearCambioEstadoRemito(estadoNuevoRemito, fechaHoraActual) {
    const cambioActual = this.#getCambioEstadoActual();
    if (cambioActual) {
      cambioActual.setFechaHoraFin(fechaHoraActual);
    }
    this.#cambiosEstadoRemitos.push(
      new CambioEstadoRemitos(fechaHoraActual, estadoNuevoRemito)
    );
  }

  #getCambioEstadoActual() {
    return this.#cambiosEstadoRemitos.find((cambio) => cambio.sosActual());
  }
}

module.exports = Remito;
