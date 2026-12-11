# Checklist de correcciones

## Diagrama de clases

- [x] La clase USUARIO no está en el diagrama de clases.
- [x] Clase Rol.
- [x] Métodos de documentación.
- [x] Se recupera el estilo original del diagrama: lectura vertical, colores y conectores predeterminados, sin paquetes visibles. Las jerarquías State se disponen a un lado de cada contexto; se mantienen clases, operaciones y multiplicidades, sin notas ni dependencias `<<create>>`.

## Diagrama de secuencia

- [X] En el diagrama de secuencia el CM no debe buscar el bolsín.
- [ ] El CM origen debe conocer al empleado. // Este no entiendo a qué hace referencia
- [x] En el diagrama de secuencia se debe hacer de la clase Gestor a la Comisión Médica, no se puede cortar.
- [x] Nombre de métodos de cambio de estado ME (`recibir()`).
- [x] Nombre del método `esTuCMOrigen` (LOOP bolsines).
- [x] Detalle remito en DS.
- [x] No se pueden utilizar palabras con siglas en el diagrama de secuencia.
- [x] Se debe implementar otro LOOP dentro de otro LOOP para poder conocer todos los detalles de remito.
- [x] Nombres de eventos de la máquina de Documentación alineados con clases y secuencia. `ParaRedirigir` conserva `recibir()` y `rechazar()` tal como los define la máquina.
- [x] En un LOOP se deben recorrer los detalles de la documentación, no la entidad Documento (se recorre DetalleRemito).
- [X] El bolsín debe recorrer su estado actual para conocer la fecha de fin de dicho estado.

## Interfaz gráfica / Código

- [ ] Hay que buscar los precintos que sean solamente para Villa María, no solo los que están en otra ciudad de origen.
- [ ] En la clase Estado, el estado Enviado debería retornar un booleano para saber si es enviado, no la palabra "enviado".
- [ ] En buscar bolsines:
  - [ ] Instanciar los métodos en el código de la parte Gestor que aparece en el LOOP.
- [ ] Get documentación no tendría que ir a Remito, sino directamente a Documentación y a TipoDocumentación.
- [ ] Buscar si es ámbito bolsín y recibido en un LOOP.

## Correcciones generales

- [ ] Coherencia entre las vistas de análisis.
- [ ] Patrones GRASP.

## Patrón State en las vistas de análisis

- [x] Tres contextos: `Bolsin`, `Remito` y `Documentacion`, con sus respectivos `EstadoBolsin`, `EstadoRemito` y `EstadoDocumentacion`.
- [x] Bolsín: `EnviadoBolsin` y `RecibidoEnCMDestino`; Remito: `EnBolsinEnviadoRemito` y `RecibidoYAceptadoRemito`. Se representan origen y destino de la recepción del flujo básico. El paso 11 especifica los destinos; el origen del remito corresponde al utilizado actualmente en el proyecto.
- [x] Documentación: nueve estados concretos tomados de `MaquinaDeEstados.puml`. Cada uno sobrescribe solamente los eventos con salida en esa máquina; comprueba sus guardas y devuelve el destino. La autortransición de `EnBolsinSaliente` también se registra.
- [x] Los eventos no habilitados se rechazan por defecto. Los estados recibidos de Bolsín y Remito no permiten una nueva recepción.
- [x] El estado vigente se deriva de `getCambioEstadoActual().getEstado()`. El historial permanece en `CambioEstadoBolsin`, `CambioEstadoRemito` y `CambioEstadoDocumentacion`.
- [x] El gestor coordina fecha, empleado y confirmación. El State decide el destino; cada contexto cierra el cambio anterior y registra el nuevo. El ámbito y el nombre de una instancia histórica no se modifican para efectuar una transición.
- [x] Bolsín coordina sus remitos; Remito, sus detalles; cada detalle delega la recepción a Documentación. El registro del conjunto se modela como una operación atómica, sin prescribir tecnología de persistencia.
- [x] Se mantienen las multiplicidades originales por decisión acordada, incluida `Remito --> "1" CambioEstadoRemito`.
- [x] La secuencia contiene el flujo principal y un segundo diagrama con el detalle del paso 11. Muestra el empleado responsable para bolsín y documentación; se conserva también en remito como permite la asociación existente, aunque el paso 11 no lo exige expresamente.
- [x] Se conserva únicamente la máquina de Documentación. Bolsín y Remito representan los estados involucrados en el paso 11 dentro del diagrama de clases.

El alcance de estos cambios son los diagramas de esta carpeta. La implementación JavaScript y los puntos pendientes de interfaz/código de este checklist no se modifican en esta etapa. La secuencia desarrolla el flujo básico; las otras salidas de recepción de Documentación siguen definidas por su máquina, sin agregar resultados de Bolsín o Remito para alternativas no acordadas.
