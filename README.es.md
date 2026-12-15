<!-- Mantener a la par con README.md. docs/media/landing/README.md -->
<p align="right"><a href="README.md">English</a> · <b>Español</b></p>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/landing/icon-176.png">
    <img src="docs/media/landing/arch.gif" width="72" height="72" alt="El arco de Aula pintado en acuarela, con un sol dorado al amanecer">
  </picture>
</p>

<h1 align="center">Aula · Tu tutora de IA de código abierto</h1>

<p align="center">
  Convierte tus apuntes en un curso, descubre qué estudiar hoy y practica con un simulacro contrarreloj.<br>
  Gratis para Windows, macOS y Linux. Sin cuenta de Aula.
</p>

<p align="center">
  <strong>Ahora compatible con <a href="#qwen4-35b-a3b">Qwen4-35B-A3B</a></strong> para estudiar sin conexión en equipos con suficiente memoria.
</p>

<p align="center">
  <a href="https://github.com/luumlabs/aula/releases/latest"><b>Descargar Aula</b></a>
  &nbsp;·&nbsp; <a href="#para-empezar">Instalación</a>
  &nbsp;·&nbsp; <a href="https://luumlabs.github.io/aula/es.html">Ver el vídeo (2:09)</a>
  &nbsp;·&nbsp; <a href="docs/FEATURES.es.md">Funciones</a>
  &nbsp;·&nbsp; <a href="#privacidad">Privacidad</a>
</p>

