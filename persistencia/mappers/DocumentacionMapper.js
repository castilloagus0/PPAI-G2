const Documentacion = require("../../clases/Documentacion");
const CambioEstadoMapper = require("./CambioEstadoMapper");
const { aISO, porId } = require("./utilidades");

class DocumentacionMapper {
  #modelo;
  #ctx;
  #tipoMapper;
  #cambioMapper;

  constructor(modelos, ctx, tipoMapper, cambioMapper) {
    this.#modelo = modelos.Documentacion;
    this.#ctx = ctx;
    this.#tipoMapper = tipoMapper;
    this.#cambioMapper = cambioMapper;
  }

  aDominio(fila) {
    const documentacion = Documentacion.reconstruir({
      asunto: fila.asunto,
      fechaBase: aISO(fila.fechaBase),
      numero: fila.numero,
      tipoDocumentacion: this.#tipoMapper.aDominio(fila.tipoDocumentacion),
      cambiosEstado: porId(fila.cambiosEstado).map((cambio) => this.#cambioMapper.aDominio(cambio)),
    });
    this.#ctx.setId(documentacion, fila.id);
    return documentacion;
  }

  async guardar(documentacion, transaction) {
    let id = this.#ctx.getId(documentacion);
    if (!id) {
      const [fila] = await this.#modelo.findOrCreate({
        where: { numero: documentacion.getNumero() },
        defaults: {
          asunto: documentacion.getAsunto(),
          fechaBase: documentacion.getFechaBase(),
          tipoDocumentacionId: await this.#tipoMapper.guardar(documentacion.getTipo(), transaction),
        },
        transaction,
      });
      id = fila.id;
      this.#ctx.setId(documentacion, id);
    }
    await this.#cambioMapper.guardarTodos(documentacion.getCambiosEstado(), id, transaction);
    return id;
  }

  static inclusion() {
    return {
      association: "documentacion",
      include: [{ association: "tipoDocumentacion" }, CambioEstadoMapper.inclusion()],
    };
  }
}

module.exports = DocumentacionMapper;
