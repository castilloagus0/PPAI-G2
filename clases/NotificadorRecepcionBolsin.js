class NotificadorRecepcionBolsin {
  #notificaciones = [];

  notificarRecepcion(comisionMedicaOrigen, resultado) {
    this.#notificaciones.push({
      destinatario: comisionMedicaOrigen.getEmail(),
      asunto: "Recepción de bolsín",
      bolsin: resultado.bolsin,
      remitos: resultado.remitos,
    });
    return "simulada";
  }

  getNotificaciones() {
    return structuredClone(this.#notificaciones);
  }
}

module.exports = NotificadorRecepcionBolsin;
