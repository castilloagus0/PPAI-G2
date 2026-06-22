const Bolsin = require("../clases/Bolsin");
const ComisionMedica = require("../clases/ComisionMedica");
const DetalleRemitos = require("../clases/DetalleRemitos");
const Documentacion = require("../clases/Documentacion");
const Empleado = require("../clases/Empleado");
const Estado = require("../clases/Estado");
const Remitos = require("../clases/Remito");
const Sesion = require("../clases/Sesion");
const TipoDocumentacion = require("../clases/TipoDocumentacion");
const Usuario = require("../clases/Usuario");

class GestorRegistrarRecepcionBolsin {
  #pantallaRegistrarRecepcionBolsin;
  #CMUsuarioLog;
  #bolsinesEstadoEnviado;
  #remitosAsociadosABolsin;
  #fechaHoraActual;
  #estadoAnteriorBolsin;
  #estadoNuevoBolsin;
  #estadoAnteriorRemito;
  #estadoNuevoRemito;
  #estadoAnteriorDocumentacion;
  #estadoNuevoDocumentacion;
  #sesion;
  #bolsines;
  #estadoEnviadoBolsin;
  #estadoRecibidoCMDestino;
  #estadoEnviadoRemito;
  #estadoRecibidoAceptadoRemito;
  #estadoEnviadaDocumentacion;
  #estadoRecibidaAceptadaDocumentacion;
  #opcionRecepcionBolsin;

  constructor(pantallaRegistrarRecepcionBolsin = null) {
    this.#pantallaRegistrarRecepcionBolsin = pantallaRegistrarRecepcionBolsin;
    this.#CMUsuarioLog = null;
    this.#bolsinesEstadoEnviado = [];
    this.#remitosAsociadosABolsin = [];
    this.#fechaHoraActual = null;
    this.#estadoAnteriorBolsin = null;
    this.#estadoNuevoBolsin = null;
    this.#estadoAnteriorRemito = null;
    this.#estadoNuevoRemito = null;
    this.#estadoAnteriorDocumentacion = null;
    this.#estadoNuevoDocumentacion = null;
    this.#sesion = null;
    this.#bolsines = [];
    this.#opcionRecepcionBolsin = null;

    this.#crearDatosEnMemoria();
  }

