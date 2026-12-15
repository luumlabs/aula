# Interactive labs

Open the flask in chat to run an experiment without a model. To put one in a lesson, ask the tutor
to make a simulation and name the relationship to explore. On desktop, choose **Save HTML page**.
The file includes the experiment, explanations, illustrations and quiz. Saving starts a fresh
experiment when the file opens. Pinned readings last until reset or close.

## Build an offline website

For a ready-made example, open **Lab → Try a solar garden**. Find two ways to make a 24 m²
plot, turn a solar panel towards the sun and see how water and light affect an apple tree.
Each page has a question with an explanation. Choose **Edit project** to change the title,
reorder the activities or add another experiment.

Ask the tutor to “Make a three-page interactive website about the water cycle, with a question
on each page”. To assemble one by hand, open **Lab**, choose an experiment and select **Add to
project**. Pick another experiment and add it too. Name the project, reorder its pages with
the arrows and select **Preview project**. The lab draft lasts until you close the dialog.
In chat, the project stays in the conversation.

On desktop, save all 2–6 pages in one HTML file or choose **Save project ZIP**. Unzip the
entire folder and open `index.html` in your browser. The other pages (`page-2.html`, etc.)
share `style.css` and `activity.js`. No server or internet connection is required.

Practice marks follow the page links. In the ZIP, each page starts a fresh experiment and only
the completed practice marks travel in the link fragment. In the preview and single HTML, the
current measurements and answers also survive page changes. Opening a fresh copy starts over.

### Author a project in chat or in a lesson

Send one `compose_visual` request. Each page takes either an experiment or a title, distinct short
labels and one caption per label. Artwork is optional. Omit `check` for the matching exercise, or
give a question with 2–4 options, the position of the right answer counting from 1 and a short
explanation. The player and links come from Aula. The model supplies only data.

```json
{
  "kind": "site",
  "title": "How light becomes electricity",
  "pages": [
    {
      "title": "Energy conversion",
      "labels": ["Sun", "Panel", "Lamp"],
      "assets": ["sun", "panel", "bulb"],
      "captions": ["Emits sunlight.", "Turns light into electrical energy.", "Turns electrical energy into light and heat."]
    },
    {
      "title": "Test the panel",
      "experiment": "solar",
      "check": {
        "question": "What happens if you block all direct light in this model?",
        "options": ["The lamp gets brighter.", "The lamp goes out."],
        "answer": 2,
        "explanation": "The model has neither stored energy nor diffuse light."
      }
    }
  ]
}
```

For a small model, a standalone request for an interactive page or website can use a shorter
form with chapter headings and pairs of concepts and clues. Aula chooses illustrations, checks the
number of pages and rejects a chapter that repeats all its concepts or clues. If the model names two
different chapters identically, Aula uses the second chapter’s own terms in the index. A small built-in
vocabulary suggests terms for some topics in English, Spanish and Chinese. Other topics work without it. Requests involving course materials, attachments or other actions keep the ordinary
assistant tools. Check the generated explanations before teaching with them.

## Simulations in chat

Ask for one simulation in your own words. Say what to move and what to watch. You can give two
independent ranges or a sequence of names. Try these in a fresh chat.

- “Simulate the duration of one beat in seconds as tempo goes from 60 to 180 beats per minute.”
- “Simula la distancia de un tren. Mueve el tiempo de 0 a 4 horas y la velocidad de 60 a 100 km/h.”
- “Crea una simulación del verbo *to play* con el sujeto *I*. Cambia entre ayer, hoy y mañana.”
- “Simulate qualitatively how water and light together affect plant growth. Give me two independent controls. Both factors are necessary.”

For a standalone request the built-in engine, Ollama, LM Studio and models with a small context
or no tool support can take a shorter path. Aula asks for a small data object without sending the
full tool list. The built-in engine can constrain the fields during generation. The usual lab compiler
checks the controls, expressions and sampled values before showing a single page. An invalid draft
gets one private repair attempt. You can answer a clarification in chat.

Explicit ranges and named stages take priority. Aula can derive some relationships directly from
a stated rate and compatible time units, an explicit expression or basic geometry. Other relationships
and the descriptions of stages still depend on the model. Check the assumptions before teaching
from a scene. Qualitative levels illustrate a relationship without implying measured quantities.
Requests involving attachments, course materials, other actions or an active goal keep the regular
assistant and its permissions.

