// La variable de entrada mueve el aparato. La salida mueve únicamente la cantidad
// que el estudiante predice. El mismo escenario sirve para su hipótesis y el modelo.
import { memo } from 'react'
import { bound, type World } from '@engine/learn/intuition'
import { handPath } from '@renderer/blocks/visual/lib/hand'

const sun = 'var(--wc-sun)', coral = 'var(--wc-brick)', blue = 'var(--wc-slate)', sage = 'var(--wc-sage)'
const paper = 'var(--wc-paper)', ink = 'var(--text)'
const ground = Array.from({ length: 4 }, (_, i) =>
  handPath([[9,119],[47,116],[95,117],[146,115],[207,119]], false, 564 + i, 1.7))

function Solar({ angle, light, cel }: { angle: number; light: number; cel: number }) {
  return <>
    <g className="aula-pigment" stroke="none">
      <path d="M4 115Q41 83 79 99T147 93Q178 78 213 110L207 119Z" fill={sage} opacity=".73" />
      <path d="M12 113Q66 89 104 113T202 105L204 120H14Z" fill={blue} opacity=".5"/>
      <circle cx="79" cy="19" r={15 + cel * .6} fill={sun}/>
      <path d="M160 49q1-12 11-9q11-19 20 1q12-3 13 9z" fill={blue} opacity=".64"/>
      <circle cx="176" cy="82" r={14 + light * 23} fill={sun} opacity={light * .6} />
    </g>
    <path d="M79 114V80Q106 93 116 110T176 105V95M62 115h33" />
    <g stroke="var(--wc-ember)" strokeWidth="1.7" strokeDasharray="6 6" strokeDashoffset={-cel * 3}>
      {[-21,0,21].map(x => <path key={x} d={'M' + (79 + x) + ' 37v26'}/>)}
    </g>
    <g transform={'translate(79 78) rotate(' + angle + ')'}>
      <path d="M-35 -5L35 -6L39 6L-38 6Z" fill={blue}/>
      <path d="M-35 -1L36 0M-24 -4L-25 5M-12 -5V5M1 -5V6M13 -5L14 6M25 -5L26 6" strokeWidth="1" />
    </g>
    <path d="M170 95C149 75 179 58 188 77Q192 84 182 95L181 101H171Z" fill={paper} />
    <path className="aula-pigment" d="M170 95C148 75 179 56 188 77Q192 84 182 95Z" fill={sun} fillOpacity={light} stroke="none"/>
    <path d="M171 98L181 97M175 95L171 81L177 86L181 81L178 95" strokeWidth="1.4"/>
    <path d="M155 81H147M196 81H203M175 64V57M191 67L197 61M160 67L154 60" stroke={coral} opacity={light}/>
  </>
}

function Cone({ level, cel }: { level: number; cel: number }) {
  const w = 54 * level, y = 99 - 79 * level
  return <>
    <path d="M107 99V115M76 116Q111 113 140 116" strokeWidth="3"/>
    <path d="M53 20Q100 7 161 20L107 99Z" stroke={blue} fill={blue} fillOpacity=".09"/>
    <g className="aula-pigment" stroke="none">
      <path d={'M' + (107 - w) + ' ' + y + 'h' + (w * 2) + 'L107 99Z'} fill={blue}/>
      <ellipse cx="107" cy={y} rx={w} ry={7 * level} fill={blue}/>
      <ellipse cx="106" cy={y - 1} rx={w * .85} ry={4 * level} fill={paper} opacity=".4"/>
      <circle cx="165" cy="79" r="16" fill={sun} opacity=".6"/>
    </g>
    <path d="M53 20L107 99L161 20M63 27L83 56" />
    <ellipse cx="107" cy="20" rx="54" ry="7" />
    <path d="M170 20V99M170 20H177M170 99H177M170 59H174" opacity=".48" strokeWidth="1.5"/>
    <circle cx="170" cy={y} r="4" fill={coral} stroke={paper}/>
    <path d="M37 75Q27 84 37 88Q47 86 37 75" fill={blue} transform={'translate(0 ' + cel * 2 + ')'} strokeWidth="1.6"/>
  </>
}

function Garden({ side, amount }: { side: number; amount: number }) {
  const size = Math.sqrt(amount) * 91
  return <>
    <path d="M61 24L152 23V115H61Z" fill={sage} stroke="none" opacity=".15"/>
    <rect x="61" y={115-size} width={size} height={size} fill={sage} stroke="none" className="aula-pigment" />
    {Array.from({ length: 11 }, (_, i) => <path key={i} d={'M' + (61 + i * 9.1) + ' 24V115M61 ' + (24 + i * 9.1) + 'H152'} strokeWidth=".7" opacity=".28" />)}
    <rect x="61" y={115 - side * 9.1} width={side * 9.1} height={side * 9.1} strokeDasharray="4 3"/>
    <path d={'M61 14h' + side * 9.1 + 'm0 -3v6M61 11V17'} stroke={coral} />
    {[32,180].map((x,i) => <g key={x} transform={'translate(' + x + ' ' + (i ? 16 : 0) + ')'}>
      <path className="aula-pigment" fill={sage} stroke="none" d="M-12 61Q-16 26 2 30Q19 32 14 64Q25 97 -9 91Q-24 84 -12 61"/>
      <path d="M0 49L1 98M0 73L-10 62M0 84L11 72" />
    </g>)}
  </>
}

function Lamp({ distance, light }: { distance: number; light: number }) {
  const x = 36 + distance * 31
  return <>
    <path d="M32 114L27 54L42 52M15 115H46" strokeWidth="3"/>
    <path d="M17 45L43 37V69L16 61Z" fill={coral} />
    <path className="aula-pigment" d={'M42 51L' + x + ' ' + (51 - distance * 9) + 'v' + distance * 18 + 'L42 55Z'} stroke="none" fill={sun} opacity=".54"/>
    <path d={'M' + x + ' 15V114'} strokeWidth="6" stroke={blue}/>
    <circle cx={x} cy="53" r={11 + light * 24} stroke="none" className="aula-pigment" fill={sun} opacity={light}/>
    <path d={'M' + x + ' 43v20'} stroke="var(--wc-ember)" strokeWidth="9" opacity={light}/>
    <path d={'M36 105H' + x + 'm0 -4v8M36 101v8'} strokeDasharray="3 4" />
  </>
}

export const WorldScene = memo(function WorldScene({ world, x, y, cel }: { world: World; x: number; y: number; cel: number }) {
  const amount = bound(y / 100, 0, 1)
  return <svg viewBox="0 0 216 134" aria-hidden="true" fill="none" stroke={ink} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 84Q7 52 42 42Q81 11 131 40T203 107Q125 128 17 110Z" stroke="none" fill={blue} opacity=".16" className="aula-pigment"/>
    <ellipse cx="109" cy="119" rx="97" ry="7" fill={blue} opacity=".45" stroke="none" className="aula-pigment" />
    {world === 'solar' ? <Solar angle={x} light={amount} cel={cel}/> : world === 'cone' ? <Cone level={amount} cel={cel}/> :
      world === 'garden' ? <Garden side={x} amount={amount}/> : <Lamp distance={x} light={amount}/>}
    <path d={ground[cel]} />
  </svg>
})
