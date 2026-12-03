# Documentacion del Proyecto

## Nombre del proyecto

**Registrar recepcion de bolsin**

Este proyecto implementa el caso de uso numero 28 del Trabajo Practico Aplicacion Integradora: **Registrar recepcion de bolsin**.

La aplicacion permite simular la recepcion de un bolsin enviado desde una Comision Medica de origen hacia una Comision Medica destino. El usuario puede ver los bolsines pendientes, consultar los remitos asociados, revisar la documentacion incluida y confirmar la recepcion.

## Objetivo del sistema

El objetivo principal es representar en codigo el flujo definido en los artefactos de analisis y diseno del caso de uso.

La pantalla permite que el Encargado de Bolsines:

- Ingrese a la opcion de registrar recepcion de bolsin.
- Visualice la Comision Medica actual del usuario logueado.
- Consulte los bolsines que se encuentran en estado **Enviado**.
- Seleccione un bolsin pendiente de recepcion.
- Revise los remitos y documentacion asociados al bolsin.
- Seleccione el estado de la recepcion.
- Confirme la operacion.
- Actualice el estado del bolsin, de los remitos y de la documentacion.

Los datos se guardan en una base de datos **SQLite** mediante el ORM **Sequelize**. La primera vez que se inicia el servidor se cargan datos iniciales de prueba, y desde ahí cada recepción registrada queda guardada.

## Tecnologias utilizadas

Detalles de implementación solicitados por la consigna:

| Aspecto | Elección |
|---|---|
| Lenguaje de programación | JavaScript (Node.js 22) |
| Framework de programación | Ninguno en el backend (módulo `http` nativo de Node.js); frontend en JavaScript vanilla |
| Tecnología | Web (servidor Node.js + navegador) |
| Base de datos | SQLite 3 (archivo `data/ppai.sqlite`) |
| Framework de persistencia | Sequelize 6 (ORM), con los patrones Repository y Data Mapper |
| Contenedor (opcional) | Docker / Docker Compose |

## Estructura del proyecto

El proyecto esta organizado en cuatro capas: pantalla, gestor, clases de dominio y persistencia.

```text
.
├── clases          # entidades de dominio (incluye el patrón State)
├── gestor          # control del caso de uso
├── pantalla        # interfaz (boundary)
├── persistencia    # capa de persistencia (Sequelize + SQLite)
├── test            # pruebas automatizadas
├── data            # archivo SQLite (se crea al iniciar, no se versiona)
├── server.js
├── Dockerfile
├── docker-compose.yml
└── documentacion.md
```

### Carpeta `pantalla`

Contiene los archivos relacionados con la interfaz grafica.

```text
pantalla/
├── index.html
├── styles.css
├── app.js
└── PantallaRegistrarRecepcionBolsin.js
```

Esta carpeta representa la frontera del sistema, es decir, la parte con la que interactua el usuario.

Sus responsabilidades principales son:

- Mostrar la pantalla de registro de recepcion.
- Renderizar la lista de bolsines pendientes.
- Mostrar los remitos y documentacion del bolsin seleccionado.
- Permitir seleccionar una opcion de recepcion.
- Solicitar confirmacion al usuario.
- Mostrar mensajes de resultado.

### Carpeta `gestor`

Contiene la clase controladora del caso de uso.

```text
gestor/
└── GestorRegistrarRecepcionBolsin.js
```

El gestor coordina el flujo principal del caso de uso. Es el encargado de pedir datos a las entidades, buscar los bolsines disponibles, obtener los remitos asociados y actualizar los estados cuando el usuario confirma la recepcion.

Recibe por constructor la `Sesion` del usuario logueado y los repositorios `BolsinRepositorio` y `EstadoRepositorio`. Con ellos obtiene los bolsines y estados desde la base, opera sobre los objetos de dominio y al confirmar llama a `bolsinRepositorio.guardar(bolsin)`. Los métodos que acceden a la base son `async`.

En terminos simples, el gestor funciona como el "director" de la operacion.

### Carpeta `clases`

Contiene las clases de dominio del sistema.

```text
clases/
├── Bolsin.js
├── CambioEstadoBolsin.js
├── CambioEstadoDocumentacion.js
├── CambioEstadoRemito.js
├── ComisionMedica.js
├── DetalleRemitos.js
├── Documentacion.js
├── Empleado.js
├── Estado.js
├── EstadoDocumentacion.js
├── NotificadorRecepcionBolsin.js
├── Remito.js
├── Sesion.js
├── TipoDocumentacion.js
└── Usuario.js
```

Estas clases representan los elementos principales del dominio:

- El bolsin.
- Los remitos asociados.
- La documentacion incluida.
- Los estados.
- Los cambios de estado.
- La Comision Medica.
- El empleado logueado.
- El usuario asociado a la sesion.
- La sesion del usuario.

