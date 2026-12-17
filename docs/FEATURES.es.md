# Qué hace Aula

<p align="right"><a href="FEATURES.md">English</a> · <b>Español</b></p>

[Ver el recorrido de 2:09 por capítulos](https://luumlabs.github.io/aula/es.html#tour) · [Probar las demos de Mac, iPhone y iPad](https://luumlabs.github.io/aula/es.html#mac)

El recorrido completo. Para la versión corta y la descarga, mira el [README](../README.es.md).

Te da lecciones cortas, ejercicios que se corrigen al responder, tarjetas de memoria y un simulacro con la misma
estructura que el examen real. Después te ayuda a ir trabajándolo, un poco cada día, hasta el examen.

No está atada a una asignatura. Cálculo, química orgánica, anatomía, un idioma, el examen de conducir, un libro que
quieras entender bien. Si tienes materiales de clase, Aula los usa, así que el curso sigue tu temario. Si no, basta con
algo como *Estadística para Psicología, final en mayo* para empezar.

Tus cursos y tu progreso se guardan en tu ordenador. Aula funciona con la IA que ya pagas (una suscripción a Claude o
ChatGPT, o una clave de API) o con un modelo gratis que corre en tu propio equipo. No hay cuentas ni rastreo.

<p align="center">
  <img src="media/screenshots/home-light-es.png" width="1000" alt="La pantalla Hoy de Aula: barra superior editorial (Hoy, Aula, Cursos, Calendario), el saludo con la marca del umbral, el plan de hoy con los iconos de cada curso, la cuenta atrás del examen y el calendario de la semana">
</p>

## Cursos

Todo descansa sobre papel cálido con cuatro lugares centrados arriba (**Hoy · Aula · Cursos · Calendario**); si prefieres la barra lateral clásica, puedes desplegarla cuando quieras desde *Más secciones* o con <kbd>⌘</kbd><kbd>⌃</kbd><kbd>S</kbd> / <kbd>Ctrl</kbd><kbd>\</kbd>.

**[¿Grabaste la clase? Conviértela en un curso.](https://luumlabs.github.io/aula/es.html#recordings)** Abre
**Nuevo curso** con <kbd>Ctrl</kbd>/<kbd>⌘</kbd> <kbd>N</kbd>, escribe la asignatura y arrastra el audio o el vídeo.
Puedes añadir fotos de la pizarra o de tus apuntes (Aula lee el texto con OCR), diapositivas y la fecha del examen.
Pulsa una cita de la grabación en la lección para volver a escuchar ese momento.

En el ordenador, guarda los subtítulos junto a la grabación con el mismo nombre, por ejemplo `clase.m4a` y
`clase.vtt` o `clase.srt`. Aula busca primero los subtítulos. Si no los tienes, añade una clave de API de Groq,
OpenAI o Mistral en **Ajustes → Tu IA**. El proveedor recibe el audio para transcribirlo y puede cobrar por ello.

También puedes empezar con PDF, Word, PowerPoint, Excel, EPUB, páginas web, Markdown, archivos de texto o de
código, enlaces, texto pegado o materiales de tu plataforma de estudio.

Después, un pequeño equipo de agentes monta el curso, y puedes verlos trabajar. Unos lectores leen tus materiales. Un
planificador los convierte en un mapa de temas, dando más peso a lo que más pregunta el examen. Los autores escriben las
lecciones, los ejercicios y las tarjetas, y un verificador vuelve a resolver cada ejercicio con respuesta comprobable
sin mirar la solución. Cuando no coinciden, un árbitro decide y corrige la solución. Si tu IA llega a un límite de uso
a mitad, el curso se guarda y pulsas *Reanudar* más tarde.

Puedes seguir cambiando un curso cuando ya está hecho (*añade 10 ejercicios más difíciles de identidades*) y deshacer
un cambio si no te convence.

<table>
  <tr>
    <td width="50%"><img src="media/screenshots/courses-light-es.png" alt="La biblioteca de cursos con la portada en acuarela de trigonometría"></td>
    <td width="50%"><img src="media/screenshots/create-light-es.png" alt="Curso nuevo: qué quieres estudiar, la fecha y el nivel del examen, tus materiales y el tamaño del curso"></td>
  </tr>
</table>

<p align="center">
  <img src="media/screenshots/course-light-es.png" width="900" alt="Vista del curso con la nota estimada, el próximo examen, las actividades sugeridas y el inicio del mapa de temas">
</p>

## Lecciones

Las lecciones de programación pueden mostrar un arreglo indexado, una lista enlazada, una pila, una cola, un árbol o un grafo. Dos nodos con el mismo valor conservan su propia identidad. **Leer como texto** muestra sus índices, extremos o enlaces. Puedes marcar una casilla para preguntar al tutor o guardar el diagrama en PNG. [Ver un árbol de búsqueda](media/screenshots/data-structure-tree-es.png).

Puedes hacer una lección paso a paso (Aula explica, enseña un ejemplo y comprueba que lo has entendido antes de
seguir), explorarla a tu aire o solo leerla. Las matemáticas se componen con KaTeX, también la notación química. Las
lecciones pueden llevar gráficas con controles deslizantes, diagramas con etiquetas para practicar, moléculas en 3D
con su geometría real, simulaciones, mapas, diagramas de flujo y diapositivas. Las imágenes vienen de Wikimedia Commons
con su autor y su licencia, y Aula puede leerte cualquier lección en voz alta con las voces de tu sistema.

Los diagramas de flujo, árboles y mapas conceptuales pueden agrupar nodos en cajas con título. Si la lección revela los
nodos por pasos, la caja aparece con su primer miembro y crece al mostrarse otros. El PNG recoge el paso actual.
[Ver un ejemplo exportado](media/diagram-node-groups.png).

<p align="center">
  <img src="media/screenshots/learn-light-es.png" width="900" alt="Una lección paso a paso: los ángulos de referencia explicados y después una pregunta para pensar antes de seguir leyendo">
</p>

En una lección de geometría, al mover un punto con el deslizador puedes ver cómo cambian la distancia a otro punto y el ángulo entre tres puntos. Al exportar el dibujo se guardan la posición y las medidas que ves.

<p align="center">
  <img src="media/screenshots/point-measurements.png" width="590" alt="El punto B se ha desplazado. La distancia AB mide 84,85 y el ángulo BAC mide 45°.">
</p>

Una simulación de física puede mostrar un dibujo que usa el mismo reloj que sus ecuaciones. En el ejemplo del coche a velocidad constante, cambiar la velocidad o el tiempo desplaza el coche y actualiza la distancia recorrida. [Ver la simulación](media/simulation-drawing-scene.png).

## Práctica

### Intuición

En Herramientas, dibuja cómo cambia la luz, el agua o el área. Compara tu predicción con el modelo matemático en dos escenas, encuentra la mayor diferencia y resuelve la pregunta al revés. Hay cuatro experimentos en acuarela y un espacio para tu propia función.

En la copa cónica, el volumen crece con el cubo de la altura. Al llegar a un octavo del volumen ya has alcanzado la mitad de la altura. Prueba esa relación en sentido inverso.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/landing/intuition-es.jpg">
    <img src="media/landing/intuition-es.gif" width="680" alt="Una recta y una curva de raíz cúbica llenan dos copas en paralelo. Al 20 % del volumen, el modelo alcanza el 58,48 % de la altura.">
  </picture>
</p>

**Dibuja primero.** Pide un reto de predicción en el chat o al tutor. Los cursos pueden incluirlo en una lección. Las gráficas compatibles ofrecen *Dibujar de memoria*. El trazo se queda en la actividad. *Preparar pregunta* en Herramientas crea un borrador editable con una comparación.

**Reconstruye un vídeo de memoria.** Ordena las escenas y vuelve a la primera que hayas colocado en otra posición. También funciona en vídeos anteriores con títulos de escena distintos.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="media/landing/recall-es.jpg">
    <img src="media/landing/recall-es.gif" width="660" alt="El estudiante pone la bombilla antes del panel. Aula señala el segundo paso y vuelve a la escena del panel.">
  </picture>
</p>

### Ejercicios y repaso

Aula corrige ella misma la mayoría de las respuestas, sin preguntar a la IA. Su motor matemático entiende fracciones,
radicales, π y expresiones equivalentes, y hay 16 tipos de respuesta, desde opción múltiple y ecuaciones hasta
etiquetar una figura o ajustar una reacción. Las respuestas abiertas se corrigen con una rúbrica. Cuando cometes un
error típico, Aula lo reconoce y te explica por qué está mal. En los cursos de idiomas cuentan las tildes, así que
*murio* no es *murió*. Lo que fallas va a un cuaderno de errores y vuelve a los 1, 3, 7, 16 y 35 días.

En un ejercicio de química, una cuña sólida en una fórmula estructural apunta hacia el lector y una cuña rayada se aleja. Aula comprueba la configuración del carbono tetraédrico según el orden de la notación SMILES, incluidos los cierres de anillo. Si la proyección es ambigua, el ejercicio sin resolver oculta la notación de origen para que puedas deducir la respuesta. En una lección se muestra la notación original.

Las tarjetas usan repaso espaciado con FSRS. Los simulacros copian la estructura de tu examen real (secciones, puntos,
dificultad), van con cronómetro y terminan con un informe por tema y un botón para practicar lo que fallaste. La
pantalla *Hoy* junta todo lo pendiente de tus cursos en un solo plan, empezando por lo que más sube tu nota.

Una estructura esquelética puede formar parte de un dibujo, una figura etiquetada o una tarjeta. En esta [tarjeta sobre grupos funcionales](examples/functional-group-card.json), el extremo O–H resaltado es la pista. El reverso explica por qué es un grupo hidroxilo.

<table>
  <tr>
    <td width="50%"><img src="media/screenshots/cards-light-es.png" alt="Repasando una tarjeta"></td>
    <td width="50%"><img src="media/screenshots/exam-light-es.png" alt="Un simulacro en marcha: el cronómetro, las preguntas respondidas, la sección y un campo de respuesta con entrada matemática"></td>
  </tr>
</table>

## Hablar con Aula

- **Pregunta al margen.** Si te pierdes en un paso mientras Aula responde, abre un inciso en el chat o el tutor del curso. Ciérralo para descartarlo o guárdalo en una conversación aparte con un enlace al mensaje original.
- **Recupera una explicación.** Busca en los mensajes del chat general, lee lo que se dijo antes y después, salta al mensaje y vuelve a tu borrador. Las conversaciones del tutor se buscan por título.
- **Encuentra tiempo para estudiar.** Prueba «¿Cuándo tengo 45 minutos libres mañana?». Aula consulta la agenda y respeta las horas de silencio. Si hay poco tiempo puede proponerte un hueco más corto. La consulta deja el calendario intacto.
- **Ponte al día en Novedades.** Mira qué requiere tu atención y cómo terminó cada rutina. Cierra el repaso sin marcar los mensajes como leídos. Si pospones un recordatorio, el siguiente aviso de esa misma fecha respeta la pausa.

Puedes hacer hasta seis preguntas por inciso. Si la respuesta es larga, elige un fragmento antes de preguntar. El inciso sirve para aclarar una fórmula o pedir una pista. No usa herramientas. Cada pregunta usa el modelo que elegiste. Si solo admite una petición a la vez, el inciso puede esperar a que termine la respuesta principal. Los incisos que guardes desde el tutor se quedan en ese curso. En el historial del chat puedes ir del original al inciso y volver.

Consulta hasta siete días de agenda. Aula puede mostrarte hasta tres ejemplos y la hora más tarde a la que podrías empezar en cada hueco. Si detecta que falló una fuente del calendario, suspende la sugerencia. Comprueba las horas en las agendas que no hayas conectado.

Prueba «Explícame con un vídeo animado cómo funciona un panel solar». El reproductor de Aula dibuja cada escena en acuarela y muestra su explicación. Pulsa una miniatura para repasar esa parte o usa la barra para recorrer el vídeo en ambos sentidos. **Ver todo** abre el dibujo completo y sus pasos. Las lecciones también admiten estas [animaciones en 2D](VISUALS.md).

El sol del arco se mueve mientras Aula piensa. El reproductor local dibuja ocho fotogramas por segundo. El texto marca el tiempo de lectura de cada escena. Con movimiento reducido, puedes avanzar paso a paso. [Ver la demo completa en español](../README.es.md#aula-en-acción).

Pide una secuencia ilustrada, una gráfica o unas diapositivas y ábrelas en el chat. Aula comprueba los datos y muestra las fórmulas con notación matemática. Puedes practicar ahí mismo y decidir después si guardas las tarjetas o los ejercicios en una lección.

<kbd>Ctrl</kbd>/<kbd>⌘</kbd> <kbd>2</kbd> abre un chat que conoce tus cursos, tu calendario y cómo vas. Dile *tengo un
examen de inglés el lunes a las 10* y se ofrece a añadirlo a tu calendario y a montarte un curso. Ves cada paso según
ocurre, y lo que vaya a cambiar algo espera a que lo apruebes. Puede ponerte cuestionarios y tarjetas en el propio chat,
dibujar gráficas y fórmulas y citar tus materiales (pulsas una cita y el documento se abre en esa página).

Cada ejercicio tiene además un tutor al lado. Ve el ejercicio y tu respuesta, y te da pistas sin soltarte la solución.

<p align="center">
  <img src="media/screenshots/chat-light-es.png" width="900" alt="Un cuestionario rápido dentro del chat con Aula: una pregunta sobre dónde corta una parábola el eje x, respondida y corregida, con su explicación">
</p>

## Todo lo demás

- **Calendario** (<kbd>Ctrl</kbd>/<kbd>⌘</kbd> <kbd>3</kbd>): tus exámenes, las entregas de tu plataforma y tus propios
  eventos en vista de mes, semana o agenda. Escribe los eventos con tus palabras (*laboratorio de física todos los
  martes a las 4 hasta junio*), suscríbete a enlaces de calendario o importa y exporta archivos `.ics`. Cada examen
  tiene un botón *Preparar este examen*.
- **Herramientas** (<kbd>Ctrl</kbd>/<kbd>⌘</kbd> <kbd>5</kbd>): Intuición, calculadora, graficadora, tabla periódica, ayudas de
  química, moléculas en 3D, conversor de unidades, temporizador Pomodoro, estadística, matrices, geometría,
  simulaciones de física y una lista de fórmulas y constantes.
- **Estadísticas**: tiempo de estudio, aciertos, un mapa de constancia de 12 semanas, dominio por tema, tu nota
  estimada a lo largo del tiempo y dieciséis logros.
- **Documentos**: convierte un curso en una guía de estudio, un resumen, una chuleta, tarjetas para imprimir, un examen
  de práctica o diapositivas, en PDF, Word o Markdown. Los PDF y las fotos se abren en un lector donde puedes resaltar,
  tomar notas y preguntar por una página.
- **Plataformas de estudio**: Canvas, Moodle, Blackboard, Google Classroom, Brightspace, Schoology, Microsoft Teams,
  Sakai, itslearning, Open edX o cualquier web de clase. Inicias sesión una vez en el navegador de Aula y se queda
  abierta. Aula solo lee: bloquea todo lo que entregaría un trabajo, empezaría un cuestionario, publicaría, borraría o
  pagaría, y nunca escribe tu contraseña.
- **Aula siempre activa** (opcional): con la ventana cerrada, Aula puede mandarte un resumen por la mañana, mirar tu
  plataforma, recordarte las entregas y escribir un resumen semanal. Todo llega a *Novedades*, y se para hasta el día
  siguiente cuando gasta su presupuesto diario.
- **Tu iPad, tu iPhone y tu Android** (opcional, con Aula en Mac, Windows o Linux): abre Aula desde tus dispositivos mientras tus cursos, tu IA y
  tus datos se quedan en tu ordenador. En iPad y tabletas, la app entera; en móvil, Aula como tu asistente (lo que hizo, lo que
  hay pendiente, el chat y el calendario). Los dispositivos llegan a tu equipo por tu red privada de Tailscale y se vinculan
  una vez con un código. Desde ahí también puedes abrir el navegador de Aula en vivo: iniciar sesión en tu plataforma
  estando fuera de casa, o hacer tú una tarea y pasársela a Aula para que la revise antes de enviarla. Un dispositivo
  vinculado también abre Ajustes con la parte de uso diario (elegir IA, modelo y razonamiento, cargar/descargar modelos en LM Studio,
  apariencia, idioma, *Aula siempre activa*, memoria), y desde el equipo puedes concederle el permiso opcional **Gestionar IA**;
  las plataformas y tus datos siguen gestionándose en el ordenador. Más en [docs/DEVICES.md](DEVICES.md) y [native/android](../native/android/README.md).
- **Aula como servidor** (opcional): Aula sin ventana en un equipo siempre encendido (un servidor en casa, un NAS, un
  contenedor Linux: `ghcr.io/luumlabs/aula-server`), y la usas solo desde tus dispositivos. El primero que vinculas es
  su propietario y lleva desde ahí la IA, las plataformas y los dispositivos. Más en [docs/SERVER.md](SERVER.md).
- **[Memoria de estudio](MEMORY.md#español)** permite consultar qué preferencias, notas de un curso y prioridades
  temporales usaría el tutor. En *Ajustes → Lo que Aula recuerda* puedes editar, pausar, olvidar o exportar.
- **[Webs interactivas](LABS.md#build-an-offline-website)** combinan hasta seis actividades. Mezcla experimentos,
  ilustraciones y preguntas. Guarda un HTML o un proyecto ZIP para estudiar sin conexión.
- **[Acceso para centros y familias](SERVER.md#provisioning-libraries-with-a-shared-sign-in-address)** permite
  preparar una biblioteca independiente por estudiante con un portal OIDC común. En el móvil se abre en el navegador.
- **Buscar**: <kbd>Ctrl</kbd>/<kbd>⌘</kbd> <kbd>K</kbd> encuentra pantallas, cursos y herramientas, y cualquier cosa
  dentro de tus cursos.

La interfaz está en español e inglés. En la rama principal, el selector de idioma del curso ofrece 13 idiomas, incluido
*Tiếng Việt*. Elígelo al crear un curso para estudiar en vietnamita un libro escrito en inglés o en vietnamita. El tutor
puede incluir el término académico inglés entre paréntesis la primera vez que aparece.

Aula tiene modo claro y oscuro, y las animaciones respetan el ajuste de *reducir movimiento* de tu sistema.

<table>
  <tr>
    <td width="50%"><img src="media/screenshots/calendar-light-es.png" alt="El calendario en vista de mes"></td>
    <td width="50%"><img src="media/screenshots/stats-dark-es.png" alt="Estadísticas en modo oscuro: cifras de resumen, el mapa de constancia, minutos por día de la semana y aciertos por tema"></td>
  </tr>
  <tr>
    <td width="50%"><img src="media/screenshots/tools-light-es.png" alt="Herramientas de estudio, entre ellas la graficadora, Intuición y las simulaciones de física"></td>
    <td width="50%"><img src="media/screenshots/inbox-light-es.png" alt="Novedades: una tarea nueva encontrada en la plataforma, un aviso de entrega y el resumen de la mañana"></td>
  </tr>
</table>

<details>
<summary><b>Atajos de teclado</b></summary>

<kbd>Ctrl</kbd> en Windows y Linux, <kbd>⌘</kbd> en macOS.

| Atajo | Qué hace |
| --- | --- |
| <kbd>⌘</kbd> <kbd>K</kbd> | Buscar |
| <kbd>⌘</kbd> <kbd>N</kbd> · <kbd>⌘</kbd> <kbd>O</kbd> | Curso nuevo · Importar un curso (`.aulapack`) |
| <kbd>⌘</kbd> <kbd>1</kbd> … <kbd>7</kbd> | Hoy · Aula · Calendario · Estadísticas · Herramientas · Documentos · Novedades |
| <kbd>⌘</kbd> <kbd>J</kbd> | Preguntar a Aula |
| <kbd>⌘</kbd> <kbd>,</kbd> | Ajustes |
| <kbd>⌘</kbd> <kbd>[</kbd> / <kbd>]</kbd> (macOS) · <kbd>Alt</kbd> <kbd>←</kbd> / <kbd>→</kbd> (Windows, Linux) | Atrás · Adelante |
| <kbd>⌘</kbd> <kbd>⌃</kbd> <kbd>S</kbd> (macOS) · <kbd>Ctrl</kbd> <kbd>\\</kbd> (Windows, Linux) | Mostrar u ocultar la barra lateral |
| Ejercicios | <kbd>Intro</kbd> comprobar · <kbd>A</kbd>–<kbd>Z</kbd> o <kbd>1</kbd>–<kbd>9</kbd> elegir una opción · <kbd>⇧</kbd> <kbd>Intro</kbd> nueva línea en una respuesta corta · <kbd>⌘</kbd> <kbd>Intro</kbd> entregar una respuesta abierta |
| Tarjetas | <kbd>Espacio</kbd> girar · <kbd>1</kbd>–<kbd>4</kbd> valorar · <kbd>H</kbd> pista · <kbd>⌘</kbd> <kbd>Z</kbd> deshacer |
| Simulacro | <kbd>Alt</kbd> <kbd>←</kbd> / <kbd>→</kbd> anterior / siguiente · <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>L</kbd> marcar |
| Lector de documentos | <kbd>⌘</kbd> <kbd>F</kbd> buscar · <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>H</kbd> resaltar la selección · <kbd>⌘</kbd> <kbd>+</kbd> / <kbd>−</kbd> zoom · <kbd>⌘</kbd> <kbd>0</kbd> ajustar al ancho · <kbd>←</kbd> / <kbd>→</kbd> o <kbd>RePág</kbd> / <kbd>AvPág</kbd> cambiar de página · <kbd>Esc</kbd> quitar la selección |
| Chat | <kbd>Intro</kbd> enviar · <kbd>⇧</kbd> <kbd>Intro</kbd> nueva línea |
</details>

## Tu IA en detalle

Aula necesita un modelo de IA para escribir tus cursos y para hablar contigo. Elige sola el mejor que encuentra, y
puedes cambiarlo cuando quieras en *Ajustes → Tu IA*. Sin IA puedes seguir estudiando los cursos de ejemplo y los que
ya tengas.

| Opción | Qué necesitas | Notas |
| --- | --- | --- |
| Suscripción a Claude (Pro o Max) | La herramienta oficial `claude`, con la sesión iniciada | Sin clave de API y sin coste extra. |
| Suscripción a ChatGPT (Plus o Pro) | *Conectar con ChatGPT* en Aula | Usa Codex, la herramienta oficial de OpenAI. Aula puede descargarlo por ti y comprueba su SHA-256. |
| Un modelo en tu ordenador | Nada. Aula mira cuánta RAM tiene tu ordenador y te sugiere un modelo que quepa | Un clic descarga el servidor oficial de `llama.cpp` y un modelo verificado (desde 1 GB hasta decenas de GB, según tu ordenador). Después es gratis y funciona sin conexión. También detecta Ollama y LM Studio, con panel integrado para controlar LM Studio (cargar/descargar modelos, perfiles de contexto, puerto personalizado y descarga de modelos). |
| Una clave de API | Una clave de Anthropic, OpenAI, Google Gemini, OpenRouter, DeepSeek, Mistral, Groq, xAI, Xiaomi MiMo, OpenCode Zen o cualquier servicio compatible con OpenAI | Pagas directamente al proveedor. Aula te enseña lo que llevas gastado y puede pararse en un límite diario. Las claves se cifran con el llavero del sistema. |

### Elegir un modelo local

En la edición de GitHub abre **Ajustes → Tu IA → Gestionar modelos locales de Aula**. Si accedes desde otro dispositivo, las cifras corresponden al ordenador que ejecuta Aula. La edición de la Mac App Store se conecta a servidores locales que ya estén en marcha.

Busca **Qwen3.5 9B** y pulsa **Comparar las 5 variantes**. Cada variante guarda los pesos del mismo modelo con distinta precisión. Qwen3.5 4B y Gemma 4 12B ofrecen las mismas opciones.

| Preferencia | Cuándo elegirla |
| --- | --- |
| Equilibrado | Empieza aquí para crear cursos. Da prioridad a las herramientas, el margen de memoria y los modelos adecuados que ya tienes. |
| Ligero | Si quieres dejar memoria libre para otras aplicaciones. |
| Precisión | Si quieres conservar más detalle en los pesos. Una variante menos comprimida ocupa más y puede generar texto más despacio. |

Aula mide las descargas en GB y estima la memoria en GiB. En Apple Silicon usa el límite recomendado por Metal cuando puede leerlo. En Windows y Linux x64 comprueba si puede usar Vulkan y calcula el contexto con la memoria de la gráfica. Si el modelo solo cabe en la RAM, verás una advertencia de CPU. Las cifras de velocidad son estimaciones y pueden variar con los controladores y las aplicaciones abiertas.

**Descargar y usar** instala el motor y comprueba los archivos del modelo. Al cancelar se conserva el progreso para reanudar la descarga. Puedes ver los modelos que no caben con el buscador. Si usas LM Studio, comprueba la cuantización propuesta y confirma el contexto al cargarlo. Los tamaños de los paquetes de Ollama pueden cambiar con la etiqueta.

### Qwen4-35B-A3B

Aula admite [Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) desde la
[versión 0.2.12](release-notes/0.2.12.md). En **Ajustes → Tu IA → Gestionar modelos locales de Aula** verás
las descargas que caben en tu equipo. Elige una. Todas incluyen los archivos para procesar imágenes.

| GGUF | Descarga total | Cuándo elegirla |
| --- | ---: | --- |
| Q2_K | 28,5 GB | Para descargar menos datos |
| Q4_K_M | 37,0 GB | Para equilibrar tamaño y precisión |
| Q6_K | 52,2 GB | Para obtener más precisión |
| Q8_0 | 60,9 GB | Para usar la máxima precisión del catálogo |

**El espacio en disco y la memoria de trabajo son distintos.** La tabla muestra las descargas en GB decimales.
El motor y el contexto de la conversación también consumen memoria. Aula comprueba ambos recursos y puede recomendar
un modelo más pequeño. En iPhone, iPad y Android, el modelo se ejecuta en el [equipo anfitrión](DEVICES.md).

- **Motor integrado.** Pulsa **Descargar y usar**. Aula instala `llama.cpp` y verifica cada archivo con el SHA-256
  del [catálogo](../src/main/services/local-ai/catalog.ts). Mantén la conexión durante la instalación.
- **Ollama.** Para Qwen4, Aula requiere la versión 0.40.21 o posterior. En la fila Q4_K_M puedes elegir **Descargar y usar con Ollama**.
- **LM Studio.** Carga el modelo en LM Studio y selecciónalo en **Ajustes → Tu IA**. Comprueba el contexto de la instancia cargada.

Para probarlo sin conexión, desactiva la búsqueda web, abre un PDF local y pide dos preguntas de práctica.
Contrasta las respuestas con la página. [Ver los ajustes de IA local en el vídeo](https://luumlabs.github.io/aula/es.html#local).

### Otras opciones de IA

**LM Studio con una GPU modesta.** Abre *Ajustes → Tu IA → LM Studio → Gestionar modelos y puerto*. Activa *Peticiones más pequeñas* para que Aula use una ventana de trabajo de hasta 8.192 tokens, o *Una petición a la vez* para que los cursos y los chats se repartan la GPU. Puedes activar cada ajuste por separado. Si ya tienes un modelo cargado, Aula lee el contexto de la instancia. Al volver a cargarlo, el perfil *Poca memoria* también reduce la memoria que reserva el modelo.
Al crear un curso con una ventana pequeña, la IA puede consultar el encargo completo, la lista de fuentes y las instrucciones de las herramientas en páginas cortas. Planificar y redactar puede funcionar con 4.096 tokens. Ampliar un curso o habilitar varias herramientas de investigación a la vez puede requerir 8.192 o más. Si el contexto no da para las herramientas de una tarea y su respuesta, Aula te pide que lo aumentes antes de enviar la petición.

**Usar una GPU alquilada.** Abre *Ajustes → Tu IA → GPU alquilada · VRAMfarm → Ver ofertas de GPU* para consultar los servidores disponibles, la VRAM por tarjeta y los precios por hora. Elige cuánto tiempo vas a estudiar para estimar el coste inicial del servidor completo. VRAMfarm cobra por minuto a partir del arranque, con un mínimo de 15 minutos. El tráfico y el disco adicional pueden costar más. Sigue estos pasos para conectar una instancia Chat.

1. En el [panel de VRAMfarm](https://vramfarm.com/en/dashboard/), verifica el correo y añade tu clave pública SSH. Revisa el precio final y comprueba que el saldo cubra una hora de todos tus servidores. Inicia una instancia Chat y espera a que termine la descarga del modelo. Puedes usar el túnel sin token de API.
2. En el ordenador donde corre Aula, usa el usuario, el servidor y el puerto SSH que indique la instancia. Con OpenSSH, el comando es `ssh -o ExitOnForwardFailure=yes -N -L 127.0.0.1:19434:127.0.0.1:11434 -p PUERTO USUARIO@SERVIDOR`. Sustituye esos tres valores y deja abierta la terminal. Para la pasarela habitual de Chat, *Gestionar mis instancias → Preparar túnel* completa el comando por ti. Comprueba el puerto con el panel antes de ejecutarlo.
3. En *GPU alquilada*, introduce el puerto local `19434`, busca los modelos por el túnel y selecciona el que quieras usar. Para vLLM, reenvía el puerto de la instancia que sirve la API compatible con OpenAI. El enlace privado de VRAMfarm contiene una credencial. Con otros proveedores que ofrecen una URL de inferencia HTTPS y una clave por separado, usa *Otro servicio compatible con OpenAI*.
4. Si usas Ollama, elige *Consultar memoria de Ollama* para ver la cuantización del modelo instalado y, si el servidor los indica, el contexto y la VRAM en uso. Puedes confirmar la precarga durante cinco minutos con el contexto que elijas o liberar la memoria. Las siguientes peticiones pueden cambiar el contexto o volver a cargar el modelo. El alquiler sigue en marcha. [Gestión de memoria en Ollama](https://docs.ollama.com/faq#how-do-i-keep-a-model-loaded-in-memory-or-make-it-unload-immediately)
5. Al terminar, detén la instancia en el panel del proveedor o desde *Gestionar mis instancias* en Aula de escritorio y cierra el túnel. El proveedor recibe el material del curso incluido en las peticiones y factura mientras la instancia esté en marcha, incluso en reposo. El tope diario de API de Aula no detiene el alquiler. [Documentación de conexión y facturación de VRAMfarm](https://vramfarm.com/en/docs/api/)

**Consultar o detener un alquiler desde el escritorio.** Crea un token en *Ajustes → Tokens de API* del panel de VRAMfarm. Permite alquilar y detener servidores, así que mantenlo en privado. En *GPU alquilada → Gestionar mis instancias*, pega el token para comprobar la configuración de la cuenta, el saldo, los identificadores, los estados y los cargos, incluso tras un corte de conexión. El token permanece en memoria hasta salir de esta sección. Revócalo desde el panel cuando termines. La contratación se hace en el panel porque la API puede sustituir la máquina solicitada. Los dispositivos enlazados carecen de acceso a la cuenta.

Guarda tus archivos antes de elegir *Detener* para el identificador correspondiente. Confirma la parada en la ventana del escritorio. Aula vuelve a consultar ese identificador aunque se pierda la respuesta. Solo el estado `stopped` del proveedor confirma que ha terminado el cobro por tiempo de uso. Si no hay confirmación, comprueba el panel de inmediato. Actualiza la lista para ver el saldo y los cargos de tráfico más recientes. Cerrar Aula u olvidar el token deja el alquiler en marcha.

**Encontrar GPU para un modelo.** En la lista de ofertas, elige una cuantización GGUF del catálogo de Aula y el tamaño del contexto. Aula cuenta todos los archivos de pesos, el proyector de visión si existe, una estimación de la caché KV en FP16 para una petición y memoria para el motor y el controlador. Compara el resultado con la VRAM anunciada por tarjeta, tomando 1 GB como mil millones de bytes. Entre los servidores disponibles que cumplen, destaca el de menor precio inicial por hora. Puedes fijar un precio máximo. Comprueba que el motor del proveedor admita la cuantización y el contexto antes de alquilar. [Opciones de contexto y caché de llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md)

OpenCode también funciona, si está instalado y con la sesión iniciada.

<p align="center">
  <img src="media/screenshots/settings-light-es.png" width="900" alt="Ajustes de la IA con opciones de modelo y conexión">
</p>

## El corto original de Aula

*Nueve días.* Un corto de animación sobre Aula, pintado con código: de noche, un estudiante con bufanda roja camina
entre hojas que vuelan hacia un gran arco encendido. [Míralo](https://github.com/luumlabs/aula/releases/download/v0.1.0/Aula-film-web.mp4)
(1:50, vídeo de 26 MB, rótulos en inglés).

<!-- Para quien mantiene Aula: para un reproductor en la página, suelta aquí un corte del corto de 10 MB como mucho con
     el editor web de GitHub (antes comprueba que el correo de tus commits es la dirección noreply: GitHub → Settings →
     Emails). Deja la URL del adjunto sola en su línea: GitHub la convierte en un reproductor que también funciona para
     quien no ha iniciado sesión. -->
