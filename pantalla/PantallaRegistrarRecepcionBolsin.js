class PantallaRegistrarRecepcionBolsin {
  #Bolsin;
  #BolsinSelecc;
  #CMUsuarioLog;
  #opcionRegistroBolsin;
  #opcionSeleccion;
  #opcionCancelar;
  #opcionConfirmar;

  constructor() {
    this.#Bolsin = null;
    this.#BolsinSelecc = null;
    this.#CMUsuarioLog = null;
    this.#opcionRegistroBolsin = null;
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
    this.mostrarOpcionesRecepcionBolsin();
    if (this.#Bolsin.length > 0) {
      this.tomarSeleccionBolsin(this.#Bolsin[0].numeroPrecinto);
    }
  }

  mostrarCMUsuarioLog() {
    document.getElementById("cmActual").textContent = this.#CMUsuarioLog.nombre;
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

    remitos.forEach((remito, indice) => {
      const bloque = document.createElement("article");
      bloque.className = `remito ${indice === 0 ? "open" : ""}`;
      const filas = remito.documentacion
        .map(
          (detalle) => `
            <tr>
              <td>${detalle.documentacion.asunto}</td>
              <td>${detalle.documentacion.tipoDocumentacion}</td>
            </tr>
          `
        )
        .join("");

      bloque.innerHTML = `
        <button class="remito-header" type="button" aria-expanded="${indice === 0}">
          <span class="remito-icon">▱</span>
          <span>Nro. de Remito: <strong>${remito.numero}</strong></span>
          <span class="chevron">${indice === 0 ? "^" : "⌄"}</span>
        </button>
        <div class="remito-body">
          <table class="docs-table">
            <thead>
              <tr>
                <th>ASUNTO</th>
                <th>TIPO DE DOCUMENTACION</th>
              </tr>
            </thead>
            <tbody>${filas}</tbody>
          </table>
        </div>
      `;
      const boton = bloque.querySelector(".remito-header");
      boton.addEventListener("click", () => {
        const abierto = bloque.classList.toggle("open");
        boton.setAttribute("aria-expanded", String(abierto));
        bloque.querySelector(".chevron").textContent = abierto ? "^" : "⌄";
      });
      contenedor.appendChild(bloque);
    });
  }

  mostrarOpcionesRecepcionBolsin() {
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
        />
        <span>${opcion.descripcion}</span>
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
    document.getElementById(
      "precintoSeleccionado"
    ).textContent = `# ${numeroPrecinto}`;

    document.querySelectorAll("#tablaBolsines tr").forEach((fila) => {
      fila.classList.toggle(
        "selected",
        fila.dataset.precinto === numeroPrecinto
      );
    });

    const respuesta = await fetch(
      `/api/bolsines/${encodeURIComponent(numeroPrecinto)}/remitos`
    );
    const remitos = await respuesta.json();
    this.mostrarDatosRemitos(remitos);
  }

  tomarSeleccionOpcion(opcionSeleccionada) {
    this.#opcionSeleccion = opcionSeleccionada;
  }

  async confirmarSeleccionOpc(confirmado = null) {
    if (!this.#BolsinSelecc || !this.#opcionSeleccion) {
      return;
    }

    if (confirmado === true) {
      const respuesta = await fetch("/api/confirmacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          numeroPrecinto: this.#BolsinSelecc.numeroPrecinto,
          opcionRecepcionBolsin: this.#opcionSeleccion,
          confirmado: true,
        }),
      });
      const resultado = await respuesta.json();
      this.mostrarEjecucionExitosa(resultado);
      await this.habilitarVentana();
      return;
    }

    const respuesta = await fetch("/api/solicitar-confirmacion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        numeroPrecinto: this.#BolsinSelecc.numeroPrecinto,
        opcionRecepcionBolsin: this.#opcionSeleccion,
      }),
    });
    const datos = await respuesta.json();

    document.getElementById("mensajeConfirmacion").textContent = datos.mensaje;
    document.getElementById("modalConfirmacion").classList.remove("hidden");
  }

  mostrarEjecucionExitosa(resultado) {
    const toast = document.getElementById("toast");
    toast.textContent = resultado.mensaje;
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 4200);
  }
}