Cada clase tiene su propio archivo para mantener el proyecto ordenado y consistente con el diagrama de clases.

### Carpeta `persistencia`

Contiene la capa de persistencia. El gestor sólo conoce los **repositorios**; las entidades de `clases` no conocen la base de datos (no importan Sequelize ni tienen métodos `save`).

```text
persistencia/
├── index.js                 # crearPersistencia(): arma conexión → modelos → mappers → repositorios
├── config/database.js       # conexión Sequelize a SQLite (variable DB_STORAGE)
├── ContextoPersistencia.js  # identity map + ids persistidos fuera del dominio
├── modelos/                 # modelos Sequelize = tablas y claves foráneas
├── mappers/                 # traducen fila ↔ objeto de dominio (Data Mapper)
├── repositorios/            # BolsinRepositorio, EstadoRepositorio, UsuarioRepositorio
├── seed/datosIniciales.js   # datos de prueba, creados como objetos de dominio
└── scripts/reiniciarBase.js # npm run db:reset
```

Dependencias entre capas:

```text
Pantalla ──HTTP──► Gestor ──usa──► Entidades (clases/)
                     │                 ▲
                     └──► Repositorios ┘ (construyen y leen entidades)
                              │
                         Mappers → Modelos Sequelize → SQLite
```

Tablas: `comision_medica`, `empleado`, `usuario`, `estado`, `tipo_documentacion`, `bolsin`, `remito`, `detalle_remito`, `documentacion`, `cambio_estado_bolsin`, `cambio_estado_remito` y `cambio_estado_documentacion`.

Decisiones principales:

- **Patrón State persistido:** la tabla `estado` guarda `ambito` y `nombre`. `EstadoMapper` tiene un registro nombre → subclase de `EstadoDocumentacion`, así una documentación cargada desde la base vuelve a tener su estado concreto (`EnBolsinEnviado`, `RecibidaYAceptada`, etc.) y sigue validando transiciones.
- **Historial:** cada cambio de estado es una fila. Al registrar la recepción se cierra el cambio vigente (`fecha_hora_fin`) y se inserta el nuevo con su empleado responsable.
- **Transacción:** `BolsinRepositorio.guardar(bolsin)` guarda bolsín, remitos, detalles, documentación e historiales en una única transacción. Si algo falla, no queda una recepción a medias.
- **Identidad:** las entidades de catálogo (comisiones, empleados, estados) se materializan una sola vez por base, de modo que el dominio puede seguir comparando por identidad. Los ids de las filas se guardan fuera del dominio.
- **Rehidratación:** `Bolsin`, `Remito`, `Documentacion` y los `CambioEstado*` tienen un método estático `reconstruir(...)` para crear el objeto con su historial ya existente.

## Como funciona el sistema

Cuando se inicia la aplicacion, el servidor Node.js muestra la pantalla principal en el navegador.

Al cargar la pantalla, el frontend solicita al backend la informacion inicial del caso de uso. El gestor responde con:

- La Comision Medica del usuario logueado.
- Los bolsines pendientes de recepcion.
- Las opciones posibles para registrar la recepcion.

Luego, el usuario puede seleccionar un bolsin. Al hacerlo, la pantalla consulta los remitos asociados a ese bolsin y muestra la documentacion correspondiente.

La comisión médica del usuario busca los bolsines enviados que tienen esa comisión como destino. La pantalla permite filtrar esos resultados por origen y precinto.

Cuando el usuario selecciona una opción y presiona **Registrar recepción**, el sistema pide confirmación del precinto, la opción y los documentos marcados. El gestor revalida la selección. Cada `Documentacion` toma su estado vigente del historial y le delega `recibir()`. El bolsín prepara todas las transiciones antes de registrar la recepción.

En el flujo basico implementado:

- El bolsin pasa de **Enviado** a **Recibido en CM destino**.
- Los remitos pasan de **En Bolsín Enviado** a **Recibido y Aceptado**.
- La documentación pasa de **En Bolsín Enviado** a **Recibida y Aceptada**.

Con faltantes, los documentos marcados pasan a **No Recibida** y los remitos afectados a **Recibido y Aceptado Parcial**. Cuando un documento se rechaza o se redirige, el remito afectado conserva su estado. Los remitos sin incidencias quedan recibidos y aceptados. La opción de redirección requiere que el destino sea la Comisión Médica Central y que el documento tenga un área interna asignada.

Una vez registrada la recepción, el CU 29 genera un aviso simulado en memoria para la comisión de origen. La pantalla distingue entre aviso simulado y falla de notificación. Una falla del aviso conserva el registro de recepción.

## Datos iniciales

Al iniciar el servidor por primera vez, se crean las tablas y se cargan datos de prueba desde `persistencia/seed/datosIniciales.js`. Para volver a ese estado inicial se ejecuta `npm run db:reset`.

Usuarios disponibles (se elige con la variable `USUARIO`):