### Repeat the local checks

Use a separate test directory with Aula's local engine and installed model files. Set
`AULA_LAB_ROOT` to the folder containing `installed.json` and `AULA_LAB_MODELS` to the installed IDs.
The test starts and stops a local server. It creates a temporary library and sends the prompts
through the chat service with web access off. It does not download models.

```sh
AULA_LAB_ROOT=/path/to/test/Models \
AULA_LAB_MODELS=qwen3.5-2b,lfm2.5-2.6b,granite-4.2-3b \
npm run test:labs:local
```

The [suite](../tests/local/simulations.test.ts) checks chapter counts and titles for websites, one or two
model calls, every point on the numeric grids, key phrases in ordered stages, and the labels and
behavior of a qualitative pair. These checks cover the listed examples. They cannot establish
the factual accuracy of every model-generated explanation.

## Examples for course authors

Each example is a single input to `compose_visual`. Insert the returned `block` unchanged in a lesson.
Chat displays the result directly. The model never supplies code.

```json
{"kind":"lab","experiment":"solar","language":"en"}
```

| Experiment | What to change | What to observe |
| --- | --- | --- |
| solar | Drag the sun, point the panel with the red dot, vary blocked light | Ideal relative brightness from direct illumination, with no storage or diffuse light |
| balance | Slide the right load, change its mass | Torque about the pivot when horizontal. Tilt indicates direction only |
| dilution | Drag the liquid surface, adjust the dissolved mass | Grams per litre of final solution |
| wave | Move the first crest sideways or vertically | Wavelength at a constant 340 m/s. Amplitude changes the height of the wave |
| area | Drag a corner of the garden | Try two rectangles that each contain 24 squares |
| growth | Change a rate and move through time | Total after each period starting from 100 units |

## Other subjects

For steady motion, ask what distance two cyclists cover at different speeds in ten seconds.
Pin the first reading before you change k. The previous curve stays visible as a dashed line.

```json
{"kind":"lab","experiment":"curve","title":"Distance at constant speed","labels":["Time","Distance"],"formula":"k*x","xMin":0,"xMax":10,"xUnit":"s","yUnit":"m","kMin":0,"kMax":5,"kUnit":"m/s"}
```

Use a smooth function over the full interval. Omit both k bounds for a single variable. Angles
are in radians. Aula evaluates 81 positions in x and, if supplied, 21 settings of k. The offline
file contains sampled values. The highest sampled value may differ from the analytical maximum.
Avoid discontinuities, singularities, rapidly oscillating curves and unsupported causal claims.

For literature, language or history use a **hypothetical** question, 2–6 distinct short options
(up to 14 characters each), and one plausible outcome per option. The student can compare two
side by side. Explain assumptions, and distinguish speculation from documented events.

```json
{"kind":"lab","experiment":"choices","title":"How might a narrator change the scene?","labels":["First person","Third person"],"assets":["person","book"],"captions":["We can hear the traveller’s private thoughts.","An external narrator can follow the traveller and the station manager."]}
```

## En español

Pulsa el matraz del chat para abrir **Laboratorio**. Prueba «Crea una simulación de un panel solar».
Mueve el sol por el arco, guarda una medida y gira el panel con el punto rojo. Abre **Cómo funciona**
para ver los supuestos. Puedes usar el teclado con los controles deslizantes.

En **Función personalizada**, escribe `k*x`. Usa de 0 a 10 para x y de 0 a 5 para k. Si x representa
segundos y k metros por segundo, el resultado es la distancia en metros. Guarda una medida y
cambia k para comparar dos recorridos. En **Narrativa** puedes contrastar dos voces del mismo relato.
En el ordenador, **Guardar página HTML** crea un archivo que se abre en el navegador sin conexión.

## Scenes for any subject

Ask for a scene by describing what you want to move, which objects should react and why.
For example, “Let me move a sentence from yesterday to today to tomorrow. Show the verb and the
whole sentence together.” The tutor can use the following requests with `compose_visual`.
The same input works for the tutor, chat and course author. No app changes are needed for a new topic.

### Short instructions for small models

The chat and tutor expose a `simulate` tool with a flat input. Use it for a pair of columns or one formula.
For two movable quantities name **both controls** and give a range for each. Check the extremes
after generation. Even when the numbers work, a model may misunderstand a request or supply incorrect facts.

