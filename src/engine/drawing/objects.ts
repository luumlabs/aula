// Adaptado de Sketchy (https://github.com/ddkbs/sketchy), MIT © 2026 ddkbs: src/figures/objects.ts (los dibujos de los
// objetos) y src/figures/draw.ts (objectParts, placePart y la rama de objetos de drawShape).
// Objetos hechos para los dibujos (una persona, un coche, un árbol, el sol…), dibujados con las mismas formas que todo lo
// demás sobre un marco de −50 a 50 alrededor de su centro (y hacia abajo), con la tinta y la paleta de Aula: rellenos como
// aguadas sobre papel (tapan lo que queda detrás) y la línea siempre a mano. Se escalan, se giran y se voltean.
import type { DrawItem } from '@shared/schema/common'
import { isPaperColor } from '@shared/schema/drawing'
import { boundsOf, ellipsePoints, arcPoints, roundedRectPoints, type Pt } from './geometry'
import { clampCoord as c, drawItemShape, type DrawShape, type ShapeContext } from './shapes'

/** Una parte de un objeto; `tint`: toma el relleno que se elija para el objeto (`fill`). */
export type ObjectPart = DrawItem & { tint?: boolean }

const round = (n: number): number => Math.round(n * 10) / 10
const polar = (r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180
  return [round(Math.cos(a) * r), round(Math.sin(a) * r)]
}

const circle = (cx: number, cy: number, r: number, more: Partial<ObjectPart> = {}): ObjectPart => ({ kind: 'circle', cx, cy, r, ...more })
const rect = (x: number, y: number, w: number, h: number, more: Partial<ObjectPart> = {}): ObjectPart => ({ kind: 'rect', x, y, w, h, ...more })
const line = (pts: number[][], more: Partial<ObjectPart> = {}): ObjectPart =>
  pts.length === 2 ? { kind: 'line', x1: pts[0][0], y1: pts[0][1], x2: pts[1][0], y2: pts[1][1], ...more } : { kind: 'polyline', points: pts, ...more }
const shape = (pts: number[][], more: Partial<ObjectPart> = {}): ObjectPart => ({ kind: 'polygon', points: pts, ...more })
const blob = (pts: number[][], more: Partial<ObjectPart> = {}): ObjectPart => ({ kind: 'polygon', points: pts, smooth: true, ...more })
const curve = (pts: number[][], more: Partial<ObjectPart> = {}): ObjectPart => ({ kind: 'polyline', points: pts, smooth: true, ...more })
const text = (x: number, y: number, s: string, size = 12): ObjectPart => ({ kind: 'text', x, y, text: s, size })

function gear(): ObjectPart[] {
  const points: number[][] = []
  for (let i = 0; i < 8; i++) {
    const a = i * 45
    points.push(polar(34, a - 15), polar(46, a - 9), polar(46, a + 9), polar(34, a + 15))
  }
  return [shape(points, { fill: 'gray', tint: true }), circle(0, 0, 13, { fill: 'paper' })]
}

function sun(): ObjectPart[] {
  const rays = Array.from({ length: 8 }, (_, i) => line([polar(30, i * 45), polar(46, i * 45)], { width: 2 }))
  return [circle(0, 0, 23, { fill: '#f6af39', opacity: 0.92, tint: true }), ...rays]
}

function spring(): ObjectPart[] {
  // muelle horizontal: un tramo recto, ocho espiras en zigzag y otro tramo recto
  const pts: number[][] = [[-50, 0], [-38, 0]]
  for (let i = 0; i < 16; i++) pts.push([-34 + i * 4.5, i % 2 ? 10 : -10])
  pts.push([38, 0], [50, 0])
  return [line(pts, { width: 2 })]
}

