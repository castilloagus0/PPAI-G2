# Checklist de correcciones

## Diagrama de clases

- [x] La clase USUARIO no está en el diagrama de clases.
- [x] Clase Rol.
- [x] Métodos de documentación.

## Diagrama de secuencia

- [X] En el diagrama de secuencia el CM no debe buscar el bolsín.
- [ ] El CM origen debe conocer al empleado. // Este no entiendo a qué hace referencia
- [x] En el diagrama de secuencia se debe hacer de la clase Gestor a la Comisión Médica, no se puede cortar.
- [x] Nombre de métodos de cambio de estado ME (`recibir()`).
- [x] Nombre del método `esTuCMOrigen` (LOOP bolsines).
- [x] Detalle remito en DS.
- [x] No se pueden utilizar palabras con siglas en el diagrama de secuencia.
- [x] Se debe implementar otro LOOP dentro de otro LOOP para poder conocer todos los detalles de remito.
- [ ] Hay inconsistencia en los métodos de la máquina de estado con los demás diagramas (diferentes nombres). **Corregido parcialmente, hay que revisar.**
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