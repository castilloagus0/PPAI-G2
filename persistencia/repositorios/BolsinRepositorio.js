const BolsinMapper = require("../mappers/BolsinMapper");

class BolsinRepositorio {
  #sequelize;
  #modelos;
  #ctx;
  #mapper;

  constructor({ sequelize, modelos, ctx, mappers }) {
    this.#sequelize = sequelize;
    this.#modelos = modelos;
    this.#ctx = ctx;
    this.#mapper = mappers.bolsin;
  }

  /** Bolsines cuyo destino es la comisión indicada y cuyo estado vigente es «Enviado». */
  async buscarEnviadosPorCMDestino(comisionMedica) {
    const destinoId = this.#ctx.getId(comisionMedica) ??
      (await this.#modelos.ComisionMedica.findOne({ where: { codigo: comisionMedica.getCodigo() } }))?.id;
    if (!destinoId) return [];
    const candidatos = await this.#modelos.Bolsin.findAll({
      attributes: ["id"],
      where: { destinoId },
      include: [{
        association: "cambiosEstado",
        attributes: [],
        required: true,
        where: { fechaHoraFin: null },
        include: [{ association: "estado", attributes: [], required: true, where: { ambito: "Bolsin", nombre: "Enviado" } }],
      }],
    });
    return this.#buscarPorIds(candidatos.map((fila) => fila.id));
  }

  async buscarPorPrecinto(numeroPrecinto) {
    const fila = await this.#modelos.Bolsin.findOne({
      where: { numeroPrecinto },
      include: BolsinMapper.inclusiones(),
    });
    return fila ? this.#mapper.aDominio(fila) : null;
  }

  /** Guarda el bolsín y todo su contenido en una única transacción. */
  async guardar(bolsin) {
    return this.#ctx.enRegistro(() =>
      this.#sequelize.transaction((transaction) => this.#mapper.guardar(bolsin, transaction)));
  }

  async #buscarPorIds(ids) {
    if (ids.length === 0) return [];
    const filas = await this.#modelos.Bolsin.findAll({
      where: { id: ids },
      include: BolsinMapper.inclusiones(),
      order: [["fecha", "ASC"], ["id", "ASC"]],
    });
    return filas.map((fila) => this.#mapper.aDominio(fila));
  }
}

module.exports = BolsinRepositorio;
