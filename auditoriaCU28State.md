# Auditoría del CU 28 y aplicación de State

La recepción necesita comportamientos distintos según el estado actual de `Documentacion`. El modelo original registraba estados e historial sin delegar comportamiento. Este documento conserva la auditoría previa como línea de base. La [verificación de la entrega](#verificación-de-la-implementación-del-cu-28) registra el resultado vigente en el código y las tres vistas.

## Fuentes y alcance

- [ERS Bolsines V1.2](<../2026 DSI Bolsines ERS V1.2.pdf>): reglas de negocio, páginas 5 y 6; listado de CU, páginas 9 y 10; especificación del CU 28, páginas 10 y 11.
- [Máquina de estados de Documentación](maquinaEstadosFinal.puml) y su imagen `Maquina de Estados.png`.
- [Vista estática](diagramaClasesFinalv2.puml), su imagen original y [vista de secuencia](diagramaSecuenciaFinal.puml).
- Clases JavaScript de `clases/`, gestor, pantalla, `server.js` y `documentacion.md`.

Hasta la sección de verificación de la implementación, los hallazgos y las propuestas describen las versiones previas a la implementación de esta entrega.

## Auditoría de la especificación

### Contrato del caso de uso

El CU 28 es concreto, de prioridad alta y complejidad mediana. Su actor principal es el Encargado de Bolsines. Su objetivo comprende la recepción del bolsín y la actualización de los remitos y documentos según la situación recibida. El servidor de correo participa a través del CU 29 incluido; la ficha del CU 28 declara que no tiene actor secundario directo.

La ficha no separa precondiciones y poscondiciones. Del flujo se deduce que existe una sesión con empleado y CM, y que el bolsín elegible está enviado hacia la CM del usuario. Después de confirmar, el flujo básico exige bolsín en **Recibido en CM destino**, remitos en **Recibido y Aceptado** y documentación en **Recibida y Aceptada**. Debe registrarse el responsable del bolsín y de la documentación, y notificarse a la CM origen mediante CU 29.

### Cobertura del flujo principal

| Pasos | Exigencia de la ERS | Situación actual |
| --- | --- | --- |
| 1 y 2 | Iniciar la recepción y mostrar la CM de la sesión | Pantalla y gestor lo realizan. El código navega `Sesion -> Usuario -> Empleado -> ComisionMedica`; `Usuario` falta en el diagrama de clases original. |
| 3 | Buscar bolsines enviados para la CM del usuario | El código compara la CM **destino**, aunque el método se llama `esCMdeOrigen()`. La vista estática declara otro método, `esTuCMOrigen()`, que compara origen. No deben confundirse ni renombrarse. |
| 4 y 5 | Mostrar origen y precinto; seleccionar o filtrar | Implementado en la pantalla. Los filtros ocultan filas localmente. |
| 6 | Mostrar número de remito, asunto y tipo de cada documento | Implementado mediante remitos y detalles. La secuencia omite `DetalleRemitos` y utiliza mensajes diferentes de la vista estática. |
| 7 y 8 | Ofrecer cuatro situaciones; elegir contenido igual | Las cuatro opciones existen. La opción elegida se guarda, pero no interviene en la actualización. |
| 9 y 10 | Solicitar y recibir confirmación | Existe el diálogo. La confirmación del servidor no revalida el conjunto completo de condiciones de recepción. |
| 11 | Actualizar estados y responsables | El flujo básico actualiza historiales y responsables. Las cuatro opciones aplican el mismo resultado del flujo básico. No hay State ni validación del estado de origen. |
| 12 | Incluir CU 29 y comunicar éxito | La secuencia representa CU 29. El programa devuelve éxito sin realizar esa notificación. |

### Alternativas y cancelación

| Alternativa | Auditoría |
| --- | --- |
| A1, precinto no encontrado | El filtro puede dejar el listado vacío, pero no informa específicamente la ausencia. El servidor acepta confirmar un precinto inexistente y devuelve `registrado: true`, `bolsin: null`. |
| A2, origen no encontrado | El filtro puede dejar el listado vacío, sin informar específicamente esta situación. |
| A3, documentación faltante | Falta identificar cuáles documentos llegaron. Deben distinguirse los faltantes de los recibidos; no corresponde marcar todo el remito como no recibido ni aceptarlo todo. |
| A4, documentación que no corresponde | Falta identificar la documentación afectada y registrar su rechazo. El programa acepta toda la documentación. |
| A5, documentación para otra área | Falta validar que la recepción sea en CMC y que exista un área destinataria; el programa acepta toda la documentación. |
| A6, no confirmar | El gestor contempla `confirmado = false`. El botón de la pantalla solamente cierra el diálogo; no llama a ese camino del servidor. En ambos casos no se registra una recepción desde esa acción. |
| Observación 1, cancelar en cualquier momento | El botón recarga la pantalla. No constituye una reversión de una operación ya confirmada; la cancelación previa no debe crear cambios de estado. |

La ERS enumera A1 a A6 sin desarrollar sus pasos, puntos de retorno ni resultados completos. Tampoco especifica qué mostrar cuando no existe ningún bolsín enviado, ni la recuperación ante fallas de notificación o de una actualización parcial. Estos vacíos no se resuelven inventando transiciones en el patrón.

### Reglas de recepción y límites de lo especificado

| Situación | Bolsín | Documentación | Remito |
| --- | --- | --- | --- |
| Contenido igual | Recibido en CM destino | Recibida y Aceptada | Recibido y Aceptado |
| Falta documentación | Recibido en CM destino | No Recibida solamente para lo que falta | La regla menciona recibido y aceptado parcial al resolver la documentación en origen. No precisa el estado inmediato del remito durante la incidencia. |
| No corresponde al destino | Recibido en CM destino | Recibida y Rechazada para la documentación afectada | La ERS no establece expresamente su estado resultante. |
| Redirección interna en CMC | Recibido en CM destino | Para Redirigir para la documentación afectada | La ERS no establece expresamente su estado resultante. |

La revisión de faltantes o rechazos en origen es posterior a la recepción. El listado atribuye esa responsabilidad al CU 31. No debe hacerse volver automáticamente la documentación a Registrada durante el CU 28.

La regla de redirección describe una segunda recepción interna por el área, con aceptación o rechazo. La máquina la etiqueta CU 28; el flujo detallado no desarrolla esa interacción. El diseño conserva ambos eventos sin equiparar recibir en CMC con aceptar por el área.

La ERS exige trazabilidad: estado y empleado responsable del bolsín y de la documentación. Los historiales existentes son parte necesaria de la solución. Para los remitos el modelo también registra responsable, aunque el paso 11 no lo exige expresamente.

## Auditoría de la máquina de estados

La única máquina entregada corresponde a **Documentación**. Sus nombres no son estados intercambiables con los de bolsines o remitos.

| Estado de la máquina | Clase concreta nueva | Participación |
| --- | --- | --- |
| Registrada | `Registrada` | Inicio y retorno desde revisión; contexto del ciclo completo |
| En Remito | `EnRemito` | Preparación anterior a la recepción |
| En Bolsín Saliente | `EnBolsinSaliente` | Preparación y envío |
| En Bolsín Enviado | `EnBolsinEnviado` | Origen de las cuatro salidas de recepción |
| Recibida y Aceptada | `RecibidaYAceptada` | Resultado final de recepción |
| Recibida y Rechazada | `RecibidaYRechazada` | Resultado con revisión posterior |
| Para Redirigir | `ParaRedirigir` | Recepción en CMC y posterior decisión del área |
| No Recibida | `NoRecibida` | Faltante con resolución posterior |
| De Baja | `DeBaja` | Final del ciclo |

### Transiciones relevadas

Los nombres de eventos siguientes corresponden a `Documentacion` en la vista estática. La máquina escribe `agregarABolsín()` y `modificarDocEnBolsín()` con tilde; se conservan los nombres existentes de la vista estática, `agregarABolsin()` y `modificarDocEnBolsin()`.

| Origen | Evento existente | Destino | CU y condición de la máquina |
| --- | --- | --- | --- |
| Inicio | `new()` | Registrada | CU 7; creación inicial, no transición delegada desde un estado anterior |
| Registrada | `remitar()` | En Remito | CU 15 |
| En Remito | `cancelar()` | Registrada | CU 17 |
| En Remito | `agregarABolsin()` | En Bolsín Saliente | CU 19 y 20; remitos incluidos en bolsín |
| En Bolsín Saliente | `eliminarDeBolsin()` | En Remito | CU 20 y 21; documentación sale del bolsín |
| En Bolsín Saliente | `modificarDocEnBolsin()` | En Bolsín Saliente | CU 20; documentación permanece en bolsín |
| En Bolsín Saliente | `enviar()` | En Bolsín Enviado | CU 27 |
| En Bolsín Enviado | `recibir()` | Recibida y Aceptada | CU 28; documentación igual a la registrada |
| En Bolsín Enviado | `recibir()` | Recibida y Rechazada | CU 28; documentación distinta o CM incorrecta |
| En Bolsín Enviado | `recibir()` | No Recibida | CU 28; documentación incompleta |
| En Bolsín Enviado | `recibir()` | Para Redirigir | CU 28; CM igual a CMC |
| Para Redirigir | `aceptar()` | Recibida y Aceptada | CU 28; documentación correcta |
| Para Redirigir | `rechazar()` | Recibida y Rechazada | CU 28; documentación incorrecta |
| No Recibida | `corregir()` | Registrada | La máquina indica CU 21; contradice el objetivo de ese CU |
| No Recibida | `darDebaja()` | De Baja | CU 9 en la máquina |
| Recibida y Rechazada | `corregir()` | Registrada | CU 31 |
| Registrada | `darDebaja()` | De Baja | CU 9 |

`Recibida y Aceptada` y `De Baja` tienen salida al pseudoevento final. No se crean clases para los pseudoelementos inicial/final ni se inventa un método para terminar.

### Inconsistencias de las guardas y de los CU

1. Las guardas de `recibir()` no son excluyentes: un faltante también puede interpretarse como documentación distinta, y en CMC puede recibirse documentación correcta o incorrecta. El orden de un `if` no debe decidir silenciosamente el negocio.
2. `documentacion=incompleta` debe aplicarse a lo no recibido. Una selección general para todo el bolsín no identifica el subconjunto afectado.
3. `CM = CMC` no expresa por sí sola que el documento deba enviarse a otra área. Esa condición surge de la regla de negocio y debe viajar como dato de la operación.
4. La guarda de `rechazar()` después de redirigir sólo habla de documentación distinta. La regla también contempla documentación que no corresponde al área; debe contemplarse esa validación al definir los datos de entrada.
5. `No Recibida -> Registrada` aparece asociado a CU 21, que elimina bolsines. El listado atribuye la revisión de documentación no recibida al CU 31. Se conserva `corregir()` y se deja registrada la discrepancia sin modificar la máquina.
6. La baja de un faltante se etiqueta CU 9, cuyo objetivo exige documentación fuera de remito/bolsín. La ERS también contempla la baja tras revisar un faltante. Falta precisar cómo se resuelve la asociación histórica o vigente; no se añade una eliminación de vínculos al diseño.

Para el CU 28 se propone recibir una situación explícita **por documento**, coherente con la opción elegida y con la CM/área. `EnBolsinEnviado.recibir()` decide entre sus cuatro destinos dentro de ese estado. Si no hay una situación inequívoca o faltan datos, se rechaza la operación sin tocar el historial. Esta es una decisión de diseño para evitar resolver las ambigüedades por prioridad implícita; no agrega estados a la ERS.

## Auditoría del modelo actual

### Estado e historial

`Estado` contiene `ambito`, `descripcion`, `nombre` y consultas sobre esos datos. No contiene el comportamiento de las transiciones. `Documentacion` conserva su historial en `CambioEstadoDocumentacion`, pero el código acepta cualquier `estadoNuevo`, sin validar de dónde viene ni qué evento lo habilita.

El gestor conoce directamente los estados anteriores y nuevos de las tres entidades. En el programa, los anteriores se asignan desde valores precargados, no se consultan en cada entidad. Esta centralización impide que el estado actual controle las operaciones permitidas.

La regla de empleados responsables exige asignación a CM y permisos. El ejemplo trabaja con una sesión fija en memoria y no valida el rol del solicitante en los endpoints. La selección inicial por destino tampoco se repite al confirmar: buscar un precinto en la colección general no demuestra que siga siendo elegible para esa sesión. Estas comprobaciones pertenecen a la coordinación del CU, no a los estados concretos de documentación.

El historial de documentos ya permite cerrar el cambio vigente y crear otro con fecha y responsable. Debe conservarse. En cambio, la asociación de `Remito` a `CambioEstadoRemito` tiene multiplicidad `1` en la vista estática, aunque el código usa una colección y crea sucesivos cambios. Es una inconsistencia previa, ajena a esta aplicación de State.

La asociación bidireccional entre `ComisionMedica` y `Bolsin` tampoco distingue los roles origen y destino, aunque ambos atributos existen. El mínimo `1..*` de remitos de un bolsín contrasta con tres bolsines de ejemplo sin remitos. Se registran ambos hallazgos sin corregir relaciones ajenas al patrón.

### Diferencias de nombres entre artefactos

| Elemento | Diferencia previa |
| --- | --- |
| Pantalla y gestor | La secuencia usa `PantallaRegistroBolsines` y `GestorRegistroBolsines`; la vista estática y el código usan `PantallaRegistrarRecepcionBolsin` y `GestorRegistrarRecepcionBolsin`. |
| Empleado | La vista estática declara `esTuCMI()`, `getCMI()` y `sosGCMI()`; el código tiene `esTuCM()`, `getCM()` y `sosCM()`. |
| Bolsin | La secuencia y el código usan `esCMdeOrigen()`, ausente en la vista estática; su implementación compara destino. `getNro()` en la secuencia de remitos corresponde a `getNumero()` en el modelo/código. |
| Historial actual | La secuencia alterna `getCambioEstAct()` y `getCambioEstActual()`; la vista estática declara `getCambioEstadoActual()`. En las entidades JavaScript el acceso equivalente es privado. |
| Remisión | `Documentacion` declara `remitar()` en la vista estática/máquina y `remitir()` en el código. `Remito.remitir()` ya existe con ese nombre y no debe renombrarse. |
| Otras operaciones | La secuencia invoca `actualizarEstado()`, `actualizarEstadoRem()`, `crearCambioEstadoBolsin()`, `esEnviado()` y `esRecibido()`, entre otros mensajes que faltan en la vista estática. `solicitarConfirmacionOpc()` parte de `Sesion` en la secuencia, aunque es coordinación de pantalla/gestor. |
| Datos del detalle | `DetalleRemitos` declara `areaCMCDestino`; el código utiliza `areaCMDestino`. La vista estática declara `getTipoDocumentacion()` en el detalle, ausente en su código. |
| Método de historial | La vista estática conserva `sosInvadido()`; el código usa `sosInvalido()`. |
| Estados cargados | El código inicializa la documentación como `Enviada` y los remitos como `Enviado`; la regla de retiro y la máquina de documentación usan `En bolsín enviado`. |
| Documentación del programa | `documentacion.md` enumera `Remitos.js` y `CambioEstadoRemitos.js`, pero los archivos y las clases reales son singulares. El alias local `Remitos` del gestor importa la clase `Remito`; no es otra clase. |

Todos los identificadores originales de la vista estática se mantienen, incluidos `numeroDerecinto`, `areaCMCDestino`, `sosInvadido()` y `remitar()`. Esta entrega no intenta unificar nombres entre artefactos.

### Verificación del comportamiento existente

Se ejecutó el gestor directamente en procesos de prueba con datos en memoria, sin iniciar el servidor ni modificar archivos JavaScript:

- Con `B-9843-XC`, las cuatro opciones devolvieron remitos en `Recibido y Aceptado` y todos los documentos en `Recibida y Aceptada`.
- Confirmar `INEXISTENTE` devolvió `registrado: true`, sin bolsín y sin fecha de recepción.
- Confirmar otra vez el mismo bolsín volvió a devolver éxito. No se exige que siga enviado.

Además, `DetalleRemitos.aceptarDocumentacion()` llama directamente a `Documentacion.aceptar()`. En la máquina, ese evento sólo tiene transición desde `Para Redirigir`: la recepción inicial desde `En Bolsín Enviado` corresponde a `recibir()`. En una implementación posterior el flujo de recepción deberá llegar a este último evento, conservando los nombres de ambos métodos.

## Solución State en la vista estática

### Participantes y relaciones

| Participante | Responsabilidad |
| --- | --- |
| `Documentacion`, Context | Mantiene su API y obtiene el estado vigente desde el historial. Delega cada evento al objeto State correspondiente. |
| `EstadoDocumentacion`, State abstracto nuevo | Especializa `Estado` y define el protocolo de eventos de documentación. Su comportamiento predeterminado rechaza eventos no habilitados. |
| Nueve subclases concretas | Sobrescriben sólo los eventos con salida en la máquina. Seleccionan su siguiente estado y solicitan al contexto registrar la transición. |
| `CambioEstadoDocumentacion` | Conserva estado, fechas y responsable de cada situación histórica. Se explicita `getEstado()`, método ya existente en el código, para navegar al State. |
| `GestorRegistrarRecepcionBolsin` | Coordina selección, confirmación, fecha, responsable y notificación. No selecciona la clase concreta del siguiente estado de documentación. |

Se conserva `Estado` como clase concreta común: los estados de bolsines y remitos continúan asociados a ella. Convertirla globalmente en abstracta obligaría a rediseñar dos ciclos de vida sin máquinas de esas entidades en los artefactos recibidos. La nueva jerarquía especializada permite aplicar State sólo al ciclo relevado y heredar los atributos originales.

La asociación `/estadoActual` entre `Documentacion` y `EstadoDocumentacion` es **derivada**:

```text
documentacion.getCambioEstadoActual().getEstado()
```

No representa un segundo atributo almacenado ni sustituye el historial. La relación original `CambioEstadoDocumentacion -> Estado` se conserva, con la restricción de que sus objetos sean `EstadoDocumentacion`. Un cambio de bolsín o de remito sigue pudiendo apuntar a un `Estado` genérico.

### Delegación y cambio de estado

El recorrido conceptual de recepción es `Documentacion.recibir() -> estadoActual.recibir(contexto, datos de recepción, fecha, responsable)`. Se mantienen los nombres y la notación sin parámetros del modelo original; los argumentos se describen aquí para explicitar las responsabilidades.

`EnBolsinEnviado.recibir()` valida la situación de ese documento y decide uno de los cuatro destinos relevados. `ParaRedirigir.aceptar()` y `ParaRedirigir.rechazar()` resuelven la recepción por el área. Los estados finales heredan el rechazo de eventos sin salida; conservan las consultas de `Estado`.

Una vez validada la transición, el State solicita `Documentacion.setEstado()`. Este método conserva su nombre y utiliza `crearCambioEstadoDocumentacion()` para cerrar el cambio vigente con `setFechaHoraFin()` y crear el nuevo con la misma fecha de transición y el empleado responsable. El estado se obtiene nuevamente del historial después de ese registro. No se modifica el `nombre` de un objeto State histórico para simular un cambio.

`actualizarEstadoDoc()` se conserva como entrada de coordinación: durante el CU 28 debe encaminarse a `recibir()`, sin recibir un destino impuesto por el gestor. `setEstado()` y `crearCambioEstadoDocumentacion()` son mecanismos de registro posteriores a la validación del State; no deben funcionar como alternativas públicas para eludirla. Se mantienen sus visibilidades originales por la restricción de esta entrega.

En una implementación, debe impedirse que las llamadas externas a esos métodos escriban destinos arbitrarios. Asimismo, los setters heredados de `Estado` no deben alterar el ámbito ni la identidad de instancias concretas ya referenciadas por el historial. La vista estática los conserva por compatibilidad, pero documenta estas restricciones.

Los atributos `estadoAnteriorDocumentacion` y `estadoNuevoDocumentacion` del gestor se conservan. En el diseño pasan a representar información consultada del resultado, y no la decisión de la transición. No se añaden dependencias del gestor hacia clases concretas de documentación.

### Invariantes del diseño

1. Cada documento tiene exactamente un cambio vigente, identificado por ausencia de `fechaHoraFin`, y al menos un cambio desde su registro inicial en Registrada.
2. Su State vigente coincide con el `Estado` del cambio vigente y pertenece a `EstadoDocumentacion`.
3. Sólo se acepta un evento cuando existe una salida para el estado actual y se cumple su guarda. Un evento inválido no cierra ni crea cambios.
4. Cada transición conserva empleado y fecha; la fecha de fin del anterior coincide con la de inicio del nuevo. La autortransición de `EnBolsinSaliente` también registra un cambio.
5. La recepción en CMC no equivale a la aceptación interna por el área. Son eventos distintos.
6. El registro inicial es responsabilidad de la creación del contexto; no requiere un State anterior ni clases para pseudoelementos UML.

### Límite de esta entrega

Los nueve estados se representan para mantener el ciclo completo de la máquina, y el diagrama destaca el comportamiento del CU 28. Las operaciones de otros CU se conservan como contrato del modelo; su implementación no forma parte de esta etapa.

Para pasar al código y a la vista dinámica quedan: trasladar la decisión de documentación al State; definir la entrada por documento para A3 a A5; revalidar enviado, CM y confirmación; actualizar bolsín/remitos conforme a los resultados y a los vacíos señalados; asegurar una actualización consistente del conjunto; integrar CU 29. Esos trabajos no quedan resueltos por agregar herencia al diagrama.

## Validación de la entrega

Se verificó la sintaxis con PlantUML y se generaron [SVG](<CU 28  DC.svg>) y [PNG](<CU 28  DC.png>) de la vista estática. La comparación con la versión original confirmó las 14 clases, las 141 declaraciones de atributos y métodos y las 15 relaciones originales, sin eliminar ni renombrar ninguna. La única operación agregada a una clase existente es `CambioEstadoDocumentacion.getEstado()`, ya presente en JavaScript.

También se contrastaron automáticamente los eventos de los nueve estados concretos contra la máquina, normalizando únicamente las tildes de los dos nombres señalados. La inspección gráfica verificó la representación del Context, la generalización de State, los nueve estados, la asociación derivada y las restricciones del historial. No se modificaron los archivos JavaScript, la máquina ni la secuencia.

## Verificación de la implementación del CU 28

Las vistas describen el mismo caso de uso desde distintos puntos de vista. La de clases identifica quién tiene la responsabilidad. La secuencia muestra en qué momento se usa. La máquina limita los cambios permitidos de `Documentacion`. La pantalla y el dominio ejecutan esas interacciones.

| Regla u observación | Consistencia entre las vistas y la implementación |
| --- | --- |
| Usuario, empleado y comisión | `Usuario` existe en la vista de clases y en la secuencia. `Sesion.getUsuarioLog()` devuelve el usuario, `Usuario.getEmpleado()` obtiene el empleado, y `Empleado.getCM()` identifica la comisión. Cada `ComisionMedica` registra a sus empleados. Se distinguen origen, destino y empleado receptor. La notificación se dirige al correo de la comisión de origen. |
| Bolsines enviados para la comisión destino | El gestor llama a `ComisionMedica.buscarBolsinesEstadoEnviado()`. La comisión filtra la colección compartida por destino. `Bolsin` encuentra su cambio vigente y recibe un booleano a través de `CambioEstadoBolsin.sosEnviado()` y `Estado.esEnviado()`. El precinto saliente de prueba queda fuera. |
| A1 y A2 | La lista muestra origen y precinto. Los filtros operan sobre los resultados elegibles, limpian una selección oculta y deshabilitan la recepción cuando no hay selección válida. |
| Remito y documentación | Después de elegir un bolsín, la secuencia hace explícitos el bucle de remitos y el bucle de `DetalleRemitos`. El detalle obtiene la entidad `Documentacion`. El documento obtiene el tipo de `TipoDocumentacion`. La pantalla ofrece las opciones de recepción una vez cargado ese detalle. |
| Confirmación, A6 y cancelación | El gestor confirma la misma combinación de precinto, opción y documentos que se mostró al usuario. Solicitar confirmación y cancelar no cambian historiales. La confirmación consume la selección pendiente y revalida que el bolsín siga elegible. |
| Selección de estado y trazabilidad del bolsín | El gestor recorre el catálogo mediante `esAmbitoBolsin()` y `esRecibido()`. `Bolsin` cierra el `CambioEstadoBolsin` vigente y crea otro con la fecha de transición y el responsable. `Remito` mantiene también una colección de cambios. Un responsable es obligatorio para una recepción registrada. Los datos históricos de ejemplo pueden carecer de responsable. |
| State en la recepción | La vista de clases define nueve estados concretos. En la secuencia se invoca `recibir()` sobre el que corresponde al cambio vigente. El State devuelve el destino. `Documentacion` prepara el cambio y sólo registra uno autorizado a través de un evento. Las guardas de la máquina usan una sola situación por documento. |
| A3, A4 y A5 | A3 registra «No Recibida» y aceptación parcial en el remito afectado. A4 registra «Recibida y Rechazada» en los documentos marcados. A5 exige Comisión Médica Central y área interna, y registra «Para Redirigir». Los remitos afectados en A4 y A5 conservan su estado, según la regla acordada para la entrega. |
| CU 29 | La secuencia incluye el aviso después de registrar los cambios. `NotificadorRecepcionBolsin` simula ese aviso en memoria. Si falla, se mantiene el registro y se comunica el resultado de la notificación. |

La vista estática original conserva sus identificadores. Los rótulos visibles de la secuencia usan nombres completos. `areaCMCDestino` y `areaCMDestino` identifican el mismo dato en el modelo y en JavaScript, respectivamente. `remitar()` implementa la operación de la máquina y `remitir()` conserva la entrada anterior. `getCMI()` y `esTuCMI()` preservan sus denominaciones de análisis. `sosGCMI()` es una declaración preexistente de la vista estática, ajena a los mensajes del CU 28.

La revisión de documentación faltante queda referenciada al CU 31 en la máquina. La comprobación de un documento redirigido se modela como recepción interna posterior y se puede ejecutar en el dominio mediante `aceptar()` o `rechazar()`. Esta entrega implementa el CU 28 con sesión e historial en memoria. El CU 29 tiene un adaptador simulado y los otros CU que figuran en el ciclo de documentación conservan sus transiciones de dominio.

La verificación incluyó las ocho pruebas de `node test/cu28.test.js`, validación de PlantUML y pruebas en Brave de 1440, 768 y 390 píxeles con Villa María y Comisión Médica Central. Se cotejaron 68 pares de receptor y operación de la secuencia con el diagrama de clases y el código. Se verificaron los nueve estados de documentación y los 13 pares de estado y evento, además de la conservación de los identificadores presentes en las 14 clases UML y las 15 clases JavaScript originales. Las pruebas comprobaron que un documento en un estado no permitido detiene el registro antes de cambiar cualquier historial.
