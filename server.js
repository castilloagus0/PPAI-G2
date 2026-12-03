const http = require("http");
const fs = require("fs");
const path = require("path");
const GestorRegistrarRecepcionBolsin = require("./gestor/GestorRegistrarRecepcionBolsin");
const Sesion = require("./clases/Sesion");
const { crearPersistencia } = require("./persistencia");

const PORT = process.env.PORT || 3000;
// Usuario logueado: «ebolsines» (Villa María) o «ebolsines.central» (Comisión Médica Central).
const NOMBRE_USUARIO = process.env.USUARIO ||
  (process.env.COMISION_MEDICA_CENTRAL === "1" ? "ebolsines.central" : "ebolsines");
let gestor;

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "GET" && url.pathname === "/") {
      return servirArchivo(res, path.join(__dirname, "pantalla", "index.html"));
    }

    if (req.method === "GET" && url.pathname.startsWith("/pantalla/")) {
      return servirArchivo(res, path.join(__dirname, url.pathname));
    }

    if (req.method === "GET" && url.pathname === "/api/registrar-recepcion-bolsin") {
      return enviarJson(res, 200, await gestor.registrarRecepcionBolsin());
    }

    const matchRemitos = url.pathname.match(/^\/api\/bolsines\/([^/]+)\/remitos$/);
    if (req.method === "GET" && matchRemitos) {
      const numeroPrecinto = decodeURIComponent(matchRemitos[1]);
      return enviarJson(
        res,
        200,
        await gestor.buscarRemitosAsociadosABolsin(numeroPrecinto)
      );
    }

    if (req.method === "POST" && url.pathname === "/api/solicitar-confirmacion") {
      const cuerpo = await leerCuerpo(req);
      return enviarJson(
        res,
        200,
        await gestor.solicitarConfirmacionOpc(
          cuerpo.numeroPrecinto,
          cuerpo.opcionRecepcionBolsin,
          cuerpo.documentosAfectados
        )
      );
    }

    if (req.method === "POST" && url.pathname === "/api/confirmacion") {
      const cuerpo = await leerCuerpo(req);
      return enviarJson(
        res,
        200,
        await gestor.tomarConfirmacionOpc(
          cuerpo.numeroPrecinto,
          cuerpo.opcionRecepcionBolsin,
          cuerpo.confirmado,
          cuerpo.documentosAfectados
        )
      );
    }

    return enviarJson(res, 404, { mensaje: "Recurso no encontrado" });
  } catch (error) {
    return enviarJson(res, 500, { mensaje: error.message });
  }
});

async function iniciar() {
  const persistencia = crearPersistencia();
  await persistencia.inicializar();
  const usuario = await persistencia.repositorios.usuarios.buscarPorNombreUsuario(NOMBRE_USUARIO);
  if (!usuario) throw new Error(`No existe el usuario «${NOMBRE_USUARIO}».`);
  gestor = new GestorRegistrarRecepcionBolsin(null, {
    sesion: new Sesion(new Date().toISOString(), usuario),
    bolsinRepositorio: persistencia.repositorios.bolsines,
    estadoRepositorio: persistencia.repositorios.estados,
  });
  server.listen(PORT, () => {
    console.log(`Servidor iniciado en http://localhost:${PORT} (usuario: ${NOMBRE_USUARIO})`);
  });
}

iniciar().catch((error) => {
  console.error("No se pudo iniciar el servidor:", error);
  process.exit(1);
});

function servirArchivo(res, rutaArchivo) {
  const rutaNormalizada = path.normalize(rutaArchivo);
  const raizPantalla = path.join(__dirname, "pantalla");
  const esIndex = rutaNormalizada === path.join(raizPantalla, "index.html");

  if (!esIndex && !rutaNormalizada.startsWith(raizPantalla)) {
    return enviarJson(res, 403, { mensaje: "Acceso no permitido" });
  }

  fs.readFile(rutaNormalizada, (error, contenido) => {
    if (error) {
      return enviarJson(res, 404, { mensaje: "Archivo no encontrado" });
    }
    const extension = path.extname(rutaNormalizada);
    res.writeHead(200, {
      "Content-Type": contentTypes[extension] || "text/plain; charset=utf-8",
    });
    res.end(contenido);
  });
}

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    let datos = "";
    req.on("data", (chunk) => {
      datos += chunk;
    });
    req.on("end", () => {
      try {
        resolve(datos ? JSON.parse(datos) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function enviarJson(res, estado, datos) {
  res.writeHead(estado, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(datos));
}
