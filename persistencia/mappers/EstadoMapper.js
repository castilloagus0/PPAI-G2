const Estado = require("../../clases/Estado");
const estadosDocumentacion = require("../../clases/EstadoDocumentacion");

// Registro del patrón State: nombre persistido → subclase concreta de EstadoDocumentacion.
const CLASES_ESTADO_DOCUMENTACION = new Map(
  Object.values(estadosDocumentacion)
    .filter((Clase) => Clase !== estadosDocumentacion.EstadoDocumentacion)
    .map((Clase) => [new Clase().getNombre(), Clase])
);

class EstadoMapper {
  #modelo;
  #ctx;

  constructor(modelos, ctx) {
    this.#modelo = modelos.Estado;
    this.#ctx = ctx;
  }

  static clasesEstadoDocumentacion() {
    return [...CLASES_ESTADO_DOCUMENTACION.values()];
  }

  aDominio(fila) {
    const clave = `${fila.ambito}|${fila.nombre}`;
    this.#ctx.setIdPorClave("Estado", clave, fila.id);
    if (fila.ambito === "Documentacion") {
      const ClaseEstado = CLASES_ESTADO_DOCUMENTACION.get(fila.nombre);
      if (!ClaseEstado) throw new Error(`Estado de documentación desconocido: «${fila.nombre}».`);
      return new ClaseEstado();
    }
    return this.#ctx.obtener("Estado", clave, () => new Estado(fila.ambito, fila.descripcion, fila.nombre));
  }

  async guardar(estado, transaction) {
    const clave = `${estado.getAmbito()}|${estado.getNombre()}`;
    const idConocido = this.#ctx.getIdPorClave("Estado", clave);
    if (idConocido) return idConocido;
    const [fila] = await this.#modelo.findOrCreate({
      where: { ambito: estado.getAmbito(), nombre: estado.getNombre() },
      defaults: { descripcion: estado.getDescripcion() },
      transaction,
    });
    this.#ctx.setIdPorClave("Estado", clave, fila.id);
    if (estado.getAmbito() !== "Documentacion") this.#ctx.registrar("Estado", clave, estado);
    return fila.id;
  }
}

module.exports = EstadoMapper;
