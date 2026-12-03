const CambioEstadoDocumentacion = require("./CambioEstadoDocumentacion");
const { EstadoDocumentacion, Registrada, EnBolsinEnviado, RecibidaYAceptada } = require("./EstadoDocumentacion");

const transicionValidada = Symbol("transicionValidada");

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
    if (!(estado instanceof EstadoDocumentacion) && estado?.esAmbitoDocumentacion?.()) {
      if (estado.getNombre() === "Enviada") estado = new EnBolsinEnviado();
      if (estado.getNombre() === "Recibida y Aceptada") estado = new RecibidaYAceptada();
    }
    estado ??= new Registrada();
    if (!(estado instanceof EstadoDocumentacion)) {
      throw new TypeError("El estado de una documentación debe pertenecer a EstadoDocumentacion.");
    }
    this.#cambiosEstadoDocumentacion = [
      new CambioEstadoDocumentacion(fechaBase, estado),
    ];
  }

  // Persistencia: rehidrata una documentación con su historial de cambios de estado.
  static reconstruir({ asunto, fechaBase, numero, tipoDocumentacion, cambiosEstado }) {
    const documentacion = new Documentacion(asunto, fechaBase, numero, tipoDocumentacion, cambiosEstado[0].getEstado());
    documentacion.#cambiosEstadoDocumentacion = [...cambiosEstado];
    return documentacion;
  }

  getFechaBase() {
    return this.#fechaBase;
  }

  getTipo() {
    return this.#tipoDocumentacion;
  }

  getCambiosEstado() {
    return [...this.#cambiosEstadoDocumentacion];
  }

  aceptar(estadoNuevo, fechaHoraActual, responsableCE = null) {
    return this.#transitar("aceptar", estadoNuevo, fechaHoraActual, responsableCE);
  }

  rechazar(correspondeAlArea, fechaHoraActual, responsableCE = null) {
    return this.#transitar("rechazar", correspondeAlArea, fechaHoraActual, responsableCE);
  }

  recibir(datosRecepcion, fechaHoraActual, responsableCE, preparar = false) {
    if (!responsableCE) throw new Error("La recepción necesita un empleado responsable.");
    return this.#transitar("recibir", datosRecepcion, fechaHoraActual, responsableCE, preparar);
  }

  getAsunto() {
    return this.#asunto;
  }

  getNumero() {
    return this.#numero;
  }

  getDatos() {
    return {
      asunto: this.getAsunto(),
      fechaBase: this.#fechaBase,
      numero: this.getNumero(),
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

  setEstado(estadoNuevo, fechaHoraActual, responsableCE = null, autorizacion) {
    this.crearCambioEstadoDocumentacion(
      estadoNuevo,
      fechaHoraActual,
      responsableCE,
      autorizacion
    );
  }

  remitir(estadoNuevo, fechaHoraActual, responsableCE = null) {
    return this.remitar(fechaHoraActual, responsableCE);
  }

  remitar(fechaHoraActual, responsableCE = null) {
    return this.#transitar("remitar", undefined, fechaHoraActual, responsableCE);
  }

  cancelar(fechaHoraActual, responsableCE = null) {
    return this.#transitar("cancelar", undefined, fechaHoraActual, responsableCE);
  }

  agregarABolsin(remitosEnBolsin, fechaHoraActual, responsableCE = null) {
    return this.#transitar("agregarABolsin", remitosEnBolsin, fechaHoraActual, responsableCE);
  }

  modificarDocEnBolsin(documentacionPermanece, fechaHoraActual, responsableCE = null) {
    return this.#transitar("modificarDocEnBolsin", documentacionPermanece, fechaHoraActual, responsableCE);
  }

  eliminarDeBolsin(documentacionPermanece, fechaHoraActual, responsableCE = null) {
    return this.#transitar("eliminarDeBolsin", documentacionPermanece, fechaHoraActual, responsableCE);
  }

  enviar(fechaHoraActual, responsableCE = null) {
    return this.#transitar("enviar", undefined, fechaHoraActual, responsableCE);
  }

  corregir(fechaHoraActual, responsableCE = null) {
    return this.#transitar("corregir", undefined, fechaHoraActual, responsableCE);
  }

  darDebaja(fechaHoraActual, responsableCE = null) {
    return this.#transitar("darDebaja", undefined, fechaHoraActual, responsableCE);
  }

  actualizarEstadoDoc(estadoNuevo, fechaHoraActual, responsableCE = null, preparar = false) {
    return this.recibir(estadoNuevo, fechaHoraActual, responsableCE, preparar);
  }

  crearCambioEstadoDocumentacion(estadoNuevo, fechaHoraActual, responsableCE = null, autorizacion) {
    if (autorizacion !== transicionValidada) {
      throw new Error("El estado sólo puede cambiar mediante un evento de documentación.");
    }
    const cambioActual = this.#getCambioEstadoActual();
    const cambioNuevo = new CambioEstadoDocumentacion(fechaHoraActual, estadoNuevo, responsableCE);
    cambioActual.setFechaHoraFin(fechaHoraActual);
    this.#cambiosEstadoDocumentacion.push(cambioNuevo);
  }

  #getCambioEstadoActual() {
    return this.#cambiosEstadoDocumentacion.find((cambio) =>
      cambio.sosActual()
    );
  }

  #transitar(evento, datos, fechaHoraActual, responsableCE, preparar = false) {
    const cambioActual = this.#getCambioEstadoActual();
    if (!cambioActual || !Number.isFinite(Date.parse(fechaHoraActual))) {
      throw new Error("El cambio de documentación necesita un estado vigente y una fecha válida.");
    }
    const estadoAnterior = cambioActual.getEstado();
    const estadoNuevo = estadoAnterior[evento](datos);
    if (!(estadoNuevo instanceof EstadoDocumentacion)) {
      throw new Error("La transición debe producir un estado de documentación.");
    }
    const aplicar = () => {
      if (!cambioActual.sosActual()) throw new Error("El estado de la documentación cambió.");
      this.setEstado(estadoNuevo, fechaHoraActual, responsableCE, transicionValidada);
    };
    if (preparar) return { estadoAnterior, estadoNuevo, aplicar };
    aplicar();
    return estadoNuevo;
  }
}

module.exports = Documentacion;
