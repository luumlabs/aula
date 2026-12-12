# Interactive labs

Open the flask in chat to run an experiment without a model. To put one in a lesson, ask the tutor
to make a simulation and name the relationship to explore. On desktop, choose **Save HTML page**.
The file includes the experiment, explanations, illustrations and quiz. Saving starts a fresh
experiment when the file opens. Pinned readings last until reset or close.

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
