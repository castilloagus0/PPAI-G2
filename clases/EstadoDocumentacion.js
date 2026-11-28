const Estado = require("./Estado");

class EstadoDocumentacion extends Estado {
  constructor(nombre) {
    super("Documentacion", nombre, nombre);
    if (new.target === EstadoDocumentacion) throw new TypeError("EstadoDocumentacion es abstracta.");
  }

  remitar() { return this.#operacionInvalida(); }
  cancelar() { return this.#operacionInvalida(); }
  agregarABolsin() { return this.#operacionInvalida(); }
  modificarDocEnBolsin() { return this.#operacionInvalida(); }
  eliminarDeBolsin() { return this.#operacionInvalida(); }
  enviar() { return this.#operacionInvalida(); }
  recibir() { return this.#operacionInvalida(); }
  aceptar() { return this.#operacionInvalida(); }
  rechazar() { return this.#operacionInvalida(); }
  corregir() { return this.#operacionInvalida(); }
  darDebaja() { return this.#operacionInvalida(); }

  esEnviado() { return false; }
  esRecibidoAceptado() { return false; }

  // La identidad de un State también identifica sus registros históricos.
  setAmbito() { return this.#operacionInvalida(); }
  setDescripcion() { return this.#operacionInvalida(); }
  setNombre() { return this.#operacionInvalida(); }

  #operacionInvalida() {
    throw new Error(`La operación no está permitida para documentación en «${this.getNombre()}».`);
  }
}

class Registrada extends EstadoDocumentacion {
  constructor() { super("Registrada"); }
  remitar() { return new EnRemito(); }
  darDebaja() { return new DeBaja(); }
}

class EnRemito extends EstadoDocumentacion {
  constructor() { super("En Remito"); }
  cancelar() { return new Registrada(); }
  agregarABolsin(remitosEnBolsin) {
    return remitosEnBolsin === true ? new EnBolsinSaliente() : super.agregarABolsin();
  }
}

class EnBolsinSaliente extends EstadoDocumentacion {
  constructor() { super("En Bolsín Saliente"); }
  modificarDocEnBolsin(documentacionPermanece) {
    return documentacionPermanece === true ? this : super.modificarDocEnBolsin();
  }
  eliminarDeBolsin(documentacionPermanece) {
    return documentacionPermanece === false ? new EnRemito() : super.eliminarDeBolsin();
  }
  enviar() { return new EnBolsinEnviado(); }
}

class EnBolsinEnviado extends EstadoDocumentacion {
  constructor() { super("En Bolsín Enviado"); }
  esEnviado() { return true; }

  recibir({ situacion, esComisionMedicaCentral, areaCMDestino } = {}) {
    switch (situacion) {
      case "contenido_igual": return new RecibidaYAceptada();
      case "falta_documentacion": return new NoRecibida();
      case "documentacion_no_corresponde": return new RecibidaYRechazada();
      case "redirigir_documentacion":
        if (esComisionMedicaCentral === true && typeof areaCMDestino === "string" && areaCMDestino.trim()) {
          return new ParaRedirigir();
        }
        throw new Error("La redirección requiere una Comisión Médica Central y un área de destino.");
      default: return super.recibir();
    }
  }
}

class RecibidaYAceptada extends EstadoDocumentacion {
  constructor() { super("Recibida y Aceptada"); }
  esRecibidoAceptado() { return true; }
}

class RecibidaYRechazada extends EstadoDocumentacion {
  constructor() { super("Recibida y Rechazada"); }
  corregir() { return new Registrada(); }
}

class ParaRedirigir extends EstadoDocumentacion {
  constructor() { super("Para Redirigir"); }
  aceptar(correspondeAlArea) {
    return correspondeAlArea === true ? new RecibidaYAceptada() : super.aceptar();
  }
  rechazar(correspondeAlArea) {
    return correspondeAlArea === false ? new RecibidaYRechazada() : super.rechazar();
  }
}

class NoRecibida extends EstadoDocumentacion {
  constructor() { super("No Recibida"); }
  corregir() { return new Registrada(); }
  darDebaja() { return new DeBaja(); }
}

class DeBaja extends EstadoDocumentacion {
  constructor() { super("De Baja"); }
}

module.exports = {
  EstadoDocumentacion, Registrada, EnRemito, EnBolsinSaliente, EnBolsinEnviado,
  RecibidaYAceptada, RecibidaYRechazada, ParaRedirigir, NoRecibida, DeBaja,
};
