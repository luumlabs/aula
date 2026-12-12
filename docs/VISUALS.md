# Ilustraciones y películas de Aula

El chat rápido, el tutor y los autores de cursos comparten `compose_visual`. Cada proveedor recibe las mismas opciones por su interfaz de herramientas o por el protocolo de texto. La herramienta devuelve errores de validación que el modelo puede corregir. La vista se crea localmente con objetos de Aula.

## Una explicación por escenas

```json
{
  "kind": "film",
  "title": "De la luz a la electricidad",
  "assets": ["sun", "panel", "bulb"],
  "labels": ["Sol", "Panel solar", "Bombilla"],
  "captions": [
    "La luz del Sol transporta energía hasta el panel.",
    "Las células del panel convierten parte de esa energía en electricidad.",
    "Cuando se cierra el circuito, la corriente pasa por la bombilla y esta se enciende."
  ],
  "actions": ["rise", "flow", "glow"]
}
```

La pareja de listas `assets` y `labels` sigue el orden de las escenas. Cada una lleva un título de hasta 14 caracteres y una frase de hasta 180. Las acciones son opcionales. Aula elige una según el objeto cuando se omiten. Se pueden indicar `rise`, `fall`, `grow`, `spin`, `glow`, `flow` y `still`.

En el chat la herramienta inserta el resultado validado. Explica la idea sin volver a enviar el bloque. Para crear un curso, usa el campo `block` de la respuesta en la lección. Se conserva un dibujo con sus pasos y referencias al objeto que protagoniza cada escena. Un lector sin reproductor puede mostrar el esquema. Al imprimir se incluyen las explicaciones.

El reproductor local avanza a ocho fotogramas por segundo. El texto determina el tiempo de lectura. El fotograma se calcula a partir de la posición, incluso al retroceder. Al salir de la pantalla se pausa. La opción de movimiento reducido muestra cada escena completa. El resultado es interactivo y silencioso. El archivo del curso contiene datos, sin archivos de vídeo, audio, scripts ni enlaces a recursos externos.

## Elegir una representación

| Objetivo | Herramienta y campos |
| --- | --- |
| Ilustrar una secuencia | `kind: sequence`, título, 2–4 objetos y etiquetas. `highlight` empieza en 1. |
| Narrar un cambio | `kind: film`, 2–6 escenas con una frase por escena |
| Comparar mediciones | `kind: comparison`, 2–16 etiquetas distintas, valores finitos y unidad |
| Mostrar una tendencia | `kind: trend`, valores a intervalos iguales con sus etiquetas y unidad |
| Representar una función | `graph_function` con `functions: ["sqrt(x)"]` y `show: true` en chat |
| Validar una figura nativa | `kind: custom` y `block` según `block_reference` |

Utiliza datos proporcionados por el estudiante o las fuentes. Conserva ceros, signos y unidades. Si falta una medida, pide el dato. Los ejes y las curvas mantienen sus coordenadas durante la entrada de la tinta. La exportación PNG usa la geometría final con pigmentos planos para impresión.

## Extender el catálogo

1. Añade la geometría a [objects.ts](../src/engine/drawing/objects.ts) dentro del marco de −50 a 50. El esquema enumera automáticamente las claves de `OBJECTS`.
2. Para un gesto automático, amplía [film.ts](../src/engine/drawing/film.ts). La escena se interpreta en [FilmPlayer.tsx](../src/renderer/src/blocks/visual/FilmPlayer.tsx).
3. Ejecuta `npm run test:visuals` y `npm run build`. Para probar los controles reales, ejecuta `npx playwright test -c tests/e2e/playwright.config.ts chat.e2e.ts mark.e2e.ts`.

El catálogo incluye energía (`sun`, `panel`, `turbine`, `battery`, `bulb`), agua (`rain`, `drop`, `wave`, `cloud`), crecimiento (`seed`, `sprout`, `leaf`, `tree`), astronomía (`globe`, `moon`, `planet`), óptica (`prism`), sonido (`speaker`) y mecánica (`gear`, `pulley`, `spring`).