/** Los objetos, por nombre (en inglés, como los escribe la IA). */
export const OBJECTS: Readonly<Record<string, readonly ObjectPart[]>> = {
  person: [
    circle(0, -36, 12, { fill: 'paper' }),
    line([[0, -24], [0, 14]]),
    line([[0, -12], [-22, 4]]),
    line([[0, -12], [22, 4]]),
    line([[0, 14], [-16, 48]]),
    line([[0, 14], [16, 48]])
  ],
  tree: [
    rect(-7, 8, 14, 40, { fill: 'brown' }),
    blob([[0, -48], [30, -30], [37, 0], [18, 18], [-18, 18], [-37, 0], [-30, -30]], { fill: 'green', tint: true })
  ],
  cloud: [blob([[-44, 12], [-34, -12], [-14, -16], [0, -32], [22, -20], [32, -8], [47, 4], [36, 20], [-30, 20]], { fill: 'paper', tint: true })],
  house: [
    rect(-32, -4, 64, 50, { fill: 'paper' }),
    shape([[-42, -2], [0, -42], [42, -2]], { fill: 'terracotta', tint: true }),
    rect(-9, 18, 18, 28, { fill: 'brown' }),
    rect(13, 6, 12, 12, { fill: 'blue' })
  ],
  car: [
    shape([[-48, 12], [-48, -6], [-30, -8], [-14, -26], [16, -26], [30, -8], [48, -4], [48, 12]], { fill: 'terracotta', tint: true }),
    shape([[-24, -9], [-12, -21], [0, -21], [0, -9]], { fill: 'blue' }),
    shape([[5, -9], [5, -21], [15, -21], [25, -9]], { fill: 'blue' }),
    circle(-26, 14, 11, { fill: 'paper' }),
    circle(26, 14, 11, { fill: 'paper' })
  ],
  bike: [
    circle(-30, 18, 22),
    circle(30, 18, 22),
    line([[-30, 18], [-8, -16], [20, -16], [-2, 18], [-30, 18]]),
    line([[20, -16], [30, 18]]),
    line([[-8, -16], [-12, -26]]),
    line([[-20, -26], [-4, -26]]),
    line([[20, -16], [18, -30], [28, -32]])
  ],
  gear: gear(),
  sun: sun(),
  bulb: [
    circle(0, -14, 28, { fill: '#f6af39', opacity: 0.84, tint: true }),
    rect(-11, 14, 22, 20, { fill: 'gray' }),
    line([[-11, 21], [11, 21]]),
    line([[-11, 27], [11, 27]]),
    curve([[-9, -8], [-4, -20], [0, -8], [4, -20], [9, -8]])
  ],
  battery: [
    rect(-42, -21, 76, 42, { fill: 'paper' }),
    rect(34, -9, 8, 18, { fill: 'ink' }),
    rect(-37, -16, 42, 32, { fill: 'green', tint: true })
  ],
  laptop: [
    rect(-34, -32, 68, 48, { fill: 'paper' }),
    rect(-28, -26, 56, 36, { fill: 'blue', tint: true }),
    shape([[-42, 16], [42, 16], [50, 28], [-50, 28]], { fill: 'gray' })
  ],
  phone: [rect(-20, -44, 40, 88, { fill: 'paper', r: 6 }), rect(-15, -35, 30, 62, { fill: 'blue', tint: true }), circle(0, 36, 3)],
  server: [
    rect(-34, -44, 68, 26, { fill: 'paper' }),
    rect(-34, -13, 68, 26, { fill: 'paper' }),
    rect(-34, 18, 68, 26, { fill: 'paper' }),
    circle(22, -31, 3, { fill: 'green', tint: true }),
    circle(22, 0, 3, { fill: 'green', tint: true }),
    circle(22, 31, 3, { fill: 'green', tint: true }),
    line([[-26, -31], [4, -31]]),
    line([[-26, 0], [4, 0]]),
    line([[-26, 31], [4, 31]])
  ],
  book: [shape([[-46, -30], [0, -20], [0, 34], [-46, 24]], { fill: 'paper', tint: true }), shape([[46, -30], [0, -20], [0, 34], [46, 24]], { fill: 'paper', tint: true })],
  heart: [blob([[0, 44], [-40, 4], [-36, -30], [-12, -36], [0, -18], [12, -36], [36, -30], [40, 4]], { fill: 'terracotta', tint: true })],
  drop: [blob([[0, -46], [20, -10], [26, 18], [0, 42], [-26, 18], [-20, -10]], { fill: 'blue', tint: true })],
  flame: [
    blob([[0, -48], [20, -20], [30, 10], [14, 42], [-14, 42], [-30, 10], [-12, -12]], { fill: 'terracotta', tint: true }),
    blob([[0, -6], [12, 14], [6, 38], [-6, 38], [-12, 14]], { fill: 'amber' })
  ],
  mountain: [shape([[-50, 40], [-14, -30], [8, 6], [24, -16], [50, 40]], { fill: 'gray', tint: true })],
  flask: [
    shape([[-10, -44], [10, -44], [10, -12], [36, 40], [-36, 40], [-10, -12]], { fill: 'paper' }),
    shape([[-22, 12], [22, 12], [36, 40], [-36, 40]], { fill: 'green', tint: true })
  ],
  rocket: [
    shape([[-14, 20], [-32, 42], [-14, 36]], { fill: 'terracotta', tint: true }),
    shape([[14, 20], [32, 42], [14, 36]], { fill: 'terracotta', tint: true }),
    blob([[0, -48], [15, -20], [15, 36], [-15, 36], [-15, -20]], { fill: 'paper' }),
    circle(0, -10, 7, { fill: 'blue' })
  ],
  lock: [
    { kind: 'arc', cx: 0, cy: -6, r: 18, start: 0, end: 180, width: 3 },
    line([[-18, -6], [-18, 4]], { width: 3 }),
    line([[18, -6], [18, 4]], { width: 3 }),
    rect(-27, 2, 54, 40, { fill: 'amber', tint: true })
  ],
  key: [
    circle(-28, 0, 16, { fill: 'amber', tint: true }),
    line([[-12, 0], [44, 0]], { width: 2.5 }),
    line([[32, 0], [32, 12]], { width: 2.5 }),
    line([[42, 0], [42, 10]], { width: 2.5 })
  ],
  // ─── Para las lecciones (dibujados para Aula en el mismo marco) ───
  ground: [rect(-50, 0, 100, 9, { fill: 'gray', fillStyle: 'hatch', width: 0, tint: true }), line([[-50, 0], [50, 0]], { width: 2 })],
  wall: [rect(-9, -50, 9, 100, { fill: 'gray', fillStyle: 'hatch', width: 0, tint: true }), line([[0, -50], [0, 50]], { width: 2 })],
  block: [rect(-30, -22, 60, 44, { fill: 'blue', tint: true, r: 2 })],
  ball: [circle(0, 0, 30, { fill: 'terracotta', tint: true }), { kind: 'arc', cx: 0, cy: 0, r: 21, start: 100, end: 160, width: 1.4 }],
  pulley: [
    line([[0, -48], [0, 0]], { width: 2 }),
    line([[-12, -48], [12, -48]], { width: 2.5 }),
    circle(0, 0, 30, { fill: 'paper' }),
    circle(0, 0, 22),
    circle(0, 0, 5, { fill: 'ink' })
  ],
  magnet: [
    rect(-44, -13, 44, 26, { fill: 'terracotta', tint: true }),
    rect(0, -13, 44, 26, { fill: 'blue' }),
    text(-22, 0, 'N'),
    text(22, 0, 'S')
  ],
  beaker: [
    rect(-28, 4, 56, 40, { fill: 'blue', tint: true, width: 0 }),
    line([[-34, -44], [-28, -40], [-28, 44], [28, 44], [28, -40], [34, -44]]),
    line([[-28, -20], [-18, -20]], { width: 1.2 }),
    line([[-28, 4], [-18, 4]], { width: 1.2 }),
    line([[-28, 28], [-18, 28]], { width: 1.2 })
  ],
  thermometer: [
    rect(-7, -48, 14, 80, { fill: 'paper', r: 7 }),
    circle(0, 36, 12, { fill: 'terracotta', tint: true }),
    rect(-2.5, -20, 5, 50, { fill: 'terracotta', tint: true, width: 0, opacity: 0.75 }),
    line([[7, -36], [13, -36]], { width: 1.2 }),
    line([[7, -22], [13, -22]], { width: 1.2 }),
    line([[7, -8], [13, -8]], { width: 1.2 }),
    line([[7, 6], [13, 6]], { width: 1.2 })
  ],
  planet: [
    circle(0, 0, 30, { fill: 'blue', tint: true }),
    curve([[-28, -8], [-8, -3], [12, -9], [28, -6]], { width: 1.3 }),
    circle(11, 13, 5, { width: 1.2 })
  ],
  // Siluetas originales de Aula. El tinte se limita a la parte que identifica cada objeto.
  seed: [
    blob([[-28, 24], [-39, 0], [-20, -18], [8, -16], [35, -30], [27, 5], [3, 27]], { fill: 'brown', tint: true }),
    curve([[-16, 6], [-1, -3], [16, -7]], { width: 1.4 }),
    curve([[9, -12], [17, -27], [31, -34]], { stroke: 'green', width: 3 })
  ],
  sprout: [
    curve([[-4, 34], [3, 8], [1, -12]], { stroke: 'green', width: 3 }),
    blob([[1, -3], [-19, -2], [-35, -19], [-41, -27], [-14, -23]], { fill: 'green', tint: true }),
    blob([[1, -11], [7, -32], [37, -43], [34, -21], [18, -11]], { fill: 'green', tint: true }),
    curve([[-43, 39], [-12, 30], [19, 31], [42, 41]], { stroke: 'brown', width: 3 })
  ],
  globe: [
    circle(0, 0, 41, { fill: 'blue', tint: true }),
    blob([[-38, -8], [-31, -24], [-12, -35], [-3, -24], [-16, -8], [-22, -2]], { fill: 'green' }),
    blob([[-20, 1], [0, 6], [-7, 21], [-12, 32], [-19, 16]], { fill: 'green' }),
    blob([[35, -14], [31, 1], [23, 22], [16, 11], [8, -4], [17, -20]], { fill: 'green' })
  ],
  rain: [
    blob([[-42, 0], [-37, -18], [-18, -21], [0, -37], [23, -23], [40, -17], [43, -1], [24, 7], [-24, 6]], { fill: 'blue', tint: true }),
    ...[-28, -9, 10, 29].map((x, i) => line([[x, 17], [x - 6, i % 2 ? 38 : 30]], { width: 3, stroke: 'blue' }))
  ],
  wave: [
    blob([[-44, 24], [-23, 6], [-10, -19], [13, -29], [38, -13], [13, -14], [7, 4], [31, 22], [43, 25]], { fill: 'blue', tint: true }),
    curve([[-27, 13], [-9, -7], [0, -11]], { stroke: 'paper', width: 2.5 }),
    line([[-42, 35], [39, 35]], { stroke: 'teal' })
  ],
  moon: [
    blob([[18, -40], [-12, -37], [-36, -8], [-25, 27], [9, 41], [35, 24], [12, 21], [-2, 1], [0, -22]], { fill: 'amber', tint: true }),
    line([[29, -20], [29, -4]]), line([[21, -12], [37, -12]])
  ],
  prism: [
    line([[-48, -6], [-14, -6]]),
    shape([[0, -39], [33, 31], [-33, 31]], { fill: 'blue', tint: true }),
    line([[-14, -6], [18, 2]]),
    ...['red', 'amber', 'green', 'blue'].map((stroke, i) => line([[19, 2], [48, 2 + i * 9]], { stroke, width: 2.6 }))
  ],
  speaker: [
    rect(-42, -19, 20, 38, { fill: 'gray', r: 5 }),
    shape([[-26, -16], [2, -39], [2, 39], [-26, 16]], { fill: 'terracotta', tint: true }),
    ...[13, 24, 37].map((r) => curve([[r * 0.7, -r], [r, -r * 0.45], [r, r * 0.45], [r * 0.7, r]], { stroke: 'blue', width: 2.3 }))
  ],
  leaf: [
    blob([[-34, 30], [-38, -2], [-21, -27], [12, -36], [41, -42], [34, -6], [16, 20], [-10, 32]], { fill: 'green', tint: true }),
    line([[-44, 42], [26, -26]]),
    line([[-16, -13], [-16, 15], [11, 13]], { width: 1.3 }),
    line([[3, -24], [3, -4], [23, -6]], { width: 1.3 })
  ],
  cell: [
    blob([[-44, -10], [-28, -34], [3, -39], [35, -24], [44, 4], [27, 32], [-9, 38], [-39, 22]], { fill: 'blue', tint: true }),
    circle(-8, -2, 16, { fill: 'paper' }), circle(-5, -5, 6, { fill: 'purple' }),
    curve([[13, -20], [25, -11], [16, -2], [26, 8]]),
    curve([[7, -15], [18, -9], [10, 1], [19, 12]]),
    ...[[-31, -9], [-23, 19], [0, 24], [30, -4]].map(([x, y]) => circle(x, y, 2, { fill: 'ink' }))
  ],
  panel: [
    line([[-25, 35], [23, 35]]), line([[0, 15], [0, 35]]),
    shape([[-33, -32], [46, -32], [34, 16], [-45, 16]], { fill: 'blue', tint: true }),
    ...[-13, 7, 27].map((x) => line([[x, -32], [x - 12, 16]], { width: 1.2 })),
    line([[-37, -16], [42, -16]], { width: 1.2 }), line([[-41, 0], [38, 0]], { width: 1.2 })
  ],
  turbine: [
    shape([[-5, 44], [0, -9], [5, 44]], { fill: 'gray' }),
    ...[30, 150, 270].map((a) => shape([polar(4, a), polar(16, a - 18), polar(40, a), polar(14, a + 5)].map(([x, y]) => [x, y - 7]), { fill: 'blue', tint: true })),
    circle(0, -7, 5, { fill: 'paper' }), line([[-23, 44], [23, 44]])
  ],
  ...Object.fromEntries(Array.from({length:6},(_,i)=>['token'+(i+1),[circle(0,0,36,{fill:['blue','amber','teal','terracotta','purple','green'][i],tint:true}),text(0,2,String(i+1),30)]])),
  // Reusable silhouettes for labs. Keep the same local ink, fill and coordinate system as films.
  wind: [
    ...[-19,0,19].map((y,i)=>curve([[-43,y], [12-i*9,y],[28-i*9,y-2],[32-i*9,y-12],[24-i*9,y-18],[16-i*9,y-11]],{stroke:'blue',width:3}))
  ],
  flower: [
    line([[0,40],[0,-13]],{stroke:'green',width:4}),
    blob([[0,30],[-26,25],[-34,9],[-16,7]],{fill:'green'}),
    ...[0,60,120,180,240,300].map(a=>circle(polar(17,a)[0],polar(17,a)[1]-14,12,{fill:'terracotta',tint:true})),
    circle(0,-14,11,{fill:'amber'})
  ],
  fish: [
    shape([[18,0],[43,-23],[42,22]],{fill:'terracotta'}),
    blob([[-46,0],[-19,-23],[7,-21],[31,0],[7,21],[-19,20]],{fill:'blue',tint:true}),
    circle(-26,-5,3,{fill:'ink'}),curve([[-12,-17],[-6,0],[-12,17]])
  ],
  bird: [
    blob([[-42,-4],[-23,-22],[-6,-7],[28,5],[42,-6],[36,15],[14,25],[-13,22]],{fill:'teal',tint:true}),
    blob([[-9,6],[12,-29],[26,-31],[17,2],[2,12]],{fill:'blue'}),circle(-25,-7,2,{fill:'ink'}),
    shape([[-36,-9],[-48,-4],[-37,0]],{fill:'orange'})
  ],
  apple: [
    blob([[0,-23],[-23,-30],[-39,-8],[-26,32],[-9,40],[0,37],[14,40],[33,19],[35,-16],[20,-29]],{fill:'red',tint:true}),
    line([[0,-24],[7,-42]]),blob([[3,-30],[-19,-32],[-25,-45],[-6,-42]],{fill:'green'})
  ],
  river: [
    blob([[-7,-42],[-28,-22],[11,-3],[-43,39],[37,39],[30,7],[-6,-21],[7,-40]],{fill:'blue',tint:true}),
    curve([[-12,-23],[22,3],[0,24]],{stroke:'paper'})
  ],
  boat: [
    shape([[-46,18],[45,18],[24,40],[-24,40]],{fill:'terracotta',tint:true}),
    line([[0,17],[0,-44]]),shape([[4,-39],[35,10],[4,10]],{fill:'paper'}),
    shape([[-5,-28],[-34,11],[-5,11]],{fill:'amber'})
  ],
  bridge: [
    rect(-46,5,92,8,{fill:'brown'}),...[-28,28].map(x=>rect(x-3,-32,6,68,{fill:'terracotta'})),
    curve([[-46,4],[-28,-30],[0,0],[28,-30],[46,4]]),
    ...[-19,-10,10,19].map(x=>line([[x,5],[x,-Math.abs(x)*.65]]))
  ],
  city: [
    ...[[-44,-12],[-14,-40],[16,-27]].flatMap(([x,y])=>[
      rect(x,y,27,40-y,{fill:x===-14?'blue':'terracotta',tint:true}),
      ...[0,1,2].flatMap(r=>[0,1].map(j=>rect(x+5+j*11,y+7+13*r,6,7,{fill:'paper',width:1})))
    ])
  ],
  factory: [
    rect(21,-39,12,49,{fill:'gray'}),
    shape([[-43,37],[-43,-15],[-15,0],[-15,-15],[13,0],[13,-15],[42,2],[42,37]],{fill:'terracotta',tint:true}),
    ...[-31,-9,13].map(x=>rect(x,9,13,14,{fill:'paper'}))
  ],
  temple: [
    shape([[-45,-19],[0,-42],[45,-19]],{fill:'terracotta'}),
    ...[-31,-10,10,31].map(x=>rect(x-5,-16,10,45,{fill:'paper'})), rect(-43,30,86,9,{fill:'brown'})
  ],
  scroll: [
    rect(-28,-35,56,69,{fill:'paper'}),...[-36,30].map(y=>rect(-38,y,76,8,{fill:'brown',r:4})),
    ...[-17,-6,5,16].map((y,i)=>line([[-19,y],[i===3?4:19,y]],{width:1.6}))
  ],
  flag: [
    line([[-29,43],[-29,-43]],{width:4}),
    shape([[-28,-40],[35,-40],[22,-20],[35,-2],[-28,-2]],{fill:'terracotta',tint:true}),line([[-45,43],[-12,43]])
  ],
  people: [
    ...[-27,27,0].flatMap(x=>[
      circle(x,x?-10:-21,x?10:13,{fill:'paper'}),
      blob([[x-16,29],[x-12,x?6:-1],[x,x?2:-5],[x+13,x?6:-1],[x+17,29]],{fill:x?'blue':'terracotta',tint:true})
    ])
  ],
  coin: [
    circle(0,0,40,{fill:'amber',tint:true}),circle(0,0,32,{width:1.3}),text(0,2,'1',32)
  ],
  basket: [
    curve([[-23,0],[-19,-25],[0,-38],[19,-25],[23,0]]),shape([[-41,-4],[40,-4],[29,34],[-28,34]],{fill:'brown',tint:true}),
    rect(-44,-8,88,10,{fill:'amber'}),...[-18,0,18].map(x=>line([[x,6],[x*.8,29]]))
  ],
  clock: [
    circle(0,0,41,{fill:'paper'}), ...Array.from({length:12},(_,i)=>line([polar(32,i*30),polar(37,i*30)])),
    line([[0,-25],[0,0],[18,11]],{width:4}),circle(0,0,3,{fill:'terracotta'})
  ],
  train: [
    rect(-42,-29,84,54,{r:8,fill:'blue',tint:true}),
    ...[-34,-10,14].map(x=>rect(x,-21,18,21,{fill:'paper',r:4})),
    ...[-26,26].map(x=>circle(x,26,9,{fill:'gray'})),line([[-45,37],[45,37]])
  ],
  note: [
    blob([[-37,18],[-14,14],[-13,29],[-28,38],[-41,34]],{fill:'violet'}),
    blob([[7,5],[29,0],[28,18],[10,23],[1,15]],{fill:'violet'}),
    line([[-13,24],[-13,-26],[29,-39],[29,11]],{width:4}),line([[-12,-16],[28,-29]],{width:5})
  ],
  message: [
    shape([[-43,-30],[43,-30],[43,20],[0,20],[-23,39],[-19,20],[-43,20]],{fill:'sky',tint:true}),
    ...[-21,0,21].map(x=>circle(x,-5,4,{fill:'ink'}))
  ],
  pen: [
    shape([[-37,14],[16,-39],[37,-18],[-16,35],[-44,43]],{fill:'amber'}),
    line([[-37,14],[-16,35]]),line([[9,-31],[29,-11]]),line([[-25,16],[12,-21]])
  ],
  palette: [
    blob([[-40,-11],[-20,-35],[16,-37],[43,-12],[33,0],[12,3],[16,24],[-1,36],[-33,20]],{fill:'paper'}),
    ...['blue','red','yellow','green'].map((fill,i)=>circle(polar(26,i*52+160)[0],polar(26,i*52+160)[1],7,{fill})),circle(-7,14,5)
  ],
  cube: [
    shape([[-39,-19],[0,-41],[39,-19],[39,19],[0,42],[-39,19]],{fill:'blue',tint:true}),
    line([[-39,-19],[0,3],[39,-19]]),line([[0,3],[0,42]])
  ],
  triangle: [shape([[-41,33],[-41,-35],[41,33]],{fill:'green',tint:true}),line([[-41,18],[-26,18],[-26,33]])],
  star: [shape(Array.from({length:10},(_,i)=>polar(i%2?21:45,i*36-90)),{fill:'amber',tint:true})],
  compass: [
    circle(0,0,39,{fill:'paper'}),shape([[-23,23],[-7,-6],[23,-23],[7,6]],{fill:'red'}),circle(0,0,4,{fill:'ink'})
  ],
  molecule: [
    line([[-31,-18],[0,11],[32,-18]],{width:6}),circle(0,11,21,{fill:'red'}),...[-31,32].map(x=>circle(x,-18,13,{fill:'sky'}))
  ],
  atom: [
    ...[-60,0,60].map(deg=>shape(Array.from({length:36},(_,i)=>{
      const [x,y]=polar(43,10*i), t=deg*Math.PI/180
      return [x*Math.cos(t)-.38*y*Math.sin(t),x*Math.sin(t)+.38*y*Math.cos(t)]
    }),{stroke:'blue'})),
    circle(0,0,8,{fill:'terracotta'}),circle(43,0,4,{fill:'blue'})
  ],
  spring: spring()
}

