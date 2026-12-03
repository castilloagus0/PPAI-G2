const Bolsin = require("../../clases/Bolsin");
const CambioEstadoMapper = require("./CambioEstadoMapper");
const RemitoMapper = require("./RemitoMapper");
const { aISO, porId } = require("./utilidades");

class BolsinMapper {
  #modelo;
  #ctx;
  #comisionMedicaMapper;
  #remitoMapper;
  #cambioMapper;

  constructor(modelos, ctx, comisionMedicaMapper, remitoMapper, cambioMapper) {
    this.#modelo = modelos.Bolsin;
    this.#ctx = ctx;
    this.#comisionMedicaMapper = comisionMedicaMapper;
    this.#remitoMapper = remitoMapper;
    this.#cambioMapper = cambioMapper;
  }

  aDominio(fila) {
    const bolsin = Bolsin.reconstruir({
      fecha: aISO(fila.fecha),
      numeroPrecinto: fila.numeroPrecinto,
      numeroBolsin: fila.numeroBolsin,
      numeroDerecinto: fila.numeroDerecinto,
      peso: fila.peso,
      origen: this.#comisionMedicaMapper.aDominio(fila.origen),
      cmDestino: this.#comisionMedicaMapper.aDominio(fila.destino),
      remitos: porId(fila.remitos).map((remito) => this.#remitoMapper.aDominio(remito)),
      cambiosEstado: porId(fila.cambiosEstado).map((cambio) => this.#cambioMapper.aDominio(cambio)),
    });
    this.#ctx.setId(bolsin, fila.id);
    return bolsin;
  }

  /** Persiste el agregado completo: bolsín, remitos, detalles, documentación e historiales. */
  async guardar(bolsin, transaction) {
    let id = this.#ctx.getId(bolsin);
    if (!id) {
      const [fila] = await this.#modelo.findOrCreate({
        where: { numeroPrecinto: bolsin.getNumeroPrecinto() },
        defaults: {
          fecha: bolsin.getFecha(),
          numeroBolsin: bolsin.getNumeroBolsin(),
          numeroDerecinto: bolsin.getNumeroDerecinto(),
          peso: bolsin.getPeso(),
          origenId: await this.#comisionMedicaMapper.guardar(bolsin.getCmOrigen(), transaction),
          destinoId: await this.#comisionMedicaMapper.guardar(bolsin.getCMDestino(), transaction),
        },
        transaction,
      });
      id = fila.id;
      this.#ctx.setId(bolsin, id);
    }
    await this.#cambioMapper.guardarTodos(bolsin.getCambiosEstado(), id, transaction);
    for (const remito of bolsin.getRemitos()) {
      await this.#remitoMapper.guardar(remito, id, transaction);
    }
    return id;
  }

  static inclusiones() {
    return [
      { association: "origen" },
      { association: "destino" },
      RemitoMapper.inclusion(),
      CambioEstadoMapper.inclusion(),
    ];
  }
}

module.exports = BolsinMapper;