| Usuario | Empleado | Comisión Médica |
|---|---|---|
| `ebolsines` (por defecto) | EB-1024 | Villa María |
| `ebolsines.central` | EB-0001 | Comisión Médica Central |
| `ebolsines.cordoba` | EB-2030 | Córdoba |

Bolsines enviados:

- Hacia **Villa María**: `B-9843-XC` (remitos `RM-2023-00124` y `RM-2023-00125`, documentos `DOC-445`, `DOC-446` y `DOC-447`), `B-8821-KL`, `B-7734-MN` y `B-6612-PQ`.
- Hacia la **Comisión Médica Central** (documentación con área de destino): `C-9843-XC` (documentos `DOC-545` a `DOC-547`) y `C-8821-KL`.
- `B-7000-SL` sale de Villa María hacia Córdoba, así que no aparece en el listado de recepción de Villa María.

Para probar A5 (redirigir a otra área) con una sesión de la Comisión Médica Central, ejecutar `npm run start:central` o `USUARIO=ebolsines.central node server.js`. La aceptación o rechazo posterior por el área está disponible en el dominio de `Documentacion` como interacción separada de la pantalla de recepción de bolsines.

Las pruebas se ejecutan con `npm test`. Usan una base SQLite en memoria, nueva en cada prueba: `test/cu28.test.js` cubre el caso de uso y `test/persistencia.test.js` cubre que los datos se guarden, se recuperen y se reviertan si falla la transacción.

## Requisitos para ejecutar el proyecto

Para ejecutar el proyecto desde cero se necesita tener instalado:

- **Node.js**
- Un navegador web moderno

Las dependencias (`sequelize` y `sqlite3`) se instalan con `npm install`. No hace falta instalar un servidor de base de datos: SQLite guarda todo en un único archivo.

Como alternativa, alcanza con tener **Docker** (ver más abajo).

## Como ejecutar el proyecto desde cero

### 1. Abrir una terminal

Ubicarse en la carpeta raiz del proyecto:



### 2. Verificar que Node.js este instalado

Ejecutar:

```bash
node -v
```

Si aparece una version, por ejemplo `v22.18.0`, significa que Node.js esta instalado correctamente.

### 3. Instalar dependencias

```bash
npm install
```

### 4. Iniciar el servidor

Ejecutar:

```bash
npm start
```

La primera vez se crea `data/ppai.sqlite` con los datos iniciales.

Si todo esta correcto, la terminal mostrara un mensaje similar a:

```text
Servidor iniciado en http://localhost:3000
```

### 5. Abrir la aplicacion

Ingresar desde el navegador a:

```text
http://localhost:3000
```

### 6. Probar el flujo

Una vez abierta la pantalla:

1. Observar la Comision Medica actual.
2. Seleccionar un bolsin pendiente.
3. Revisar los remitos asociados.
4. Seleccionar una opcion de recepcion.
5. Presionar **Registrar recepcion**.
6. Confirmar la operacion.
7. Verificar el mensaje de exito.

## Como cambiar el puerto

Por defecto, el servidor se ejecuta en el puerto `3000`.

Si se quiere usar otro puerto, se puede ejecutar:

```bash
PORT=4000 node server.js
```

En ese caso, la aplicacion se abre en:

```text
http://localhost:4000
```

## Como ejecutar con Docker

```bash
docker compose up --build
```

La aplicación queda en `http://localhost:3000`. La base SQLite se guarda en el volumen `ppai-data`, así que los datos se mantienen aunque se reinicie el contenedor.

- Usuario de la Comisión Médica Central: `USUARIO=ebolsines.central docker compose up`
- Volver a los datos iniciales: `docker compose down -v` (borra el volumen)

## Como detener el servidor

En la terminal donde esta corriendo el servidor, presionar:

```text
Ctrl + C
```

## Consideraciones importantes

- La información se guarda en SQLite (`data/ppai.sqlite`, o la ruta indicada en `DB_STORAGE`) y se mantiene aunque se reinicie el servidor.
- `npm run db:reset` vuelve la base a los datos iniciales.
- La notificación a la comisión de origen (CU 29) sigue siendo simulada.
- El proyecto esta pensado para representar el caso de uso y no para funcionar como sistema productivo real.
- La estructura respeta la separación entre pantalla, gestor, clases de dominio y persistencia.

## Resumen del flujo implementado

El proyecto simula el trabajo de un Encargado de Bolsines que recibe un bolsin enviado desde otra Comision Medica.

El usuario puede seleccionar el bolsin, revisar su documentacion, confirmar que el contenido corresponde y registrar la recepcion. Al finalizar, el sistema actualiza los estados del bolsin, los remitos y la documentacion asociada.

De esta forma, la aplicacion permite demostrar el comportamiento principal del caso de uso **Registrar recepcion de bolsin** de forma simple, visual y ejecutable.
