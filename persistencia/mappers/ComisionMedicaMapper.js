const ComisionMedica = require("../../clases/ComisionMedica");

class ComisionMedicaMapper {
  #modelo;
  #ctx;

  constructor(modelos, ctx) {
    this.#modelo = modelos.ComisionMedica;
    this.#ctx = ctx;
  }

  aDominio(fila) {
    const comision = this.#ctx.obtener("ComisionMedica", fila.codigo, () => new ComisionMedica(
      fila.codigo, fila.direccion, fila.email, fila.nombre, fila.telefono, fila.esCentral
    ));
    this.#ctx.setId(comision, fila.id);
    return comision;
  }

  async guardar(comision, transaction) {
    const idConocido = this.#ctx.getId(comision);
    if (idConocido) return idConocido;
    const [fila] = await this.#modelo.findOrCreate({
      where: { codigo: comision.getCodigo() },
      defaults: {
        direccion: comision.getDireccion(),
        email: comision.getEmail(),
        nombre: comision.getNombre(),
        telefono: comision.getTelefono(),
        esCentral: comision.esComisionMedicaCentral(),
      },
      transaction,
    });
    this.#ctx.registrar("ComisionMedica", comision.getCodigo(), comision);
    this.#ctx.setId(comision, fila.id);
    return fila.id;
  }
}

module.exports = ComisionMedicaMapper;
