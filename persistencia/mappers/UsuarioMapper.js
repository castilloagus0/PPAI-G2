const Usuario = require("../../clases/Usuario");
const EmpleadoMapper = require("./EmpleadoMapper");

class UsuarioMapper {
  #modelo;
  #ctx;
  #empleadoMapper;

  constructor(modelos, ctx, empleadoMapper) {
    this.#modelo = modelos.Usuario;
    this.#ctx = ctx;
    this.#empleadoMapper = empleadoMapper;
  }

  aDominio(fila) {
    const usuario = this.#ctx.obtener("Usuario", fila.nombreUsuario, () =>
      new Usuario(this.#empleadoMapper.aDominio(fila.empleado), fila.nombreUsuario));
    this.#ctx.setId(usuario, fila.id);
    return usuario;
  }

  async guardar(usuario, transaction) {
    const idConocido = this.#ctx.getId(usuario);
    if (idConocido) return idConocido;
    const empleadoId = await this.#empleadoMapper.guardar(usuario.getEmpleado(), transaction);
    const [fila] = await this.#modelo.findOrCreate({
      where: { nombreUsuario: usuario.getNombreUsuario() },
      defaults: { empleadoId },
      transaction,
    });
    this.#ctx.registrar("Usuario", usuario.getNombreUsuario(), usuario);
    this.#ctx.setId(usuario, fila.id);
    return fila.id;
  }

  static inclusiones() {
    return [EmpleadoMapper.inclusion("empleado")];
  }
}

module.exports = UsuarioMapper;
