# Galería del App Store para iPhone, iPad y Mac

## Aula en movimiento

Una grabación de 27 segundos y siete capturas por galería, en español e inglés. El recorrido sigue la energía del sol hasta una bombilla, reordena escenas de memoria, dibuja el nivel del agua en una copa y comprueba una respuesta en el chat. Termina en el plan de hoy. El audio es una pieza original de piano.

Desde la raíz en macOS, con las dependencias instaladas y la aplicación compilada mediante `npm run build`, ejecuta estos pasos. Se pueden repetir para un dispositivo y un idioma.

```sh
set -e
M=docs/app-store/media/gallery
D=scripts/dev/appstore
mkdir -p "$M"
swiftc -O -suppress-warnings "$D/app-preview.swift" -o "$M/assemble"
swiftc -O -suppress-warnings "$D/preview-probe.swift" -o "$M/probe"
node "$D/preview-music.mjs" render "$M/preview-27s.wav"

for language in es en; do
  for device in iphone ipad mac; do
    name="$device-$language"
    node "$D/capture.mjs" "$M/raw" "$language" "$device"
    node "$D/gallery.mjs" "$M" "$name"
    movie="$M/final/$name/Aula-$name.mp4"
    "$M/assemble" "$M/$name.json" "$movie"
    "$M/probe" "$movie" "$device" --duration 27 --sheet "$M/$name.jpg" --stills 6.267 --stills-dir "$M/posters/$name"
    node "$D/preview-music.mjs" measure "$movie"
  done
done
```

- `capture.mjs` usa el cliente compilado en un perfil temporal, el curso de demostración y respuestas de prueba. Las vistas móviles se vinculan al servidor de ese perfil. La grabación de soporte para App Review y los cursos de los usuarios quedan fuera de esta ruta.
- `gallery.mjs` compone los JPEG y las capas del vídeo con la acuarela, la tipografía y el pincel de Aula. Para localizar cada toque compara los fotogramas que preceden y siguen a la elección. La posición de las opciones puede cambiar.
- El montaje acepta tanto películas como secuencias de capturas. Cada toma con `strip` define los fotogramas, el recorte, el espacio reservado en la composición y el movimiento del arco, el trazo y los toques. Todo se guarda en la carpeta indicada, excluida de Git en el ejemplo.
- Revisa las hojas de contacto, el texto dentro de cada recorte y el sonido. Las capturas quedan en `final` con un segundo tamaño de iPhone en `compact`. Para la portada, el fotograma `00:00:06:08` muestra la bombilla encendida a 30 fps. Verifica el fotograma de nuevo después de la transcodificación.
- En iPhone e iPad, la IA requiere un ordenador vinculado. La mención de Qwen4-35B-A3B en Mac corresponde a la conexión con un servidor compatible, por ejemplo LM Studio. La captura usa una conversación de muestra.

## Montaje alternativo con tomas del simulador

Las capturas y la vista previa (App Preview) de Aula para iPhone y iPad, sin ffmpeg ni dependencias nuevas: Electron y
Playwright pintan el arte, AVFoundation monta y codifica, y la música sale del sintetizador de `scripts/video/audio`.
Todo lo que producen va a `docs/app-store/media/`, que git ignora.

| Archivo | Qué hace |
|---|---|
| `store-copy.mjs` | Los textos (en y es) y las medidas: titulares de las 7 capturas (y dónde se parten a mano), el encuadre de cada captura que no va entera, ranuras, rótulos y tiempos del guion de 27 s |
| `store-art.mjs` + `store-art.html` | `shots`: las capturas compuestas (1320×2868, 1206×2622, 2752×2064, JPEG sin alfa). `video`: la franja, los rótulos, «Sequence shortened», los toques y la cartela en PNG a tamaño de fotograma, y el EDL |
| `preview-music.mjs` | `render`: el piano original de 27 s a −18 LUFS y ≤ −1,5 dBTP. `measure`: sonoridad y picos de un WAV o del AAC de un MP4 |
| `app-preview.swift` | EDL → MP4: tomas colocadas con `at`, fundidos (`dissolveIn`), rótulos, 30 fps constantes, H.264 High 4.0 + AAC 256 kb/s, moov delante |
| `preview-probe.swift` | Comprueba el MP4 contra lo que pide Apple (sale con 1 si falla) y exporta pósteres y una hoja de contacto |

### Orden

```sh
M=docs/app-store/media
node scripts/dev/appstore/preview-music.mjs render $M/music/preview-27s.wav
node scripts/dev/appstore/store-art.mjs video --taps $M/taps.json          # art/ y <device>-<lang>.edl.json
# grabar las tomas del simulador en $M/takes/<device>/<lang>/ y rellenar from/to de cada EDL
xcrun swift -suppress-warnings scripts/dev/appstore/app-preview.swift $M/iphone-en.edl.json $M/previews/aula-preview-iphone-en.mp4
xcrun swift -suppress-warnings scripts/dev/appstore/preview-probe.swift $M/previews/aula-preview-iphone-en.mp4 iphone \
  --duration 27 --stills 2.5,5.0 --stills-dir $M/previews/iphone-en --sheet $M/previews/iphone-en.jpg
node scripts/dev/appstore/preview-music.mjs measure $M/previews/aula-preview-iphone-en.mp4
node scripts/dev/appstore/store-art.mjs shots                              # lee $M/raw/<device>/<lang>/0N-<nombre>.png
```

Prueba en seco, sin simulador: `store-art.mjs shots --standins <json>` encuadra otras imágenes en las tarjetas y les pone
el sello «DRY RUN»; cualquier MP4 sirve de toma para `app-preview.swift`.

La pista de audio no se puede quitar (App Store Connect la pide); sin `audio` en el EDL, `app-preview.swift` pone
silencio.
