const Remito = require("../../clases/Remito");
const DetalleRemitos = require("../../clases/DetalleRemitos");
const CambioEstadoMapper = require("./CambioEstadoMapper");
const DocumentacionMapper = require("./DocumentacionMapper");
const { aISO, porId } = require("./utilidades");

class RemitoMapper {
  #modelos;
  #ctx;
  #documentacionMapper;
  #cambioMapper;

  constructor(modelos, ctx, documentacionMapper, cambioMapper) {
    this.#modelos = modelos;
    this.#ctx = ctx;
    this.#documentacionMapper = documentacionMapper;
    this.#cambioMapper = cambioMapper;
  }

  aDominio(fila) {
    const remito = Remito.reconstruir({
      fecha: aISO(fila.fecha),
      numero: fila.numero,
      remito: fila.remito,
      detalleRemitos: porId(fila.detalles).map((detalle) =>
        new DetalleRemitos(detalle.areaCMDestino, this.#documentacionMapper.aDominio(detalle.documentacion))),
      cambiosEstado: porId(fila.cambiosEstado).map((cambio) => this.#cambioMapper.aDominio(cambio)),
    });
    this.#ctx.setId(remito, fila.id);
    return remito;
  }

  async guardar(remito, bolsinId, transaction) {
    let id = this.#ctx.getId(remito);
    if (!id) {
      const [fila] = await this.#modelos.Remito.findOrCreate({
        where: { numero: remito.getNumero() },
        defaults: { fecha: remito.getFecha(), remito: remito.getRemito(), bolsinId },
        transaction,
      });
      id = fila.id;
      this.#ctx.setId(remito, id);
    }
    await this.#cambioMapper.guardarTodos(remito.getCambiosEstado(), id, transaction);
    for (const detalle of remito.getDetalleRemitos()) {
      const documentacionId = await this.#documentacionMapper.guardar(detalle.getDocumentacion(), transaction);
      await this.#modelos.DetalleRemito.findOrCreate({
        where: { remitoId: id, documentacionId },
        defaults: { areaCMDestino: detalle.getAreaCMDestino() },
        transaction,
      });
    }
    return id;
  }

  static inclusion() {
    return {
      association: "remitos",
      include: [
        { association: "detalles", include: [DocumentacionMapper.inclusion()] },
        CambioEstadoMapper.inclusion(),
      ],
    };
  }
}

module.exports = RemitoMapper;
