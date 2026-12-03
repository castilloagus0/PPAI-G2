const EmpleadoMapper = require("./EmpleadoMapper");
const { aISO } = require("./utilidades");

/**
 * Mapper genérico para los tres historiales (CambioEstadoBolsin, CambioEstadoRemito,
 * CambioEstadoDocumentacion): misma estructura, distinta clase, tabla y dueño.
 */
class CambioEstadoMapper {
  #ClaseDominio;
  #modelo;
  #claveDuenio;
  #ctx;
  #estadoMapper;
  #empleadoMapper;

  constructor({ ClaseDominio, modelo, claveDuenio }, ctx, estadoMapper, empleadoMapper) {
    this.#ClaseDominio = ClaseDominio;
    this.#modelo = modelo;
    this.#claveDuenio = claveDuenio;
    this.#ctx = ctx;
    this.#estadoMapper = estadoMapper;
    this.#empleadoMapper = empleadoMapper;
  }

  aDominio(fila) {
    const cambio = this.#ClaseDominio.reconstruir(
      aISO(fila.fechaHoraInicio),
      aISO(fila.fechaHoraFin),
      this.#estadoMapper.aDominio(fila.estado),
      fila.responsableCE ? this.#empleadoMapper.aDominio(fila.responsableCE) : null
    );
    this.#ctx.setId(cambio, fila.id);
    return cambio;
  }

  /** Inserta los cambios nuevos y actualiza la fecha de fin de los ya persistidos. */
  async guardarTodos(cambios, idDuenio, transaction) {
    for (const cambio of cambios) {
      const id = this.#ctx.getId(cambio);
      if (id) {
        await this.#modelo.update({ fechaHoraFin: cambio.getFechaHoraFin() }, { where: { id }, transaction });
        continue;
      }
      const responsable = cambio.getResponsableCE();
      const fila = await this.#modelo.create({
        [this.#claveDuenio]: idDuenio,
        fechaHoraInicio: cambio.getFechaHoraInicio(),
        fechaHoraFin: cambio.getFechaHoraFin(),
        estadoId: await this.#estadoMapper.guardar(cambio.getEstado(), transaction),
        responsableId: responsable ? await this.#empleadoMapper.guardar(responsable, transaction) : null,
      }, { transaction });
      this.#ctx.setId(cambio, fila.id);
    }
  }

  static inclusion() {
    return {
      association: "cambiosEstado",
      include: [{ association: "estado" }, EmpleadoMapper.inclusion("responsableCE")],
    };
  }
}

module.exports = CambioEstadoMapper;
