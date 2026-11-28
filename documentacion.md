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

Como no se utiliza una base de datos real, el proyecto trabaja con datos cargados en memoria.

## Tecnologias utilizadas

El proyecto fue realizado con tecnologias simples, sin frameworks pesados:

- **Node.js** para ejecutar el servidor.
- **JavaScript vanilla** para la logica del backend y frontend.
- **HTML** para la estructura de la pantalla.
- **CSS** para el diseno visual.
- Datos hardcodeados en memoria para simular la informacion del sistema.

No se utiliza base de datos, ORM ni framework frontend.

## Estructura del proyecto

El proyecto esta organizado en tres carpetas principales, siguiendo la separacion solicitada para el caso de uso:

```text
.
├── clases
├── gestor
├── pantalla
├── server.js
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

## Datos simulados

El sistema no tiene base de datos. Para poder ejecutar el caso de uso, se cargan datos de prueba directamente en memoria.

Entre los datos incluidos se encuentran:

- Comision Medica actual: **Villa Maria**.
- Comisiones Medicas de origen:
  - Cordoba.
  - Rio Cuarto.
  - San Francisco.
  - Carlos Paz.
- Bolsines pendientes:
  - `B-9843-XC`
  - `B-8821-KL`
  - `B-7734-MN`
  - `B-6612-PQ`
- Remitos asociados:
  - `RM-2023-00124`
  - `RM-2023-00125`
- Documentacion:
  - Expediente Medico Junta Medica #445.
  - Estudios Complementarios.
  - Informe de Evaluacion Medica Laboral.

Estos datos permiten probar el flujo sin necesidad de instalar o configurar una base de datos.

El precinto `B-7000-SL` es saliente y queda fuera del listado de recepción. Para probar A5 con una sesión de la Comisión Médica Central, ejecutar `COMISION_MEDICA_CENTRAL=1 node server.js`. La aceptación o rechazo posterior por el área está disponible en el dominio de `Documentacion` como interacción separada de la pantalla de recepción de bolsines.

## Pantalla principal

La pantalla esta organizada en dos sectores principales.

### Sector izquierdo

Muestra los bolsines pendientes de recepcion.

Incluye filtros para buscar por:

- Comision Medica de origen.
- Numero de precinto.

Al seleccionar un bolsin, se actualiza automaticamente el detalle del sector derecho.

### Sector derecho

Muestra el detalle del bolsin seleccionado.

Incluye:

- Numero de precinto.
- Remitos asociados.
- Documentacion incluida en cada remito.
- Opciones para indicar el estado de la recepcion.
- Botones para cancelar o registrar la recepcion.

## Endpoints principales

Aunque la documentacion no busca ser profundamente tecnica, es util conocer las rutas principales que usa la pantalla.

### `GET /`

Muestra la pantalla principal.

### `GET /api/registrar-recepcion-bolsin`

Devuelve los datos iniciales del caso de uso:

- Comision Medica del usuario.
- Bolsines pendientes.
- Opciones de recepcion.

### `GET /api/bolsines/:numeroPrecinto/remitos`

Devuelve los remitos asociados al bolsin seleccionado.

### `POST /api/solicitar-confirmacion`

Solicita la confirmación con `numeroPrecinto`, `opcionRecepcionBolsin` y, en A3 a A5, `documentosAfectados` con los números de los documentos marcados.

### `POST /api/confirmacion`

Usa la misma selección que se mostró al solicitar confirmación y recibe `confirmado` como booleano. Devuelve el resultado del registro y, si se registró, el estado del aviso a origen.

Las pruebas del CU 28 se ejecutan con `node test/cu28.test.js`.

## Requisitos para ejecutar el proyecto

Para ejecutar el proyecto desde cero se necesita tener instalado:

- **Node.js**
- Un navegador web moderno

No es necesario instalar paquetes adicionales porque el servidor utiliza modulos nativos de Node.js.

## Como ejecutar el proyecto desde cero

### 1. Abrir una terminal

Ubicarse en la carpeta raiz del proyecto:



### 2. Verificar que Node.js este instalado

Ejecutar:

```bash
node -v
```

Si aparece una version, por ejemplo `v22.18.0`, significa que Node.js esta instalado correctamente.

### 3. Iniciar el servidor

Ejecutar:

```bash
node server.js
```

Si todo esta correcto, la terminal mostrara un mensaje similar a:

```text
Servidor iniciado en http://localhost:3000
```

### 4. Abrir la aplicacion

Ingresar desde el navegador a:

```text
http://localhost:3000
```

### 5. Probar el flujo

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

## Como detener el servidor

En la terminal donde esta corriendo el servidor, presionar:

```text
Ctrl + C
```

## Consideraciones importantes

- La informacion se guarda solo en memoria.
- Si se reinicia el servidor, los datos vuelven a su estado inicial.
- No hay persistencia en base de datos.
- El proyecto esta pensado para representar el caso de uso y no para funcionar como sistema productivo real.
- La estructura respeta la separacion entre pantalla, gestor y clases de dominio.

## Resumen del flujo implementado

El proyecto simula el trabajo de un Encargado de Bolsines que recibe un bolsin enviado desde otra Comision Medica.

El usuario puede seleccionar el bolsin, revisar su documentacion, confirmar que el contenido corresponde y registrar la recepcion. Al finalizar, el sistema actualiza los estados del bolsin, los remitos y la documentacion asociada.

De esta forma, la aplicacion permite demostrar el comportamiento principal del caso de uso **Registrar recepcion de bolsin** de forma simple, visual y ejecutable.