```json
{"title":"The verb changes","input":"Time","output":"Sentence","stages":["Yesterday","Today","Tomorrow"],"results":["I played","I play","I will play"]}
```

```json
{"title":"A train at constant speed","input":"Time (h)","min":0,"max":4,"second":"Speed (km/h)","kMin":60,"kMax":100,"output":"Distance (km)","formula":"x*k"}
```

For a lesson put `"type":"scene"` alongside these same fields in a block. Aula chooses the pictures,
validates the relationship, and saves the expanded drawing. Use `compose_visual` for finer control.

### Custom illustrations and several results

**Start small.** Provide a title and two to six distinct labels. The first object can be dragged.
Use English asset names from the tool's catalog. Aula can also match familiar labels locally and
uses a numbered marker for unfamiliar concepts. Add a caption per label to teach the idea in Explore and Practice.

```json
{"kind":"scene","title":"Water and light","labels":["Water","Light","Tree","Harvest"],"assets":["rain","sun","tree","apple"],"setting":"nature","controls":[{},{}],"responses":[{"rule":"both","effect":"grow","frames":["seed","sprout","tree"]},{"rule":"both","effect":"count","states":["Small","Medium","Large"]}],"explanation":"Illustration of two limiting resources in a range without excess. This does not estimate crop yield."}
```

**Writing lessons with a small model.** In `write_lesson.blocks`, use `type` in place of `kind` for a scene.
Aula builds and validates the drawing before saving, so the model only has to send the short recipe.
A compact course author can look up the full asset list with `course_reference(section="compose_visual", find="sprout")`.

```json
{"type":"scene","title":"What changes with distance?","labels":["Distance","Apparent size"],"responses":[{"rule":"less"}],"explanation":"A qualitative comparison for the same object, not a scale model."}
```

**Teach a qualitative change.** Set two to eight named stops, with corresponding phrases and
illustrations in order. State what changes. Use a sequence for chronology without claiming causation.

```json
{"kind":"scene","title":"When did it happen?","labels":["Time","Verb","Sentence"],"assets":["clock","pen","message"],"controls":[{"stops":["Yesterday","Today","Tomorrow"]}],"responses":[{"rule":"more","effect":"turn","states":["walked","walk","will walk"]},{"rule":"more","effect":"still","states":["Yesterday I walked home.","Today I walk home.","Tomorrow I will walk home."],"frames":["moon","sun","star"]}]}
```

**Link multiple results.** First control `x`, optional second control `k`. Use `a` for the first result,
`b` for the second, then `c` and `d`. Only earlier results can be referenced. At 120 beats per minute
and three beats per bar, one beat lasts 0.5 seconds and one bar lasts 1.5 seconds.

```json
{"kind":"scene","title":"Time in music","labels":["Tempo","Beats","One beat","Bar length"],"assets":["note","speaker","clock","wave"],"controls":[{"min":60,"max":160,"unit":"BPM"},{"min":2,"max":4,"stops":["2","3","4"]}],"responses":[{"rule":"60/x","unit":"s","effect":"turn"},{"rule":"a*k","unit":"s","effect":"grow"}]}
```

| Field | Authoring guide |
| --- | --- |
| `setting` | paper, nature, ocean, city, space |
| `controls` | One or two, first in label order. Each takes min, max, start, unit and optional evenly spaced named stops. Defaults span 0 to 100. |
| `responses` | One per remaining label. Use `more`, `less`, `peak`, `switch`, `both` (product) or `either` (maximum) for relative levels. These are illustrative, not measurements. |
| `rule` | A physical unit requires a justified expression. Formulas are sampled at up to 101 × 41 settings, including endpoints. Values must be finite. Relative rules output levels from 0 to 1. |
| `effect` | grow, rise, light, turn, orbit, travel, fill, count, fade, still. Size and repeated icons illustrate relative magnitude. Read the value for an exact quantity. |
| `states`, `frames` | Text or asset names from lowest to highest response. The player selects the nearest stage. |
| `explanation` | State assumptions, the source of any real data and one change to try. |

The [sample lessons](../src/engine/drawing/sceneExamples.ts) use the same data format. The
[illustration catalog](../src/engine/drawing/objects.ts) is shared with films and drawings.
The app validates each scene and exports precomputed values and local images. There are no
model-authored scripts, external images or account requirements in the exported file.
