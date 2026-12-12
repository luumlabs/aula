// El umbral a la acuarela. Coordenadas comunes para la aplicación, el Dock y los catálogos nativos.
// Las capas de color se expanden sobre el papel antes de trazar el contorno. Las semillas son fijas.
const palette = {
  light: { ink: '#282421', paper: '#fdfcf9', clay: '#de7959', edge: '#b95337', sky: '#88abc8', sun: '#ffc45b', ochre: '#e89936', shadow: '#789da6' },
  dark: { ink: '#f9f0df', paper: null, clay: '#d67454', edge: '#eb9969', sky: '#557a99', sun: '#ffd272', ochre: '#f39a3f', shadow: '#92b7be' },
  tinted: { ink: '#ffffff', paper: '#000000', clay: '#a4a4a4', edge: '#848484', sky: '#484848', sun: '#eeeeee', ochre: '#cdcdcd', shadow: '#737373' }
}

// La aguada seca primero en los bordes. Una segunda pasada de pigmento deja las zonas más densas.
function filter(name, scale, softness, seed) {
  return `<filter id="${name}" x="-25%" y="-35%" width="150%" height="170%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".012 .017" numOctaves="4" seed="${seed}" result="water"/>
    <feDisplacementMap in="SourceGraphic" in2="water" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="spread"/>
    <feGaussianBlur in="spread" stdDeviation="${softness}" result="soft"/>
    <feColorMatrix in="water" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.24 1.54" result="tooth"/>
    <feComposite in="soft" in2="tooth" operator="in"/>
  </filter>`
}

export function waterlight(detail, { look = 'light', paper = true, lift = 0, cel = 0, draw = 7, phase = 'idle', compact = false } = {}) {
  const c = palette[look]
  const small = compact || detail === 'small'
  const full = detail === 'full'
  const arch = 'M161 658 C164 553 158 459 165 342 C170 189 282 96 409 94 C553 91 662 203 662 344 Q659 523 668 666'
  const opening = 'M278 660 C279 573 276 454 281 344 C284 258 340 208 414 207 C500 207 551 277 548 351 Q545 512 553 661'
  const band = arch + ' L548 657 Q542 516 544 346 C548 264 497 207 413 209 C331 210 283 266 282 349 L276 660Z'
  const sun = 'M305 655 C304 591 355 544 415 545 C478 543 523 595 521 656'
  const rays = phase === 'paused' ? 'M375 470 L375 380 M450 470 L450 380'
    : phase === 'waiting' ? 'M370 393 Q374 349 418 351 C477 352 480 415 434 431 Q410 439 410 460 M410 504 l0 1'
    : phase === 'done' ? 'M343 435 L394 482 L487 360'
    : 'M415 477 L416 419 M319 510 L289 475 M509 510 L541 471'
  const horizon = 'M85 676 Q239 663 396 668 T743 675'
  const wash = full ? 'filter="url(#wash)"' : ''
  const dry = full ? 'filter="url(#dry)"' : ''
  const hand = full ? 'filter="url(#hand)"' : ''
  // Al pensar el disco sale de detrás del horizonte. Al dibujarse, primero tinta, luego aguadas.
  const rising = lift > 0 ? sun + ' C524 791 305 792 305 655Z' : sun
  const reveal = (progress) => progress >= 1 ? '' : progress <= 0 ? 'opacity="0"' : `pathLength="100" stroke-dasharray="${progress * 100} 101"`
  const tint = draw >= 6 ? '' : `opacity="${[0, 0, 0, 0.16, 0.49, 0.8][draw]}"`
  return `<defs>
    ${lift ? '<clipPath id="window"><path d="M268 225 H552 V666 H268Z"/></clipPath>' : ''}
    ${full ? filter('wash', 64, 4.8, 7 + cel) + filter('dry', 29, 1.75, 15 + cel) + filter('hand', compact ? 18 : 8, 0.18, 31 + cel) : ''}
    <linearGradient id="pool" x2=".72" y2=".87">
      <stop stop-color="${c.clay}" stop-opacity=".65"/><stop offset=".56" stop-color="${c.clay}"/><stop offset="1" stop-color="${c.edge}" stop-opacity=".82"/>
    </linearGradient>
  </defs>
  ${paper && c.paper ? `<rect width="824" height="824" fill="${c.paper}"/>` : ''}
  <g ${tint}>
  <g ${wash}>
    <path fill="${c.sky}" opacity=".44" d="M255 610 L249 353 C253 106 584 130 580 352 Q570 476 560 557 Q473 503 391 555 T255 610"/>
    <path fill="${c.shadow}" opacity=".42" d="M71 684 Q264 656 510 662 Q735 653 755 690 Q569 727 311 711 Q142 714 71 684"/>
    <path d="${band}" transform="translate(-7 6)" fill="url(#pool)"/>
  </g>
  ${small ? '' : `<g ${dry}>
    <path d="M177 648 Q187 529 180 329 C188 195 303 107 420 103 C290 145 220 203 223 347 Q230 585 210 664Z" fill="${c.edge}" opacity=".32"/>
    <path d="M454 174 C620 208 611 362 601 473 Q593 604 610 685 L548 682 L554 335 Q554 218 454 174" fill="${c.clay}" opacity=".41"/>
    <path d="M272 471 Q300 324 543 361 C553 211 431 171 364 204 C273 245 265 306 272 471" fill="${c.sky}" opacity=".34"/>
    <path d="M116 683 Q258 691 398 674 Q569 673 647 695 Q348 717 116 683" fill="${c.shadow}" opacity=".34"/>
  </g>`}
  </g>
  <g ${phase === 'offline' || draw < 5 ? 'opacity="0"' : lift ? 'clip-path="url(#window)"' : ''}>
  <g transform="translate(0 ${-lift})">
    <g ${dry}>
      <path d="${rising} Z" transform="translate(5 3) scale(1.01 1)" fill="${c.sun}"/>
      <path d="M300 663 Q343 613 396 627 T536 611 L527 678Z" fill="${c.ochre}" opacity=".57"/>
    </g>
    <g ${hand} fill="none" stroke="${c.ink}" stroke-linecap="round">
      <path d="${rising}" stroke-width="${small ? 33 : 16}"/>
      <path ${reveal((draw - 5) / 2)} d="${rays}" stroke-width="${small ? 31 : 20}"/>
    </g>
  </g>
  </g>
  <g ${hand} stroke="${c.ink}"  stroke-linecap="round" fill="none">
    <path ${reveal((draw + 1) / 3)} d="${arch}" stroke-width="${small ? 43 : 22}"/>
    <path ${reveal((draw - 1) / 3)} d="${opening}" stroke-width="${small ? 32 : 17}"/>
    <path ${reveal((draw - 3) / 2)} d="${horizon}" stroke-width="${small ? 46 : 22}"/>
  </g>`
}

// Hoja de 8 × 3. Secuencia inicial, cuatro reposos y cuatro señales, ocho posiciones del sol.
// La geometría del arco se conserva. Solo se repintan la tinta, la aguada y la altura del sol.
export const film = [
  ...Array.from({ length: 8 }, (_, draw) => ({ draw, cel: (draw + 1) % 4 })),
  ...[0, 2, 1, 3].map((cel) => ({ cel })),
  ...['waiting', 'done', 'paused', 'offline'].map((phase) => ({ phase })),
  ...[0, 26, 78, 133, 164, 139, 83, 22].map((lift, i) => ({ lift, cel: i % 4 }))
]
