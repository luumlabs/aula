# Ilustraciones y películas de Aula

El chat rápido, el tutor y los autores de cursos comparten `compose_visual`. Cada proveedor recibe las mismas opciones por su interfaz de herramientas o por el protocolo de texto. La herramienta devuelve errores de validación que el modelo puede corregir. La vista se crea localmente con objetos de Aula.

## Intuición

Elige un caso y pide al estudiante una predicción antes de explicar el resultado. Para un modelo conocido basta con enviar un objeto a `compose_visual`.

```json
{"kind":"prediction","title":"Llenar una copa","world":"cone"}
```

| Mundo | Entrada | Resultado del modelo ideal |
| --- | --- | --- |
| `solar` | Inclinación del panel de 0 a 90° con el Sol en el cenit | Fracción de luz directa respecto al panel horizontal, en % |
| `cone` | Volumen en % en un cono con la punta hacia abajo | Altura en % |
| `garden` | Lado del cuadrado de 0 a 10 m | Área en m² |
| `lamp` | Distancia de 1 a 5 m a una fuente puntual | Iluminancia relativa a un metro, a incidencia normal, en % |

Si la relación es otra, omite `world`. Usa una función continua que cambie dentro de un intervalo cerrado. La trigonometría se interpreta en radianes.

```json
{"kind":"prediction","title":"Forma de la raíz","formula":"sqrt(x)","xMin":0,"xMax":9}
```

El motor evalúa 641 muestras para descartar dominios incompatibles, grandes saltos y oscilaciones difíciles de dibujar. Es un filtro numérico. Una función continua puede quedar fuera y una discontinuidad estrecha puede pasar inadvertida. Para una función con polos, varias curvas o una gráfica paramétrica, usa una gráfica normal.

Aula fija los extremos y compara el trazo en 81 posiciones. La banda marca la distancia vertical entre ambas curvas. El botón de mayor diferencia vuelve a la muestra donde más se alejaron. Si todas las muestras son estrictamente crecientes o decrecientes, se ofrece un objetivo en sentido inverso. Las aproximaciones son orientativas y no cambian la nota ni el repaso. La herramienta independiente prepara, a petición del estudiante, un borrador con la fórmula y una sola comparación. El estudiante puede editarlo antes de enviarlo.

En un curso conserva el bloque devuelto con `type: "plot"` y `prediction: true`. El modo impreso y los lectores antiguos muestran la gráfica. Las gráficas de una sola función con límites compatibles ofrecen además práctica de memoria. Los enunciados de ejercicios quedan fuera de esta opción.

La [habilidad de autoría](../.agents/skills/aula-experiments/SKILL.md) incluye [recetas probadas](../.agents/skills/aula-experiments/references/requests.json). Ejecuta `npm run test:visuals` para volver a comprobarlas.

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

En cualquier vídeo con títulos distintos, **Reconstruir de memoria** oculta los subtítulos, mezcla las escenas y permite volver a la primera diferencia. La comparación se refiere al orden de esa explicación. Una secuencia distinta podría ser válida en otro contexto.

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