[![Ver Cuarenta minutos con Aula. El examen de trigonometría es el viernes. ¿Qué puedes hacer en cuarenta minutos?](docs/media/landing/tour-es.jpg)](https://luumlabs.github.io/aula/es.html)

**Ir al capítulo** [Crear un curso](https://luumlabs.github.io/aula/es.html#course) ·
[Práctica y repaso](https://luumlabs.github.io/aula/es.html#review) ·
[Chat y vídeos](https://luumlabs.github.io/aula/es.html#chat) ·
[IA local](https://luumlabs.github.io/aula/es.html#local)

**En 27 segundos** [Mac](https://luumlabs.github.io/aula/es.html#mac) ·
[iPhone](https://luumlabs.github.io/aula/es.html#iphone) · [iPad](https://luumlabs.github.io/aula/es.html#ipad)

<sub>Vídeo en inglés con subtítulos en español. Grabado en Aula con cursos de ejemplo y respuestas de IA simuladas.
Algunos pasos se han acelerado. <a href="https://github.com/luumlabs/aula/releases/download/v0.3.2/Aula-Forty-Minutes-EN.mp4">Descargar en 1080p</a> ·
<a href="https://luumlabs.github.io/aula/tour-es.vtt">Subtítulos en español</a></sub>

## Qwen4-35B-A3B

Puedes usar [Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) en tu propio ordenador con el motor
`llama.cpp` que instala Aula. Tras la descarga podrás crear lecciones y hacer preguntas sin conexión y sin clave de API.

1. Abre **Ajustes → Tu IA → Gestionar modelos locales de Aula**.
2. Busca **Qwen4-35B-A3B** y pulsa **Descargar y usar**. Aula comprueba los archivos antes de cargar el modelo.
3. Pruébalo en el chat con algo como *«Hazme un test sobre la circunferencia unidad. Si me equivoco de signo, dame una pista»*.

**¿Cuál me conviene?** Busca Qwen4 y compara sus cuatro variantes. La descarga más pequeña ocupa unos 28,5 GB.
Aula muestra la memoria que necesitan el modelo y su contexto y te sugiere una alternativa más ligera si la hay.
Para un equipo con menos memoria, prueba Qwen3.5 9B y alterna entre **Equilibrado**, **Ligero** y **Precisión**.
[Compara las cuatro descargas y consulta cómo usar Ollama o LM Studio](docs/FEATURES.es.md#qwen4-35b-a3b).

Si ya usas ChatGPT, Claude u otro proveedor, puedes [elegir tu IA](#elige-una-ia). También puedes estudiar los cursos de ejemplo sin configurar ningún modelo.

## ¿Qué estudio hoy?

| Si tienes… | Prueba esto |
| --- | --- |
| Una duda puntual | Pide una gráfica, un test o tarjetas en el chat. Practica ahí y guarda solo lo que te interese. |
| Una fecha de examen | Pulsa **Preparar este examen** en el calendario. Añade diapositivas, PDF, fotos de la pizarra o grabaciones. Aula crea lecciones y ejercicios con ese material. |
| Un rato entre clases | En **Hoy** tienes un plan para todos tus cursos. Puntúa una tarjeta para que FSRS programe el próximo repaso. |
| Una respuesta incorrecta | Pide una pista al tutor. El cuaderno de errores vuelve a plantearte el problema al cabo de 1, 3, 7, 16 y 35 días. |
| Tiempo para un simulacro | Haz el examen contrarreloj. Abre el informe por temas y practica lo que fallaste. |

**Sigue el hilo.** Pulsa *Pregunta al margen* para aclarar un paso mientras el tutor sigue trabajando. Puedes guardar
el inciso como otra conversación. En el historial, busca una frase y lee lo que se dijo antes y después.
Prueba *«¿Cuándo tengo 45 minutos para estudiar mañana?»*. [Cómo usa el asistente tu calendario](docs/FEATURES.es.md#hablar-con-aula).

**Busca fuentes en el chat.** Pulsa el globo, escribe el tema y elige Web + Reddit, Solo web, YouTube,
Reddit, Redes o Artículos científicos. Abre la fuente para comprobarla. Puedes reunir hasta cinco enlaces de
varias búsquedas y añadirlos al borrador sin configurar una IA. En los vídeos, Aula distingue los subtítulos
públicos de la descripción.

**Crea un curso ilustrado.** En **Nuevo curso → Buscar imágenes y fuentes** elige un diagrama de Wikimedia
Commons, comprueba su crédito y añade un artículo o vídeo. Si faltan subtítulos, Aula identifica la descripción
como tal. Con acceso a internet, Aula también puede buscar una imagen por tema al escribir una lección.

**Pregunta por una figura de tus apuntes.** Añade un PDF o una foto al crear el curso. Marca los materiales
del profesor como oficiales y prueba «Explícame las flechas de la figura de la página 4». Un modelo con visión
puede examinar la página. Uno de texto puede usar el pie de figura y el texto reconocido. Aula puede guardar
una copia o un recorte con su fuente para repasar sin conexión. En el ordenador también puedes señalar una duda
sobre un mapa, una imagen etiquetada o una estructura de datos y adjuntarla al tutor.

**Pide una simulación directamente en el chat.** Prueba «Simula un viaje en tren. Quiero mover el tiempo de 0 a 4 horas
y la velocidad de 60 a 100 km/h para ver la distancia». Mueve un control cada vez. Aula da una tarea breve a los
modelos locales pequeños y comprueba la escena antes de mostrarla. [Ejemplos y pruebas locales](docs/LABS.md#simulations-in-chat).

**Construye una escena de cualquier tema.** Prueba «Déjame mover el tempo y los pulsos de un compás
para ver cuántos segundos dura». Aula combina objetos del catálogo, movimientos y relaciones.
En un huerto puedes controlar el agua y la luz. En inglés, cambia de ayer a mañana y observa el verbo.
[Cómo pedir una escena](docs/LABS.md#scenes-for-any-subject).

**Mueve el sol y enciende la bombilla.** Pulsa el matraz del chat para abrir el **Laboratorio** sin configurar una IA.
Arrastra el sol, orienta el panel con el punto rojo y bloquea parte de la luz. Guarda una medida y compara.
Prueba una palanca, una disolución, ondas de sonido, un jardín o el crecimiento compuesto. También puedes
escribir una función de `x` y `k`, comparar curvas o explorar qué cambia al contar una historia con otra voz.
[Cómo preparar una simulación para una lección](docs/LABS.md).

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/landing/lab-es.png">
    <img src="docs/media/landing/lab-es.gif" width="666" alt="Al mover el sol e inclinar el panel cambia el brillo de la bombilla">
  </picture>
</p>

**[Crea una web sin conexión](docs/LABS.md#build-an-offline-website).** Pide «Crea un sitio web de tres páginas sobre el
ciclo del agua». Pasa de un capítulo a otro y comprueba tus respuestas. También puedes combinar de 2 a 6 experimentos
en el laboratorio. En el ordenador, guarda un HTML o un ZIP con las páginas, los estilos y el JavaScript por separado.
Descomprime el ZIP y abre `index.html`.

**[Elige qué recuerda el tutor](docs/MEMORY.md#español).** Guarda tus preferencias, añade notas para un curso o fija una
prioridad de 24 horas o una semana. En **Ajustes → Lo que Aula recuerda**, prueba una pregunta para ver qué recuerdos
usaría el tutor y por qué. La personalización de cursos nuevos se activa aparte y viene apagada.

**Aula siempre activa.** En Novedades puedes ver qué está haciendo, detener una revisión y elegir cuántos
avisos y seguimientos quieres. En Hoy puedes ver qué parte del plan cabe entre clases y editar el horario antes
de guardarlo en el calendario.

**Moodle y Canvas.** Inicia sesión desde el navegador de Aula. En **Nuevo curso**, activa **Buscar mis materiales**
para importar los archivos de clase. Puedes programar una consulta de tareas nuevas. Tú decides cuándo entregarlas.

**Móvil y tableta.** Conecta tu [iPhone, iPad o Android](docs/DEVICES.md) al ordenador o [servidor](docs/SERVER.md)
que aloja tus cursos.

## Aula en acción

Aquí puedes ver la demostración de 55 segundos en español, sin sonido.

https://github.com/user-attachments/assets/c3a28f64-7293-4616-9f38-4d10d4239116

<sub><a href="https://github.com/luumlabs/aula/raw/main/docs/media/demo/aula-es.mp4">Descargar esta demo (~3 MB)</a>
· <a href="https://github.com/luumlabs/aula/releases">Historial de versiones</a></sub>

### De una pregunta a un vídeo en acuarela

*«Enséñame cómo funciona un panel solar»*. En el chat o en una lección puedes pausar el vídeo, volver a un paso
o pulsar **Ver todo** para ver el diagrama completo. El modelo describe los pasos y Aula los dibuja en tu dispositivo.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/landing/solar-es.jpg">
    <img src="docs/media/landing/solar-es.gif" width="660" alt="El sol, un panel solar y una bombilla aparecen en tres pasos. Cada escena explica cómo se transfiere la energía.">
  </picture>
</p>

En el ordenador puedes [guardar los tres pasos en una lámina](docs/media/landing/solar-sheet.png) o exportar un fotograma en SVG o PNG.
Rodea lo que te cuesta entender y pulsa **Adjuntar imagen marcada** para ver la imagen que recibirá el tutor.
Si tu modelo solo acepta texto, Aula describe las marcas sin compartir la imagen con otro proveedor.

### Reconstruye la explicación de memoria

¿Qué ocurre entre la llegada de la luz del sol y el encendido de la bombilla? **Reconstruir de memoria**
oculta los textos y mezcla las escenas. Ordénalas de nuevo. Si intercambias dos, puedes volver
directamente al primer paso que fallaste.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/landing/recall-es.jpg">
    <img src="docs/media/landing/recall-es.gif" width="660" alt="El estudiante pone la bombilla antes del panel. Aula señala el segundo paso y vuelve a la escena del panel.">
  </picture>
</p>

### Dibuja antes de ver la respuesta

Llenas una copa cónica a ritmo constante. Con un **20 % del volumen**, ¿hasta dónde llega el agua?
En **Herramientas → Intuición**, dibuja tu predicción. Compara las dos copas, busca la mayor diferencia
y prueba la pregunta al revés. El agua ya alcanza el **58,48 %** de la altura.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/landing/intuition-es.jpg">
    <img src="docs/media/landing/intuition-es.gif" width="680" alt="Una recta y una curva de raíz cúbica llenan dos copas en paralelo. Al 20 % del volumen, el modelo alcanza el 58,48 % de la altura.">
  </picture>
</p>

Prueba también la inclinación de un panel, el área de un jardín, la iluminación o tu propia función.
En gráficas compatibles puedes **Dibujar de memoria**. Para crear actividades, consulta la
[guía del motor visual](docs/VISUALS.md) y los [ejemplos para modelos](.agents/skills/aula-experiments/references/requests.json).

<details>
<summary><b>Más capturas del tutor, los apuntes y el simulacro</b></summary>

### Pregunta por una página de tus apuntes

Pregunta por qué un coseno es negativo. La tutora puede buscar la página de tus apuntes, mostrar el valor
exacto **−√3/2** y marcar el ángulo en la curva. Abre la cita para comprobarlo o pide una pista.

![Aula señala 210° en la gráfica del coseno y cita la página 3 de los apuntes](docs/media/landing/tutor-es.jpg)

<sub>Respuesta de ejemplo de la IA simulada de las pruebas. Tu modelo redacta la suya.</sub>

### Repetición espaciada con FSRS

Convierte los apuntes de clase en tarjetas de repaso. FSRS programa cada repaso según cuánto te cueste
recordar la respuesta. Si una tarjeta se te resiste, vuelve a la lección, mira un ejemplo o practica con un ejercicio.

### Apuntes

Imprime una guía de estudio, un resumen o una hoja con fórmulas y errores frecuentes. Puedes exportar a PDF o Word. Tus PDF se abren en un lector donde puedes subrayar y preguntar por una
página.

![El principio de una chuleta que Aula preparó para un examen de trigonometría: fórmulas a la izquierda y, a la derecha, errores típicos, cada uno con la respuesta mal, la buena y el porqué](docs/media/landing/notes-es.jpg)

### Preparación de exámenes con simulacros cronometrados

Un simulacro cronometrado con las mismas secciones, minutos y puntos que el examen de verdad. Al acabar tienes un informe
por temas y un botón para practicar lo que fallaste. También puedes imprimir un examen de práctica.

![El simulacro de Aula para un examen de trigonometría: 15 preguntas, 75 minutos y 100 puntos, secciones con los puntos del examen real y el botón para empezar](docs/media/landing/exam-es.jpg)

</details>

## Para empezar

**Para usarla.** Descarga el instalador de tu sistema desde la
[última versión](https://github.com/luumlabs/aula/releases/latest). Es gratis y no pide cuenta.

- **Windows** 10 y 11 (x64 y ARM): `Aula-Setup-<versión>.exe`. Si aparece SmartScreen, pulsa *Más información →
  Ejecutar de todas formas* (en Windows, Aula aún no está firmada).
- **macOS** 13 o posterior (Apple Silicon e Intel): `Aula-<versión>-mac.dmg`. Arrastra Aula a *Aplicaciones* y
  ábrela: va firmada con un Developer ID de Apple y notarizada.
- **Linux** x64 y ARM64: la `.AppImage` (dale `chmod +x` y ábrela) o, en x64, el `.deb`
  (`sudo apt install ./Aula-<versión>-linux-amd64.deb`).
- **Android** 8 o posterior: `Aula-<versión>-android.apk`, una ventana a Aula funcionando en tu Mac, PC con Windows, equipo Linux o en
  [tu propio servidor](docs/SERVER.md) (mira [Dispositivos](docs/DEVICES.md)).

La primera vez, Aula te pregunta tu nombre, te ayuda a [elegir una IA](#elige-una-ia) y te da cursos de ejemplo para
probarlo todo. Se actualiza sola (con el `.deb`, te avisa cuando sale una versión nueva). Paso a paso, cómo actualizar
desde la 0.1.x, notas de Linux y qué hacer si algo falla: [docs/INSTALL.es.md](docs/INSTALL.es.md).

> [!NOTE]
> Aula está en acceso anticipado. Funciona, pero vas a encontrar fallos y detalles sin pulir, y las cosas cambian de una
> versión a otra. Todavía no la uses como única preparación para un examen importante, y [avísame](#cómo-ayudar) si algo
> falla.

**Desde el código** (Node.js 22.12 o posterior, y Git):

```bash
git clone https://github.com/luumlabs/aula.git && cd aula
npm install
npm run dev
```

El primer `npm run dev` descarga Electron y abre la app con recarga en caliente.
Usa `npm run dev:demo` para probar la IA simulada, los cursos de ejemplo y el progreso en una carpeta temporal nueva. Añade `-- --onboarding` para ver la bienvenida.

## Elige una IA

¿Ya pagas ChatGPT o Claude? Aula usa tu plan. Si no, puede instalarte una IA gratuita en tu ordenador que funciona sin
conexión. Elige sola la mejor opción que encuentra, y puedes cambiarla cuando quieras en *Ajustes → Tu IA*. Sin ninguna
IA puedes seguir estudiando los cursos de ejemplo y los que ya tengas.

- **Suscripción a Claude** (Pro o Max): la herramienta oficial `claude`, con la sesión iniciada. Incluido en tu plan.
- **Suscripción a ChatGPT** (Plus o Pro): *Conectar con ChatGPT* en Aula (usa Codex, la herramienta oficial). Incluido
  en tu plan.
- **Un modelo en tu ordenador** funciona sin conexión tras la instalación. [Compara las variantes](docs/FEATURES.es.md#elegir-un-modelo-local)
  para Apple Silicon, gráficas dedicadas y CPU. Aula puede instalar un modelo verificado y su motor o usar Ollama o LM Studio.
- **Una clave de API** de Anthropic, OpenAI, Google Gemini, OpenRouter, DeepSeek y más, o de cualquier servicio
  compatible con OpenAI. Pagas al proveedor, con un límite diario si quieres.

OpenCode también funciona, si está instalado y con la sesión iniciada. Más detalle:
[docs/FEATURES.es.md](docs/FEATURES.es.md#tu-ia-en-detalle).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/screenshots/providers-dark-es.svg">
    <img src="docs/media/screenshots/providers-light-es.svg" width="760" alt="Claude, ChatGPT, el modelo propio de Aula en tu ordenador, Ollama, LM Studio, OpenCode, Anthropic, OpenAI, Google Gemini, OpenRouter, DeepSeek, Mistral, Groq, xAI Grok, Xiaomi MiMo y cualquier servicio compatible con OpenAI">
  </picture>
  <br>
  <sub>Los logos son marcas de sus dueños y solo sirven para identificar cada servicio (fuentes en <a href="THIRD_PARTY_NOTICES.md#ai-provider-logos">THIRD_PARTY_NOTICES.md</a>).</sub>
</p>

## Privacidad

- Tus cursos, tu progreso, el calendario, los chats, los documentos, las notas y la memoria son archivos en tu
  ordenador. Sin cuenta, sin anuncios, sin analíticas.
- Los modelos locales procesan las consultas en tu ordenador. Los proveedores en la nube reciben lo necesario para cada tarea.
  Algunas funciones, como la búsqueda web, contactan con servicios externos.
- La política completa: [docs/PRIVACY.md](docs/PRIVACY.md#español).

<details>
<summary><b>Todo lo que puede salir de tu ordenador, y cuándo</b></summary>

- Tus cursos, progreso, calendario, chats, documentos, notas y memoria se guardan en tu ordenador, en
  `~/Library/Application Support/Aula` (macOS), `%APPDATA%\Aula` (Windows) o `~/.config/Aula` (Linux). Puedes estudiar
  sin conexión.
- Sin cuenta, sin anuncios y sin analíticas. Aula no recoge datos de uso.
- Lo que sí sale de tu ordenador, y solo cuando hace falta:
  - si un servidor personal habilita el acceso desde el navegador, este se autentica con el proveedor OIDC del administrador (por ejemplo, Pocket ID), que ve el acceso y la dirección IP.
  - lo que la IA necesita para cada tarea va al proveedor de IA que elegiste (nada, si usas un modelo local);
  - cuando eliges *Ver ofertas de GPU*, Aula consulta el catálogo público de VRAMfarm. VRAMfarm recibe la dirección IP de la
    conexión. Al usar después un túnel para inferencia, las consultas y el material del curso que incluyan se envían al servidor alquilado.
  - *Gestionar mis instancias* en Aula de escritorio permite usar un token opcional de VRAMfarm para consultar el saldo,
    la configuración de la cuenta, los identificadores de instancia, los estados y los cargos. Cada parada requiere confirmación.
    Aula mantiene el token en memoria mientras está abierta esta sección y solo lo envía a la API de gestión de VRAMfarm.
    Ni los modelos ni los dispositivos enlazados reciben el token. La consulta y gestión de memoria de Ollama por el túnel
    usan el nombre del modelo y, en la precarga, el tamaño de contexto que elijas.
  - Con la búsqueda en internet activada, el globo del chat envía los términos que confirmes a Exa o,
    para vídeos, a YouTube. También puedes elegir DuckDuckGo. La caja de búsqueda se abre vacía y mantiene
    aparte tu borrador. La IA usa DuckDuckGo salvo que actives *Usar Exa y YouTube con la IA* en *Privacidad y datos*.
    Las páginas y los subtítulos se piden al sitio de origen. Wikipedia puede recibir consultas de referencia
    o cuando falla una búsqueda web general. El proveedor de IA que elijas recibe los enlaces que envíes por el chat.
  - las imágenes vienen de Wikimedia Commons, y las páginas que abres de tu plataforma vienen de esa plataforma;
  - los enlaces de calendario a los que te suscribes y los enlaces que añades como materiales se piden a esos sitios;
  - los datos de idioma del OCR, desde la CDN de jsDelivr, la primera vez que Aula lee una foto y, en Linux, el
    diccionario del corrector de tu idioma, una vez, desde los servidores de Google;
  - las descargas que pides: el motor de IA local y los modelos desde GitHub y Hugging Face, y Codex desde GitHub;
  - la comprobación de actualizaciones, que pregunta a GitHub por la última versión sin enviar ningún identificador
    (GitHub ve tu dirección IP, como en cualquier descarga).
- Las claves de API, las sesiones de tu plataforma y los enlaces privados de calendario se cifran con el llavero del
  sistema (Llavero en macOS, DPAPI en Windows, GNOME Keyring o KWallet en Linux). El navegador de Aula tiene su propio
  perfil y nunca toca el tuyo. La app no lleva ninguna clave dentro.
- Un curso exportado (`.aulapack`) nunca incluye tus claves, y tú decides si incluye tu progreso.
- *Ajustes → Privacidad y datos* abre tu carpeta de datos, lo exporta todo en un `.zip` (sin claves ni sesiones de tu
  plataforma) o borra todos tus datos.

</details>

## Cómo ayudar

<a href="https://github.com/luumlabs/aula/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22"><img src="https://img.shields.io/github/issues/luumlabs/aula/good%20first%20issue?style=flat-square&label=good%20first%20issues&color=B8502D" alt="Issues abiertos marcados good first issue"></a>

Aula se hace en abierto, y no hace falta ser experto para echar una mano.

- **Elige un issue de los marcados [good first issue](https://github.com/luumlabs/aula/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).**
  Son tareas pequeñas que dicen qué archivos tocar y cómo comprobarlo: un arreglo del conversor de unidades, fórmulas
  nuevas, pruebas, una traducción. Comenta en el issue para que nadie más empiece el mismo.
- **Cuéntame qué falla.** [Abre un aviso de fallo](https://github.com/luumlabs/aula/issues/new?template=bug_report.yml)
  con lo que hiciste, lo que pasó, tu sistema, la versión de Aula (*Ajustes → Acerca de*) y tu IA. Los issues son
  públicos: no pegues nunca claves, contraseñas, enlaces privados de calendario ni nada personal.
- **Propón una idea** [aquí](https://github.com/luumlabs/aula/issues/new?template=idea.yml).
- **Traduce.** La interfaz está en inglés, español y chino simplificado. Los issues con la etiqueta
  [translation](https://github.com/luumlabs/aula/labels/translation) son una buena forma de empezar.
- **Cuéntaselo a alguien que esté estudiando**, o compártela en el grupo de tu clase. Ayuda más de lo que parece.
- **Apóyala** con [GitHub Sponsors](https://github.com/sponsors/luumlabs), cada mes o una sola vez. Aula es gratis y lo
  seguirá siendo.

Para trabajar en el código, [ejecútala desde el código fuente](#para-empezar): son tres comandos y, con
`AULA_FAKE_AI=1`, tienes una IA simulada sin necesidad de clave. Después, empieza por [CONTRIBUTING.md](CONTRIBUTING.md)
y [Cómo está hecha](#cómo-está-hecha). Los problemas de seguridad se avisan en privado: mira [SECURITY.md](SECURITY.md).

## Comunidad

Aula crece en público. Si quieres seguir el proyecto, ver cómo va o preguntar algo que no sea un fallo, estoy en Reddit
como [u/astrolafi](https://www.reddit.com/user/astrolafi).

## Cómo está hecha

Aula es una app de Electron escrita en TypeScript y React. La misma app funciona sin ventana como servidor
([`--server` o la imagen de Docker](docs/SERVER.md)), y las apps del móvil y la tableta son ventanas a ella.

```mermaid
flowchart LR
  subgraph app["Aula · escritorio o --server"]
    direction LR
    ui["Interfaz<br/>React · src/renderer"]
    preload["Puente preload<br/>src/preload"]
    shell["Proceso principal<br/>src/main/electron"]
    services["Servicios<br/>src/main/services"]
    engine["Motor de estudio<br/>src/engine"]
    ui -->|"IPC tipado"| preload --> shell --> services
    ui -.-> engine
    services -.-> engine
  end
  phones["iPhone · iPad · Android<br/>native/"] -->|"Tailscale"| shell
  cli["Agentes CLI<br/>Claude Code · Codex · OpenCode"] -->|"stdio"| mcp["Puente MCP<br/>src/main/mcp"] --> services
  services -->|"JSON"| data[("Tu carpeta de datos")]
  services -->|"peticiones"| ai["Tu IA<br/>clave de API · llama.cpp · Ollama"]
  services -->|"solo lectura"| lms["Plataformas de estudio<br/>Moodle · Canvas · Blackboard"]
```

<details>
<summary><b>Dónde está cada cosa, comandos y variables de entorno</b></summary>

| Carpeta | Qué hay |
| --- | --- |
| `src/renderer` | La interfaz en React. Todo texto pasa por i18n (`i18n/locales/{en,es,zh-CN}`) |
| `src/preload` | El único puente entre la interfaz y el proceso principal (`window.aula`), con `contextIsolation` y sandbox |
| `src/main/electron` | El único código que importa Electron: ventanas, el IPC tipado, el llavero, actualizaciones, el servidor de dispositivos |
| `src/main/services` | Node sin Electron: cursos, proveedores de IA, los agentes que crean los cursos, la tutora, importación, plataformas |
| `src/engine` | TypeScript puro compartido por los dos lados: corrección, matemáticas exactas, FSRS, química, el validador de cursos |
| `src/main/mcp` | El puente MCP con el que Claude Code, Codex y OpenCode usan las herramientas de Aula |
| `native/` · `server/` | Las apps de iPhone/iPad y Android, el proceso auxiliar de Tailscale y Aula como servidor sin ventana (`--server`, Docker) |

| Comando | Qué hace |
| --- | --- |
| `npm run typecheck` | TypeScript del proceso principal y de la interfaz |
| `npm test` | Pruebas unitarias (vitest) |
| `npm run build` | Compila en `out/` |
| `npm run e2e` | Compila y pasa las pruebas de extremo a extremo con la app Electron real y una IA simulada (en Linux, ponle delante `xvfb-run -a`) |
| `npm run dist:mac` · `dist:win` · `dist:linux` | Instaladores en `release/` |

Variables de entorno útiles: `AULA_HOME` (otra carpeta de datos), `AULA_FAKE_AI=1` (una IA simulada) y
`AULA_NO_UPDATES=1`.

La app está hecha con Electron 44, React 19, TypeScript y Tailwind CSS 4. El motor de estudio de `src/engine`
(corrección, matemáticas exactas, FSRS, química, el validador de cursos) es TypeScript puro, sin Node, y lo usan tanto el proceso principal como la interfaz. Los servicios de Node de `src/main/services` se ocupan de los cursos, los
proveedores de IA, los agentes, el asistente, las automatizaciones, la importación de archivos y las plataformas, y
solo `src/main/electron` habla con Electron. La interfaz y el proceso principal se comunican por un único canal IPC con
tipos, con `contextIsolation`, sandbox y una CSP estricta. Hay más notas técnicas en [`CLAUDE.md`](CLAUDE.md) (en inglés).

</details>

Antes de abrir una *pull request*, lee [CONTRIBUTING.md](CONTRIBUTING.md). Las reglas del código, los contratos de IPC y
los formatos de datos están en [CLAUDE.md](CLAUDE.md) (en inglés), y cómo publicar una versión en
[docs/PUBLISHING.md](docs/PUBLISHING.md).

## Gracias

Aula se apoya en mucho trabajo de código abierto, sobre todo [Electron](https://www.electronjs.org),
[React](https://react.dev), [Vite](https://vite.dev), [Tailwind CSS](https://tailwindcss.com),
[three.js](https://threejs.org), [KaTeX](https://katex.org), [PDF.js](https://mozilla.github.io/pdf.js/) y
[Tesseract.js](https://tesseract.projectnaptha.com). Cuando se lo pides, Aula también descarga
[llama.cpp](https://github.com/ggml-org/llama.cpp), los modelos abiertos que elijas y
[Codex](https://github.com/openai/codex). La lista completa de componentes y sus licencias está en
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md), y cada copia instalada lleva el texto de la licencia de cada
paquete que incluye (`THIRD_PARTY_LICENSES.txt`, junto a los recursos de la app).

Muchas de las figuras de Aula (formas de diagrama como pirámides, diagramas de Venn y mapas mentales, moléculas dibujadas
desde SMILES, dibujos que se mueven, «marcar y preguntar al tutor», países en los mapas) están adaptadas de
[Sketchy](https://github.com/ddkbs/sketchy), de ddkbs, con licencia MIT. ¡Gracias!

## Licencia

Aula es libre y de código abierto, con la [licencia GNU Affero General Public License v3.0, solo esa versión](LICENSE.md)
(AGPL-3.0-only). Copyright © 2026 Luum Labs. Se ofrece sin ninguna garantía. En pocas palabras:

- Puedes usarla para lo que quieras, estudiar cómo funciona, cambiarla y compartirla.
- Si compartes una versión modificada, o dejas que otros la usen a través de una red,
  tienes que ofrecerles su código completo con esta misma licencia.
- Una versión modificada necesita su propio nombre e icono. Puedes copiar y cambiar el código y los dibujos, pero una
  versión modificada no puede llamarse «Aula» ni usar el icono de Aula. Las copias sin modificar pueden conservar los
  dos. Los términos exactos (sección 7) están en [`NOTICE.md`](NOTICE.md).
- Los componentes de terceros mantienen sus licencias: mira [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
- Para participar en el proyecto, mira [`CONTRIBUTING.md`](CONTRIBUTING.md) y el [código de conducta](CODE_OF_CONDUCT.md).
