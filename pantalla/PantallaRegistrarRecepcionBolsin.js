class PantallaRegistrarRecepcionBolsin {
  #Bolsin;
  #BolsinSelecc;
  #CMUsuarioLog;
  #opcionRegistroBolsin;
  #opcionSeleccion;
  #opcionCancelar;
  #opcionConfirmar;
  #remitos = [];
  #procesando = false;

  constructor() {
    this.#Bolsin = [];
    this.#BolsinSelecc = null;
    this.#CMUsuarioLog = null;
    this.#opcionRegistroBolsin = [];
    this.#opcionSeleccion = null;
    this.#opcionCancelar = null;
    this.#opcionConfirmar = null;
  }

  async habilitarVentana() {
    const respuesta = await fetch("/api/registrar-recepcion-bolsin");
    const datos = await respuesta.json();
    this.#CMUsuarioLog = datos.cmUsuarioLog;
    this.#Bolsin = datos.bolsinesEstadoEnviado;
    this.#opcionRegistroBolsin = datos.opcionesRecepcionBolsin;
    this.mostrarCMUsuarioLog();
    this.mostrarBolsinesEstadoEnviado();
    filtrar();
    await this.tomarSeleccionBolsin(null);
  }

  mostrarCMUsuarioLog() {
    document.getElementById("cmActual").textContent = this.#CMUsuarioLog.nombre;
    document.getElementById("cmSede").textContent = `${this.#CMUsuarioLog.nombre} · ${this.#CMUsuarioLog.codigo}`;
  }

  mostrarBolsinesEstadoEnviado() {
    const cuerpoTabla = document.getElementById("tablaBolsines");
    cuerpoTabla.innerHTML = "";

    this.#Bolsin.forEach((bolsin) => {
      const fila = document.createElement("tr");
      fila.dataset.precinto = bolsin.numeroPrecinto;
      fila.innerHTML = `
        <td><span class="radio-dot"></span></td>
        <td>${bolsin.origen} (${bolsin.codigoOrigen})</td>
        <td class="precinto">${bolsin.numeroPrecinto}</td>
      `;
      fila.addEventListener("click", () =>
        this.tomarSeleccionBolsin(bolsin.numeroPrecinto)
      );
      cuerpoTabla.appendChild(fila);
    });
  }

  mostrarDatosRemitos(remitos) {
    const contenedor = document.getElementById("remitosContainer");
    contenedor.innerHTML = "";
    const requiereDocumentos = this.#opcionSeleccion !== "contenido_igual";
    const redirigir = this.#opcionSeleccion === "redirigir_documentacion";
    document.getElementById("seleccionDocumentos").hidden = !requiereDocumentos || remitos.length === 0;

    remitos.forEach((remito, indice) => {
      const bloque = document.createElement("article");
      bloque.className = `remito ${indice === 0 ? "open" : ""}`;
      bloque.innerHTML = `
        <button class="remito-header" type="button" aria-expanded="${indice === 0}">
          <span class="remito-icon">▱</span>
          <span>Nro. de Remito: <strong></strong></span>
          <span class="chevron">${indice === 0 ? "^" : "⌄"}</span>
        </button>
        <div class="remito-body">
          <table class="docs-table">
            <thead>
              <tr>
                ${requiereDocumentos ? "<th scope='col' class='marca-documento' aria-label='Marcar documento'></th>" : ""}
                <th scope="col">Asunto</th>
                <th scope="col">Tipo de documentación</th>
                ${redirigir ? "<th scope='col'>Área de destino</th>" : ""}
              </tr>
            </thead>
            <tbody></tbody>
          </table>
        </div>
      `;
      const boton = bloque.querySelector(".remito-header");
      boton.querySelector("strong").textContent = remito.numero;
      const cuerpo = bloque.querySelector("tbody");
      for (const detalle of remito.documentacion) {
        const { numero, asunto, tipoDocumentacion } = detalle.documentacion;
        const fila = cuerpo.insertRow();
        if (requiereDocumentos) {
          const seleccion = document.createElement("input");
          seleccion.type = "checkbox";
          seleccion.name = "documentoAfectado";
          seleccion.value = numero;
          seleccion.disabled = redirigir && !detalle.areaCMDestino;
          seleccion.setAttribute("aria-label", `Marcar ${numero}: ${asunto}`);
          fila.insertCell().appendChild(seleccion);
        }
        fila.insertCell().textContent = asunto;
        fila.insertCell().textContent = tipoDocumentacion;
        if (redirigir) fila.insertCell().textContent = detalle.areaCMDestino ?? "Sin área asignada";
      }
      boton.addEventListener("click", () => {
        const abierto = bloque.classList.toggle("open");
        boton.setAttribute("aria-expanded", String(abierto));
        bloque.querySelector(".chevron").textContent = abierto ? "^" : "⌄";
      });
      contenedor.appendChild(bloque);
    });
  }

  mostrarOpcionesRecepcionBolsin() {
    document.getElementById("opcionesForm").hidden = false;
    const contenedor = document.getElementById("opcionesContainer");
    contenedor.innerHTML = "";

    this.#opcionRegistroBolsin.forEach((opcion, indice) => {
      const etiqueta = document.createElement("label");
      etiqueta.className = "option";
      etiqueta.innerHTML = `
        <input
          type="radio"
          name="opcionRecepcion"
          value="${opcion.codigo}"
          ${indice === 0 ? "checked" : ""}
          ${opcion.codigo === "redirigir_documentacion" && !this.#CMUsuarioLog.esCentral ? "disabled" : ""}
        />
        <span>${opcion.descripcion}${opcion.codigo === "redirigir_documentacion" && !this.#CMUsuarioLog.esCentral
          ? " <small>Disponible en la Comisión Médica Central.</small>" : ""}</span>
      `;
      etiqueta.addEventListener("change", () =>
        this.tomarSeleccionOpcion(opcion.codigo)
      );
      contenedor.appendChild(etiqueta);
    });

    this.#opcionSeleccion = this.#opcionRegistroBolsin[0].codigo;
  }

  async tomarSeleccionBolsin(numeroPrecinto) {
    this.#BolsinSelecc = this.#Bolsin.find(
      (bolsin) => bolsin.numeroPrecinto === numeroPrecinto
    );
    this.#opcionSeleccion = this.#opcionRegistroBolsin[0]?.codigo ?? null;
    document.getElementById("opcionesForm").hidden = true;
    this.#remitos = [];
    this.mostrarDatosRemitos(this.#remitos);
    const registrar = document.getElementById("btnRegistrar");
    registrar.disabled = true;
    document.getElementById(
      "precintoSeleccionado"
    ).textContent = this.#BolsinSelecc ? `# ${numeroPrecinto}` : "Sin selección";

    document.querySelectorAll("#tablaBolsines tr").forEach((fila) => {
      fila.classList.toggle(
        "selected",
        fila.dataset.precinto === numeroPrecinto
      );
    });

    if (!this.#BolsinSelecc) return;
    const seleccion = this.#BolsinSelecc;
    try {
      const respuesta = await fetch(`/api/bolsines/${encodeURIComponent(numeroPrecinto)}/remitos`);
      const remitos = await respuesta.json();
      if (seleccion !== this.#BolsinSelecc) return;
      if (!respuesta.ok || !Array.isArray(remitos) || remitos.length === 0) {
        throw new Error("El bolsín ya no está disponible o no tiene remitos.");
      }
      this.#remitos = remitos;
      this.mostrarDatosRemitos(remitos);
      this.mostrarOpcionesRecepcionBolsin();
      registrar.disabled = this.#procesando;
    } catch (error) {
      if (seleccion === this.#BolsinSelecc) this.#mostrarResultado(error.message, true);
    }
  }

  tomarSeleccionOpcion(opcionSeleccionada) {
    this.#opcionSeleccion = opcionSeleccionada;
    this.mostrarDatosRemitos(this.#remitos);
  }

  async confirmarSeleccionOpc(confirmado = null) {
    if (this.#procesando) return;
    const solicitar = confirmado === null;
    let datos = this.#opcionConfirmar;
    if (solicitar) {
      if (!this.#BolsinSelecc || !this.#remitos.length || !this.#opcionSeleccion) return;
      datos = {
        numeroPrecinto: this.#BolsinSelecc.numeroPrecinto,
        opcionRecepcionBolsin: this.#opcionSeleccion,
        documentosAfectados: [...document.querySelectorAll('input[name="documentoAfectado"]:checked')]
          .map((campo) => campo.value),
      };
    } else {
      if (!datos) return;
      datos = { ...datos, confirmado };
      this.#opcionConfirmar = null;
    }
    this.#procesando = true;
    const registrar = document.getElementById("btnRegistrar");
    registrar.disabled = true;
    try {
      const respuesta = await fetch(solicitar ? "/api/solicitar-confirmacion" : "/api/confirmacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const resultado = await respuesta.json();
      if (solicitar && respuesta.ok && resultado.requiereConfirmacion) {
        this.#opcionConfirmar = datos;
        document.getElementById("mensajeConfirmacion").textContent = resultado.mensaje;
        document.getElementById("modalConfirmacion").classList.remove("hidden");
        document.getElementById("btnNoConfirmar").focus();
      } else if (!solicitar && respuesta.ok && resultado.registrado) {
        this.mostrarEjecucionExitosa(resultado);
        await this.habilitarVentana();
      } else if (confirmado !== false) {
        this.#mostrarResultado(resultado.mensaje, true);
      }
    } catch {
      this.#mostrarResultado("No se pudo comunicar el resultado de la recepción.", true);
    } finally {
      this.#procesando = false;
      registrar.disabled = !this.#BolsinSelecc || this.#remitos.length === 0;
    }
  }

  mostrarEjecucionExitosa(resultado) {
    this.#mostrarResultado(resultado.mensaje, resultado.notificacion === "fallida");
  }

  #mostrarResultado(mensaje, error) {
    const toast = document.getElementById("toast");
    toast.textContent = mensaje;
    toast.classList.toggle("toast-error", error);
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 4200);
  }
}