  registrarRecepcionBolsin() {
    this.buscarCMUsuario();
    this.buscarBolsinesEstadoEnviado();
    return {
      cmUsuarioLog: this.#CMUsuarioLog,
      bolsinesEstadoEnviado: this.#bolsinesEstadoEnviado.map((bolsin) =>
        bolsin.mostrarDatos()
      ),
      opcionesRecepcionBolsin: this.#obtenerOpcionesRecepcion(),
    };
  }

  buscarCMUsuario() {
    const usuario = this.#sesion.getUsuarioLog();
    const empleado = usuario.getEmpleado();
    const comisionMedica = empleado.getCM();
    this.#CMUsuarioLog = {
      codigo: comisionMedica.getCodigo(),
      nombre: comisionMedica.getNombre(),
    };
    return this.#CMUsuarioLog;
  }

  buscarBolsinesEstadoEnviado() {
    const comisionMedicaUsuario = this.#sesion.conocerEmpleado().getCM();
    this.#bolsinesEstadoEnviado = this.#bolsines.filter(
      (bolsin) =>
        bolsin.esCMdeOrigen(comisionMedicaUsuario) &&
        bolsin.sosActual() &&
        bolsin.sosEnviado()
    );
    return this.#bolsinesEstadoEnviado;
  }

  buscarRemitosAsociadosABolsin(numeroPrecinto) {
    const bolsin = this.#buscarBolsinPorPrecinto(numeroPrecinto);
    this.#remitosAsociadosABolsin = bolsin ? bolsin.getRemitos() : [];
    return bolsin ? bolsin.buscarDatosRemitos() : [];
  }

  solicitarConfirmacionOpc(numeroPrecinto, opcionRecepcionBolsin) {
    const bolsin = this.#buscarBolsinPorPrecinto(numeroPrecinto);
    const opcion = this.#obtenerOpcionesRecepcion().find(
      (item) => item.codigo === opcionRecepcionBolsin
    );

    return {
      requiereConfirmacion: Boolean(bolsin && opcion),
      bolsin: bolsin ? bolsin.mostrarDatos() : null,
      opcionRecepcionBolsin: opcion || null,
      mensaje:
        bolsin && opcion
          ? "Confirma la seleccion para el registro correspondiente."
          : "No se pudo solicitar confirmacion para la opcion seleccionada.",
    };
  }

  tomarConfirmacionOpc(numeroPrecinto, opcionRecepcionBolsin, confirmado) {
    if (!confirmado) {
      return {
        registrado: false,
        mensaje:
          "El EB no confirma la seleccion de la opcion de recepcion a registrar.",
      };
    }

    this.#opcionRecepcionBolsin = opcionRecepcionBolsin;
    this.actualizarEstadoBolsin(numeroPrecinto);
    return this.finCU(numeroPrecinto);
  }

  actualizarEstadoBolsin(numeroPrecinto) {
    const bolsin = this.#buscarBolsinPorPrecinto(numeroPrecinto);
    if (!bolsin) {
      return false;
    }

    this.#fechaHoraActual = this.obtenerFechaHoraActual();
    this.#estadoAnteriorBolsin = this.#estadoEnviadoBolsin;
    this.#estadoNuevoBolsin = this.#estadoRecibidoCMDestino;
    this.#estadoAnteriorRemito = this.#estadoEnviadoRemito;
    this.#estadoNuevoRemito = this.#estadoRecibidoAceptadoRemito;
    this.#estadoAnteriorDocumentacion = this.#estadoEnviadaDocumentacion;
    this.#estadoNuevoDocumentacion =
      this.#estadoRecibidaAceptadaDocumentacion;

    const responsableCE = this.#sesion.conocerEmpleado();

    bolsin.actualizarEstado(
      this.#estadoNuevoBolsin,
      this.#fechaHoraActual,
      responsableCE
    );
    bolsin.getRemitos().forEach((remito) =>
      remito.actualizarEstadoRem(
        this.#estadoNuevoRemito,
        this.#estadoNuevoDocumentacion,
        this.#fechaHoraActual,
        responsableCE
      )
    );

    return true;
  }

  obtenerFechaHoraActual() {
    return new Date().toISOString();
  }

  finCU(numeroPrecinto) {
    const bolsin = this.#buscarBolsinPorPrecinto(numeroPrecinto);
    return {
      registrado: true,
      mensaje: "La ejecucion exitosa del caso de uso queda registrada.",
      bolsin: bolsin ? bolsin.mostrarDatos() : null,
      remitos: bolsin
        ? bolsin.getRemitos().map((remito) => remito.getDatos())
        : [],
      fechaHoraActual: this.#fechaHoraActual,
    };
  }

  #crearDatosEnMemoria() {
    const cmVillaMaria = new ComisionMedica(
      "CM 01",
      "Sede Central",
      "villamaria@comisionmedica.gob.ar",
      "Villa Maria",
      "0353-400000"
    );
    const cmCordoba = new ComisionMedica(
      "CM 02",
      "Av. Colon 123",
      "cordoba@comisionmedica.gob.ar",
      "Cordoba",
      "0351-400000"
    );
    const cmRioCuarto = new ComisionMedica(
      "CM 03",
      "Sobremonte 456",
      "riocuarto@comisionmedica.gob.ar",
      "Rio Cuarto",
      "0358-400000"
    );
    const cmSanFrancisco = new ComisionMedica(
      "CM 04",
      "Iturraspe 789",
      "sanfrancisco@comisionmedica.gob.ar",
      "San Francisco",
      "03564-400000"
    );
    const cmCarlosPaz = new ComisionMedica(
      "CM 05",
      "San Martin 321",
      "carlospaz@comisionmedica.gob.ar",
      "Carlos Paz",
      "03541-400000"
    );

    this.#estadoEnviadoBolsin = new Estado(
      "Bolsin",
      "Bolsin despachado desde CM origen",
      "Enviado"
    );
    this.#estadoRecibidoCMDestino = new Estado(
      "Bolsin",
      "Bolsin recibido en CM destino",
      "Recibido en CM destino"
    );
    this.#estadoEnviadoRemito = new Estado(
      "Remito",
      "Remito asociado a un bolsin enviado",
      "Enviado"
    );
    this.#estadoRecibidoAceptadoRemito = new Estado(
      "Remito",
      "Remito recibido y aceptado",
      "Recibido y Aceptado"
    );
    this.#estadoEnviadaDocumentacion = new Estado(
      "Documentacion",
      "Documentacion enviada",
      "Enviada"
    );
    this.#estadoRecibidaAceptadaDocumentacion = new Estado(
      "Documentacion",
      "Documentacion recibida y aceptada",
      "Recibida y Aceptada"
    );

    const tipoOriginal = new TipoDocumentacion(
      "Documentacion original recibida desde la CM origen",
      "Original"
    );
    const tipoCopia = new TipoDocumentacion(
      "Copia de documentacion respaldatoria",
      "Copia"
    );

    const empleado = new Empleado(
      "EB-1024",
      "Gomez",
      "ebolsines@comisionmedica.gob.ar",
      "Encargado de Bolsines",
      cmVillaMaria
    );
    const usuario = new Usuario(empleado);
    this.#sesion = new Sesion("2026-06-20T09:00:00.000Z", usuario);

    const remito00124 = new Remitos(
      "2026-06-20T08:10:00.000Z",
      "RM-2023-00124",
      "Remito asociado al bolsin B-9843-XC",
      this.#estadoEnviadoRemito,
      [
        new DetalleRemitos(
          "Comision Medica Villa Maria",
          new Documentacion(
            "Expediente Medico Junta Medica #445",
            "2026-06-19T12:00:00.000Z",
            "DOC-445",
            tipoOriginal,
            this.#estadoEnviadaDocumentacion
          )
        ),
        new DetalleRemitos(
          "Comision Medica Villa Maria",
          new Documentacion(
            "Estudios Complementarios (Rayos X)",
            "2026-06-19T12:15:00.000Z",
            "DOC-446",
            tipoCopia,
            this.#estadoEnviadaDocumentacion
          )
        ),
      ]
    );

    const remito00125 = new Remitos(
      "2026-06-20T08:20:00.000Z",
      "RM-2023-00125",
      "Remito asociado al bolsin B-9843-XC",
      this.#estadoEnviadoRemito,
      [
        new DetalleRemitos(
          "Comision Medica Villa Maria",
          new Documentacion(
            "Informe de Evaluacion Medica Laboral",
            "2026-06-19T12:30:00.000Z",
            "DOC-447",
            tipoOriginal,
            this.#estadoEnviadaDocumentacion
          )
        ),
      ]
    );

    this.#bolsines = [
      new Bolsin(
        "2026-06-20T08:30:00.000Z",
        "B-9843-XC",
        "BOLSIN-9843",
        "",
        1.7,
        cmCordoba,
        cmVillaMaria,
        this.#estadoEnviadoBolsin,
        [remito00124, remito00125]
      ),
      new Bolsin(
        "2026-06-20T08:35:00.000Z",
        "B-8821-KL",
        "BOLSIN-8821",
        "",
        1.2,
        cmRioCuarto,
        cmVillaMaria,
        this.#estadoEnviadoBolsin,
        []
      ),
      new Bolsin(
        "2026-06-20T08:40:00.000Z",
        "B-7734-MN",
        "BOLSIN-7734",
        "",
        1.4,
        cmSanFrancisco,
        cmVillaMaria,
        this.#estadoEnviadoBolsin,
        []
      ),
      new Bolsin(
        "2026-06-20T08:45:00.000Z",
        "B-6612-PQ",
        "BOLSIN-6612",
        "",
        1.1,
        cmCarlosPaz,
        cmVillaMaria,
        this.#estadoEnviadoBolsin,
        []
      ),
    ];
  }

  #buscarBolsinPorPrecinto(numeroPrecinto) {
    return this.#bolsines.find(
      (bolsin) => bolsin.getNumeroPrecinto() === numeroPrecinto
    );
  }

  #obtenerOpcionesRecepcion() {
    return [
      {
        codigo: "contenido_igual",
        descripcion: "El contenido del bolsin es igual al registrado.",
      },
      {
        codigo: "falta_documentacion",
        descripcion:
          "No se recibe toda la documentacion asociada a los remitos que contiene el bolsin.",
      },
      {
        codigo: "documentacion_no_corresponde",
        descripcion: "Existe documentacion que no corresponde al destino.",
      },
      {
        codigo: "redirigir_documentacion",
        descripcion: "La documentacion se debe redirigir a otra area.",
      },
    ];
  }
}

module.exports = GestorRegistrarRecepcionBolsin;