export const OBJECT_NAMES: readonly string[] = Object.keys(OBJECTS)

/** ¿Es el nombre de un objeto? */
export const isObjectName = (name: string | undefined): boolean => !!name && Object.hasOwn(OBJECTS, name.trim().toLowerCase())

/** Tamaño por defecto de un objeto (ancho del marco de 100, en unidades del lienzo). */
export const OBJECT_SIZE = 60

interface Placement { x: number; y: number; k: number; deg: number; flip: boolean }

/** Lleva una parte al lienzo: escala, giro (antihorario) y volteo; lo girado o volteado pasa a polígonos y polilíneas. */
export function placePart(part: ObjectPart, at: Placement): ObjectPart {
  const { x, y, k, deg, flip } = at
  const { tint: _tint, ...p } = part
  if (!deg && !flip) {
    switch (p.kind) {
      case 'circle': return { ...p, cx: x + (p.cx ?? 0) * k, cy: y + (p.cy ?? 0) * k, r: (p.r ?? 0) * k }
      case 'ellipse': return { ...p, cx: x + (p.cx ?? 0) * k, cy: y + (p.cy ?? 0) * k, rx: (p.rx ?? 0) * k, ry: (p.ry ?? 0) * k }
      case 'rect': return { ...p, x: x + (p.x ?? 0) * k, y: y + (p.y ?? 0) * k, w: (p.w ?? 0) * k, h: (p.h ?? 0) * k, r: p.r !== undefined ? p.r * k : undefined }
      case 'arc': return { ...p, cx: x + (p.cx ?? 0) * k, cy: y + (p.cy ?? 0) * k, r: (p.r ?? 0) * k }
      case 'line': return { ...p, x1: x + (p.x1 ?? 0) * k, y1: y + (p.y1 ?? 0) * k, x2: x + (p.x2 ?? 0) * k, y2: y + (p.y2 ?? 0) * k }
      case 'text': return { ...p, x: x + (p.x ?? 0) * k, y: y + (p.y ?? 0) * k }
      default: return { ...p, points: (p.points ?? []).map(([px, py]) => [x + px * k, y + py * k]) }
    }
  }
  const a = (deg * Math.PI) / 180
  const map = ([px, py]: readonly number[]): number[] => {
    const fx = (flip ? -px : px) * k, fy = py * k
    return [x + fx * Math.cos(a) + fy * Math.sin(a), y - fx * Math.sin(a) + fy * Math.cos(a)]
  }
  const poly = (pts: readonly Pt[], closed: boolean): ObjectPart => {
    const { cx: _cx, cy: _cy, r: _r, rx: _rx, ry: _ry, x: _x, y: _y, w: _w, h: _h, start: _s, end: _e, ...rest } = p
    return { ...rest, kind: closed ? 'polygon' : 'polyline', points: pts.map(map) }
  }
  switch (p.kind) {
    case 'circle': return poly(ellipsePoints(p.cx ?? 0, p.cy ?? 0, p.r ?? 0, p.r ?? 0), true)
    case 'ellipse': return poly(ellipsePoints(p.cx ?? 0, p.cy ?? 0, p.rx ?? 0, p.ry ?? 0), true)
    case 'rect': {
      const x0 = p.x ?? 0, y0 = p.y ?? 0, w = p.w ?? 0, h = p.h ?? 0
      // girado o volteado conserva sus esquinas redondeadas (el tubo del termómetro, el móvil)
      const r = Math.min(Math.max(p.r ?? 0, 0), Math.min(Math.abs(w), Math.abs(h)) / 2)
      return poly(r > 0 ? roundedRectPoints(x0, y0, w, h, r) : [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], true)
    }
    case 'arc': return poly(arcPoints(p.cx ?? 0, p.cy ?? 0, p.r ?? 0, p.start ?? 0, p.end ?? 90), false)
    case 'line': {
      const [x1, y1] = map([p.x1 ?? 0, p.y1 ?? 0]), [x2, y2] = map([p.x2 ?? 0, p.y2 ?? 0])
      return { ...p, x1, y1, x2, y2 }
    }
    case 'text': {
      const [tx, ty] = map([p.x ?? 0, p.y ?? 0])
      return { ...p, x: tx, y: ty }
    }
    default: return { ...p, points: (p.points ?? []).map(map) }
  }
}

