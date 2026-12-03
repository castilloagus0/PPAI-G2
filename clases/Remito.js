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

  // Persistencia: rehidrata un remito con su historial de cambios de estado.
  static reconstruir({ fecha, numero, remito, detalleRemitos, cambiosEstado }) {
    const instancia = new Remito(fecha, numero, remito, cambiosEstado[0].getEstado(), detalleRemitos);
    instancia.#cambiosEstadoRemitos = [...cambiosEstado];
    return instancia;
  }

  getFecha() {
    return this.#fecha;
  }

  getRemito() {
    return this.#remito;
  }

  getDetalleRemitos() {
    return [...this.#detalleRemitos];
  }

  getCambiosEstado() {
    return [...this.#cambiosEstadoRemitos];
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
      numero: this.getNumero(),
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
      detalle.getDocumentacion().remitir(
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
    responsableCE = null,
    preparar = false
  ) {
    const { situacion, afectados, esComisionMedicaCentral } = estadoNuevoDocumentacion;
    const estadoAnterior = this.#getCambioEstadoActual().getEstado();
    if (!estadoAnterior.esAmbitoRemito() || !estadoAnterior.esEnviado()) {
      throw new Error(`El remito ${this.#numero} no está en bolsín enviado.`);
    }
    let remitoAfectado = false;
    const documentos = this.#detalleRemitos.map((detalle) => {
      const afectado = afectados.has(detalle.getDocumentacion().getNumero());
      remitoAfectado ||= afectado;
      return detalle.actualizarEstadoDoc(
        { situacion: afectado ? situacion : "contenido_igual", esComisionMedicaCentral },
        fechaHoraActual,
        responsableCE,
        true
      );
    });
    const estadoNuevo = remitoAfectado
      ? estadoNuevoRemito.parcial ?? estadoAnterior
      : estadoNuevoRemito.aceptado;
    const aplicar = () => {
      documentos.forEach((documento) => documento.aplicar());
      if (estadoNuevo !== estadoAnterior) {
        this.crearCambioEstadoRemito(estadoNuevo, fechaHoraActual, responsableCE);
      }
    };
    if (preparar) return { estadoAnterior, estadoNuevo, documentos, aplicar };
    aplicar();
  }

  getNumerosDocumentacion(soloConAreaDestino = false) {
    const detalles = soloConAreaDestino
      ? this.#detalleRemitos.filter((detalle) => detalle.tieneAreaDestino())
      : this.#detalleRemitos;
    return detalles.map((detalle) => detalle.getDocumentacion().getNumero());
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
