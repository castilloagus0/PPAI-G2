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
    this.#cambiosEstadoRemitos = [new CambioEstadoRemito(fecha, estado)];
  }

  actualizar(estadoNuevoRemito, estadoNuevoDocumentacion, fechaHoraActual, responsableCE) {
    this.aceptar(
      estadoNuevoRemito,
      estadoNuevoDocumentacion,
      fechaHoraActual,
      responsableCE
    );
  }

  aceptar(estadoNuevoRemito, estadoNuevoDocumentacion, fechaHoraActual, responsableCE = null) {
    this.crearCambioEstadoRemito(estadoNuevoRemito, fechaHoraActual, responsableCE);
    this.#detalleRemitos.forEach((detalle) =>
      detalle.aceptarDocumentacion(
        estadoNuevoDocumentacion,
        fechaHoraActual,
        responsableCE
      )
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
      responsableCE: this.#getCambioEstadoActual().getNombreResponsableCE(),
    };
  }

  getDocumentacion() {
    return this.#detalleRemitos.map((detalle) =>
      detalle.mostrarDocumentacion()
    );
  }

  remitir(estadoNuevoRemito, estadoNuevoDocumentacion, fechaHoraActual, responsableCE = null) {
    this.crearCambioEstadoRemito(estadoNuevoRemito, fechaHoraActual, responsableCE);
    this.#detalleRemitos.forEach((detalle) =>
      detalle.actualizarEstadoDoc(
        estadoNuevoDocumentacion,
        fechaHoraActual,
        responsableCE
      )
    );
  }

  actualizarEstadoRem(
    estadoNuevoRemito,
    estadoNuevoDocumentacion,
    fechaHoraActual,
    responsableCE = null
  ) {
    this.crearCambioEstadoRemito(estadoNuevoRemito, fechaHoraActual, responsableCE);
    this.#detalleRemitos.forEach((detalle) =>
      detalle.actualizarEstadoDoc(
        estadoNuevoDocumentacion,
        fechaHoraActual,
        responsableCE
      )
    );
  }

  crearCambioEstadoRemito(estadoNuevoRemito, fechaHoraActual, responsableCE = null) {
    const cambioActual = this.#getCambioEstadoActual();
    if (cambioActual) {
      cambioActual.setFechaHoraFin(fechaHoraActual);
    }
    this.#cambiosEstadoRemitos.push(
      new CambioEstadoRemito(fechaHoraActual, estadoNuevoRemito, responsableCE)
    );
  }

  #getCambioEstadoActual() {
    return this.#cambiosEstadoRemitos.find((cambio) => cambio.sosActual());
  }
}

module.exports = Remito;