/** Opacidad por defecto del relleno de una parte: papel y tinta tapan; los colores son aguadas. */
const partOpacity = (fill: string | undefined): number => (isPaperColor(fill) ? 1 : fill === 'ink' ? 0.85 : 0.56)

/**
 * Lo que dibuja un objeto: sus partes en el lienzo (x, y = centro; `w`, o `h`, = tamaño del marco de 100). Un trazo elegido
 * colorea todas las partes; un relleno elegido, solo las que llevan el color del objeto (`tint`).
 */
export function objectShape(it: DrawItem, ctx: ShapeContext): DrawShape {
  const out: DrawShape = { paths: [], heads: [], labels: [], outline: [], closed: false }
  const parts = it.object ? OBJECTS[it.object.trim().toLowerCase()] : undefined
  if (!parts || !Object.hasOwn(OBJECTS, (it.object ?? '').trim().toLowerCase())) return out
  const sizeOf = (v: number | undefined): number | undefined => { const s = c(v); return s !== undefined && s > 0 ? Math.min(s, 4000) : undefined }
  const size = sizeOf(it.w) ?? sizeOf(it.h) ?? OBJECT_SIZE
  const x = c(it.x) ?? c(it.cx) ?? 0, y = c(it.y) ?? c(it.cy) ?? 0
  const rot = c(it.rotate)
  const at: Placement = { x, y, k: size / 100, deg: rot !== undefined ? rot : 0, flip: !!it.flip }
  for (const part of parts) {
    const placed = placePart(part, at)
    const fill = part.tint && it.fill ? it.fill : placed.fill
    const styled: DrawItem = {
      ...placed,
      stroke: it.stroke ?? placed.stroke,
      fill,
      opacity: placed.fill === undefined ? undefined : part.tint && it.fill ? (it.opacity ?? partOpacity(fill)) : (placed.opacity ?? partOpacity(fill)),
      width: placed.width ?? it.width ?? 1.8,
      dashed: it.dashed || placed.dashed,
      fillStyle: placed.fillStyle ?? (part.tint && it.fillStyle ? it.fillStyle : undefined)
    }
    const s = drawItemShape(styled, ctx)
    for (const p of s.paths) out.paths.push({ ...p, hand: true, paper: !!p.fill })
    out.heads.push(...s.heads)
    out.labels.push(...s.labels.map((l) => ({ ...l, color: l.color ?? it.stroke })))
    out.outline.push(...s.outline)
  }
  const box = boundsOf(out.outline) ?? { x: x - size / 2, y: y - size / 2, w: size, h: size }
  out.around = box
  out.center = [x, y]
  const label = it.label?.slice(0, 2000)
  if (label) out.auto = { text: label, size: it.size !== undefined && Number.isFinite(it.size) ? Math.min(Math.max(it.size, 4), 120) : 13, color: undefined, prefer: ['bottom', 'right', 'left', 'top'] }
  return out
}
