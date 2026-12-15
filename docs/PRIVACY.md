# Privacy policy · Política de privacidad

*Aula, by Luum Labs. Last updated: 14 December 2026.*

**English** · [Español](#español)

Aula is a study app that runs on your own computer. There is no Aula account and no Aula server: Luum Labs does not
receive, store or sell any of your data, shows no ads and uses no analytics or tracking, in the desktop app or in the
iPhone and iPad app.

## Aula for Mac, Windows and Linux

The Mac App Store edition stores its files inside the macOS app container. The App Store handles updates. This edition does not download AI executables. Before sending study material to an external AI, Aula shows the recipients and asks for permission. If you enable device access, Tailscale handles your network identity and device registration as described below.

- **Where your data lives.** Your courses, progress, calendar, chats, documents, notes and memory are files on your
  computer (`~/Library/Application Support/Aula` on macOS, `%APPDATA%\Aula` on Windows, `~/.config/Aula` on Linux). You
  can study offline, export everything or delete everything from *Settings → Privacy and data*.
- **Chat search and side questions.** History searches and the Inbox recap run on the computer hosting your library.
  Asking on the side sends the displayed passage, your question and recent turns of that exchange to your selected
  model. Aula does not attach the original files, run tools or add a temporary exchange to study memory. Closing
  discards it. The host expires abandoned exchanges after 30 minutes without a question. Saving creates a chat
  with the questions, replies and a link to the original. Your model provider's own retention policy still applies.
- **Study memory.** The computer running your library selects notes for chat and tutoring. A paired device sends
  preview questions to that computer. Preview does not contact an AI model. Chat and tutoring may send selected notes
  to your chosen model. Course creation uses relevant preferences, goals and practice history only if you turn on
  *Personalize course creation*. It excludes temporary priorities and notes marked sensitive. Expired notes leave
  active use. Use *Forget* to delete an individual note. Deleting a note does not edit your original chat or course.
- **What leaves your computer, and only when it is needed:**
  - what the AI needs for each task goes to the AI provider **you** chose and configured (nothing does with a local
    model). That provider's own privacy policy applies to it;
  - when you choose *Show GPU offers*, Aula asks VRAMfarm for its public catalog. VRAMfarm receives the connection’s IP
    address. A later inference request through a rental tunnel sends its prompts and included course material to your rented server.
  - *Manage my instances* in Aula Desktop optionally uses a VRAMfarm API token to check your balance, account readiness,
    instance IDs, states and charges. Stopping an instance requires a separate confirmation. Aula keeps the token in memory
    while this section is open and sends it only to VRAMfarm’s management API. No token goes to a model or paired device.
    Checking or changing Ollama memory through your tunnel uses the model name and, for a preload, your chosen context size.
  - With web search on, the globe in chat sends the terms you submit to Exa, or to YouTube for video searches.
    You can select DuckDuckGo instead. The search box starts empty and keeps your chat draft separate.
    AI searches use DuckDuckGo unless you enable *Use Exa and YouTube with AI* in *Privacy and data*.
    Reading a page or captions contacts the source site. Wikipedia may receive a query for reference searches
    or if a general web search fails. Your chosen AI provider receives any links you send in chat.
  - pictures come from Wikimedia Commons; the pages of your study platform come from that platform;
  - calendar links you subscribe to and links you add as course materials are fetched from those sites;
  - downloads you ask for (a local AI model, language data for reading photos) come from GitHub, Hugging Face or the
    jsDelivr CDN;
  - outside the Mac App Store, the update check asks GitHub for the latest version without sending any identifier (GitHub sees your IP address,
    as with any download).
- **Keys and sessions.** API keys, study-platform sessions and private calendar links are encrypted with your system's
  keychain and never leave the app's main process.

## Browser sign-in to a personal Aula server

If your administrator enables OIDC, the browser connects to the identity provider they configured (for example, Pocket ID)
to sign in. That provider sees your sign-in and IP address. Aula sends the client ID, callback URL, and login protocol
parameters. Course materials and AI provider credentials stay out of that exchange. The server stores the configured
issuer and account ID with its library. Your browser receives an HTTPS-only session cookie and its Aula device pairing.
Signing out of Aula ends that browser session and its live connections.
An optional sign-in directory stores the assigned account IDs and their library addresses. It verifies your identity
and directs your browser to your library, which signs you in separately.
On Android, iPhone and iPad, **Open server with OIDC** keeps sign-in and study in the system browser.
The app can remember the HTTPS address if you choose. Uncheck the option and open the server again to clear it.
Closing the browser tab or signing out of Tailscale does not sign you out of your browser session.

## Aula for iPhone, iPad and Android

The app is a window to the Aula on your own computer (Mac, Windows or Linux) or server. It has no content of its own except an example course for the demo.

- **No account in the app, and nothing reaches Luum Labs.** The app itself does not ask for your name or email (only
  Tailscale's sign-in does, below), has no ads, analytics or tracking, and sends nothing to Luum Labs.
- **How it reaches your Mac, and what Tailscale keeps.** The app carries Tailscale's open-source component
  (TailscaleKit). You sign in to **your** Tailscale account (a third party, with its own
  [privacy policy](https://tailscale.com/privacy-policy)), on Tailscale's own page shown inside the app. Tailscale's
  sign-in sees the email address of the account you choose (Apple, Google, Microsoft, GitHub…) and keeps it with your
  Tailscale account; the app does not read it. To connect this device, Tailscale's coordination service adds it to
  your private network and keeps, while the device is in it, your Tailscale user and this device's identity: its name
  (`aula-iphone` or `aula-ipad`), its keys, its operating system and version, and its network addresses. This is the
  *Email Address*, *User ID* and *Device ID* of the app's App Store privacy label: linked to you, used only to make
  the connection work, never for tracking or advertising. What you study travels between your device and your Mac
  encrypted end to end (WireGuard) and is not readable by Tailscale or by Luum Labs. The component's log uploads to
  Tailscale are turned off.
- **What is stored on the device.** The Tailscale sign-in of this app, which Aula it opens and the link with your Mac
  (made once with a 6-digit code). Your courses stay on the Mac. To decide whether *Settings → About* shows the
  optional link to donate, the app asks the App Store on the device which country's store it uses; that answer is not
  saved or sent anywhere.
- **Third parties.** Luum Labs shares no data with anyone. In addition to the optional identity provider above, the app uses
  Tailscale, to connect this device to your Mac (above), and the AI provider you chose in Aula on your Mac,
  which gets what the AI needs for each task **from your Mac**, never from this app (the questions and materials you
  send from the device go to your Mac first). Each one handles that data under its own privacy policy, with the same
  or equal protection as this policy. Before the first question, answer or material sent from this device, the app
  shows which AI provider your Mac will send it to and sends nothing unless you continue; your Mac remembers it for this
  device and asks again if the provider changes (removing the device in *Settings → Aula on your devices* forgets it).
- **Removing it, or changing your mind.** *Sign out of Tailscale*, on the app's connect screens (on a connected
  device, *Settings → Open another Aula* takes you there), signs this device out of your network and deletes its
  Tailscale state and what the interface saved on the device; deleting the app deletes everything it stored. To remove
  the device from your network for good, delete it in Tailscale's admin console (*Machines*); to delete your Tailscale
  account, follow [Tailscale's instructions](https://tailscale.com/docs/account/delete-tailnet), also linked from
  *Sign out of Tailscale* in the app. You can turn off the camera, microphone or local network at any time in
  the system's *Settings → Aula*, and change or remove your AI provider in Aula on your Mac (or use a model that runs
  on the Mac itself).
- **Permissions, only when you use them.** The camera, to photograph your notes or the whiteboard as course material;
  the microphone, to record a class as course material; the local network, to reach your Mac directly when both are on
  the same network. Photos and recordings go to your Mac, nowhere else.
- **The demo** (*Try it with an example course*) runs entirely inside the app: nothing leaves the device and nothing is
  saved.

## Children

Luum Labs does not collect personal data from anyone, including children. On iPhone and iPad, Tailscale keeps what is
described above under the Tailscale account the student signs in with.

## Changes and contact

Changes to this policy are published in this file, with their date. Questions: <luumlabs@proton.me> or
<https://github.com/luumlabs/aula/issues> (more in [Support](SUPPORT.md)).

---

## Español

Aula es una app de estudio que funciona en tu propio ordenador. No hay cuenta de Aula ni servidor de Aula: Luum Labs
no recibe, guarda ni vende ningún dato tuyo, no muestra anuncios y no usa analíticas ni rastreo, ni en la app de
escritorio ni en la de iPhone y iPad.

### Aula para Mac, Windows y Linux

La edición de la Mac App Store guarda sus archivos en el contenedor de macOS. La tienda gestiona las actualizaciones. Esta edición no descarga ejecutables de IA. Antes de enviar material de estudio a una IA externa, Aula te muestra los destinatarios y pide permiso. Si activas el acceso desde otros dispositivos, Tailscale gestiona tu identidad en la red y el registro del dispositivo, como se explica más abajo.

- **Dónde están tus datos.** Tus cursos, progreso, calendario, conversaciones, documentos, notas y memoria son archivos
  en tu ordenador (`~/Library/Application Support/Aula` en macOS, `%APPDATA%\Aula` en Windows, `~/.config/Aula` en
  Linux). Puedes estudiar sin conexión, exportarlo todo o borrarlo todo desde *Ajustes → Privacidad y datos*.
- **Historial y preguntas al margen.** Las búsquedas del historial y el repaso de Novedades se calculan en el equipo
  que aloja la biblioteca. Al preguntar al margen, el modelo elegido recibe el fragmento mostrado, tu pregunta y los
  intercambios recientes del inciso. Aula no adjunta los archivos originales, ejecuta herramientas ni añade el inciso
  temporal a la memoria de estudio. Al cerrar se descarta. El equipo elimina los incisos abandonados tras 30 minutos
  sin preguntas. Si lo guardas, se crea un chat con las preguntas, respuestas y un enlace al original. Se aplica la
  política de conservación de datos de tu proveedor de IA.
- **Memoria de estudio.** El equipo que aloja tu biblioteca selecciona los recuerdos. Si pruebas una pregunta desde
  un dispositivo enlazado, ese equipo recibe la consulta. La vista previa no contacta con ningún modelo. El chat y
  el tutor pueden enviar los recuerdos seleccionados al modelo que elegiste. La creación de cursos solo utiliza
  preferencias, objetivos y progreso relevantes si activas *Personalizar la creación de cursos*. Excluye prioridades
  temporales y notas marcadas como sensibles. Una nota caducada deja de usarse. *Olvidar* elimina la nota y conserva
  la conversación o el curso originales.
- **Qué sale de tu ordenador, y solo cuando hace falta:**
  - lo que la IA necesita para cada tarea va al proveedor de IA que **tú** elegiste y configuraste (con un modelo
    local no sale nada). A eso se le aplica la política de privacidad de ese proveedor;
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
  - las imágenes vienen de Wikimedia Commons; las páginas de tu plataforma de estudio, de esa plataforma;
  - los calendarios a los que te suscribes y los enlaces que añades como material se piden a esos sitios;
  - las descargas que pides (un modelo de IA local, los datos de idioma para leer fotos) vienen de GitHub, Hugging
    Face o la CDN jsDelivr;
  - fuera de la Mac App Store, la comprobación de actualizaciones pregunta a GitHub por la última versión sin enviar ningún identificador
    (GitHub ve tu dirección IP, como en cualquier descarga).
- **Claves y sesiones.** Las claves de API, las sesiones de tus plataformas y los enlaces privados de calendario se
  cifran con el llavero del sistema y nunca salen del proceso principal de la app.

### Acceso desde el navegador a un servidor personal de Aula

Si el administrador habilita OIDC, el navegador se conecta al proveedor de identidad que ha configurado (por ejemplo,
Pocket ID) para iniciar sesión. Ese proveedor ve tu acceso y tu dirección IP. Aula envía el identificador de cliente,
la dirección de retorno y los parámetros del protocolo. Los materiales del curso y las claves de la IA quedan fuera de
ese intercambio. El servidor guarda junto a la biblioteca el emisor y el identificador de la cuenta asignada. El
navegador recibe una cookie de sesión para HTTPS y su vinculación como dispositivo de Aula. Al cerrar sesión en Aula,
se cierran la sesión de ese navegador y sus conexiones en directo.
El directorio de acceso opcional guarda los identificadores de las cuentas asignadas y las direcciones de sus bibliotecas.
Comprueba tu identidad y te dirige a tu biblioteca, que solicita su propio inicio de sesión.
En Android, iPhone y iPad, **Abrir servidor con OIDC** mantiene el inicio de sesión y el estudio en el navegador del sistema.
La app puede recordar la dirección HTTPS si lo eliges. Desmarca la opción y vuelve a abrir el servidor para borrarla.
Cerrar la pestaña o cerrar la sesión de Tailscale deja activa la sesión del navegador.

### Aula para iPhone, iPad y Android

La app es la ventana a la Aula de tu propio ordenador (Mac, Windows o Linux) o servidor. No tiene contenido propio salvo un curso de ejemplo para la
demostración.

- **Sin cuenta en la app, y nada llega a Luum Labs.** La app en sí no pide tu nombre ni tu correo (solo lo pide el
  inicio de sesión de Tailscale, abajo), no tiene anuncios, analíticas ni rastreo, y no envía nada a Luum Labs.
- **Cómo llega a tu Mac, y qué guarda Tailscale.** La app lleva el componente de código abierto de Tailscale
  (TailscaleKit). Inicias sesión en **tu** cuenta de Tailscale (un tercero, con su propia
  [política de privacidad](https://tailscale.com/privacy-policy)), en la página de Tailscale, que se abre dentro de la
  app. El inicio de sesión de Tailscale ve el correo de la cuenta que eliges (Apple, Google, Microsoft, GitHub…) y lo
  guarda con tu cuenta de Tailscale; la app no lo lee. Para conectar este dispositivo, el servicio de coordinación de
  Tailscale lo añade a tu red privada y guarda, mientras el dispositivo esté en ella, tu usuario de Tailscale y la
  identidad del dispositivo: su nombre (`aula-iphone` o `aula-ipad`), sus claves, su sistema y versión, y sus
  direcciones de red. Es el *Email Address*, el *User ID* y el *Device ID* de la etiqueta de privacidad de la app en
  el App Store: vinculados a ti, solo para que la conexión funcione, nunca para rastrear ni para publicidad. Lo que
  estudias viaja entre tu dispositivo y tu Mac cifrado de extremo a extremo (WireGuard) y no lo pueden leer ni
  Tailscale ni Luum Labs. El envío de registros del componente a Tailscale está desactivado.
- **Qué se guarda en el dispositivo.** El inicio de sesión de Tailscale de esta app, qué Aula abre y el vínculo con tu
  Mac (hecho una vez con un código de 6 cifras). Tus cursos se quedan en el Mac. Para saber si *Ajustes → Acerca de*
  enseña el enlace opcional para donar, la app pregunta en el dispositivo al App Store de qué país es su tienda; esa
  respuesta no se guarda ni se envía a ninguna parte.
- **Terceros.** Luum Labs no comparte datos con nadie. Además del proveedor de identidad opcional mencionado arriba,
  la app usa Tailscale, para conectar este dispositivo con tu Mac (arriba), y el proveedor de IA que elegiste en
  Aula en tu Mac, que recibe lo que la IA necesita para cada tarea **desde tu Mac**, nunca desde esta app (las
  preguntas y los materiales que mandas desde el dispositivo van primero a tu Mac). Cada uno trata esos datos con su
  propia política de privacidad, con una protección igual o equivalente a la de esta política. Antes de la primera
  pregunta, respuesta o material que mandes desde este dispositivo, la app te dice a qué proveedor de IA lo mandará tu
  Mac y no manda nada si no continúas; tu Mac lo recuerda para este dispositivo y te lo vuelve a preguntar si cambia el
  proveedor (al quitar el dispositivo en *Ajustes → Aula en tus dispositivos* se olvida).
- **Quitarlo, o cambiar de opinión.** *Cerrar sesión de Tailscale*, en las pantallas de conexión de la app (con el
  dispositivo conectado, *Ajustes → Abrir otra Aula* te lleva a ellas), saca este dispositivo de tu red y borra su
  estado de Tailscale y lo que la interfaz guardó en el dispositivo; al borrar la app se borra todo lo que guardó. Para
  quitar el dispositivo de tu red del todo, bórralo en el panel de administración de Tailscale (*Machines*); para
  borrar tu cuenta de Tailscale, sigue [las instrucciones de Tailscale](https://tailscale.com/docs/account/delete-tailnet),
  que también enlaza *Cerrar sesión de Tailscale* en la app. Puedes apagar la cámara, el micrófono o la red
  local cuando quieras en *Ajustes → Aula* del sistema, y cambiar o quitar tu proveedor de IA en Aula en tu Mac (o
  usar un modelo que funciona en el propio Mac).
- **Permisos, solo cuando los usas.** La cámara, para fotografiar tus apuntes o la pizarra como material del curso; el
  micrófono, para grabar una clase como material del curso; la red local, para llegar a tu Mac directamente cuando
  los dos están en la misma red. Las fotos y grabaciones van a tu Mac, a ningún otro sitio.
- **La demostración** (*Probar con un curso de ejemplo*) funciona entera dentro de la app: nada sale del dispositivo
  y nada se guarda.

### Menores

Luum Labs no recoge datos personales de nadie, tampoco de menores. En iPhone y iPad, Tailscale guarda lo que se
explica arriba, con la cuenta de Tailscale con la que inicia sesión el estudiante.

### Cambios y contacto

Los cambios de esta política se publican en este archivo, con su fecha. Dudas: <luumlabs@proton.me> o
<https://github.com/luumlabs/aula/issues> (más en [Soporte](SUPPORT.md#español)).
