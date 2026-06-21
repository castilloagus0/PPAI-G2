const pantallaRegistrarRecepcionBolsin = new PantallaRegistrarRecepcionBolsin();

document.addEventListener("DOMContentLoaded", () => {
  pantallaRegistrarRecepcionBolsin.habilitarVentana();

  document.getElementById("btnRegistrar").addEventListener("click", () => {
    pantallaRegistrarRecepcionBolsin.confirmarSeleccionOpc();
  });

  document.getElementById("btnCancelar").addEventListener("click", () => {
    window.location.reload();
  });

  document.getElementById("btnNoConfirmar").addEventListener("click", () => {
    document.getElementById("modalConfirmacion").classList.add("hidden");
  });

  document.getElementById("btnConfirmar").addEventListener("click", async () => {
    document.getElementById("modalConfirmacion").classList.add("hidden");
    await pantallaRegistrarRecepcionBolsin.confirmarSeleccionOpc(true);
  });

  document.getElementById("filtroOrigen").addEventListener("input", filtrar);
  document.getElementById("filtroPrecinto").addEventListener("input", filtrar);
});

function filtrar() {
  const origen = document.getElementById("filtroOrigen").value.toLowerCase();
  const precinto = document.getElementById("filtroPrecinto").value.toLowerCase();

  document.querySelectorAll("#tablaBolsines tr").forEach((fila) => {
    const visible =
      fila.children[1].textContent.toLowerCase().includes(origen) &&
      fila.children[2].textContent.toLowerCase().includes(precinto);
    fila.style.display = visible ? "" : "none";
  });
}
