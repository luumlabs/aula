import { describe, expect, it } from 'vitest'
import { example, penLines, transcribe } from './handwriting'
import { agrees, fitCurve } from './fit'
import { plot, toPaper, type Point } from './math'
import { solve } from './solve'
import { interpret, spaceFor } from './intent'
import { openNotebook, saveNotebook, moveNotebook } from './session'

describe('pizarra', () => {
  it.each([['square', 'y=x^2-1'], ['side', 'y^2=x+y+1'], ['fraction', 'y=((1)/(2))*x']] as const)('lee %s en ambas direcciones', (id, expected) => {
    const ink = example(id)
    expect(transcribe(ink)).toBe(expected)
    expect(transcribe(ink.reverse().map(s => s.reverse()))).toBe(expected)
    expect(plot(expected)?.paths.length).toBeGreaterThan(0)
  })
  it('traza la parábola horizontal completa y localiza los tres cortes', () => {
    const graph = plot('y²=x+y+1')!
    expect(graph.cuts).toHaveLength(3)
    expect(graph.cuts[0].x).toBeCloseTo(-1)
    expect(graph.cuts.map(p => p.y).sort((a,b) => a - b)).toEqual([expect.closeTo((1-Math.sqrt(5))/2), 0, expect.closeTo((1+Math.sqrt(5))/2)])
    expect(Math.min(...graph.paths.flat().map(p => p.x))).toBeCloseTo(-1.25)
    expect(graph.paths.flat().every(({ x, y }) => Math.abs(y*y - x - y - 1) < .001)).toBe(true)
  })
  it('distingue un polo, un valor, un eje y entradas imposibles', () => {
    expect(plot('0.01/(x-0.014)')?.paths).toHaveLength(2)
    expect(plot('0.01/(x-0.014)')?.cuts.some(p => p.y === 0)).toBe(false)
    expect(plot('\\frac{1}{2}')?.value).toBe(.5)
    expect(plot('√9')?.value).toBe(3)
    expect(plot('-√3/2')).toMatchObject({ value: -Math.sqrt(3) / 2, paths: [], cuts: [] })
    expect(plot('y=2')?.cuts).toContainEqual({ x: 0, y: 2 })
    expect(plot('x=2')?.paths[0].every(p => p.x === 2)).toBe(true)
    for (const bad of ['1/0','2=','1=2','y=t+2','alert(1)','!','x'.repeat(256)]) expect(plot(bad)).toBeNull()
  })
  const fit = (f: (x: number) => Point) => fitCurve([Array.from({ length: 91 }, (_, i) => toPaper(f(i/15 - 3), 50)).reverse()], 50)
  it('ajusta trazos a mano y rechaza garabatos', () => {
    expect(fit(x => ({ x, y: .5*x + 1 + .04*Math.sin(3*x) }))?.formula).toBe('y=0.5x+1')
    expect(fit(x => ({ x, y: x*x / 4 - 1 }))?.formula).toBe('y=0.25x^2-1')
    expect(fit(y => ({ x: 2, y }))?.formula).toBe('x=2')
    expect(fit(y => ({ x: y*y/4, y }))?.formula).toBe('x=0.25y^2')
    expect(fit(t => ({ x: Math.cos(t), y: Math.sin(t) }))?.family).toBe('circle')
    expect(fit(x => ({ x, y: Math.sin(2*x) }))?.family).toBe('wave')
    expect(fit(x => ({ x, y: Math.sin(15*x) }))).toBeNull()
    expect(fitCurve([[{ x: 0, y: 0 }]], 50)).toBeNull()
  })
})

describe('el papel compartido', () => {
  it.each(['side','square','fraction'] as const)('reconoce %s al escribir a un lado', which => {
    const ink = example(which).map(s => s.map(p => ({x: 16 + p.x/2, y: 100 + p.y/2})))
    expect(interpret({ ink })).toMatchObject({ mode: 'write', text: transcribe(example(which)) })
    expect(spaceFor(ink)).toBe('right')
  })
  it('elige curva, texto y corrección sin borrar el papel', () => {
    const ink = [[{ x: 10, y: 100 }, { x: 500, y: 100 }]]
    expect(interpret({ ink }).mode).toBe('sketch')
    expect(interpret({ ink, mode: 'write' }).text).toBe('-')
    expect(interpret({ ink: [], text: '¿Por qué llueve?' }).mode).toBe('free')
    expect(interpret({ ink: [], text: 'y=sqrt(x)' }).mode).toBe('write')
    expect(spaceFor(ink)).toBe('bottom')
    expect(interpret({ ink: example('fraction').slice(3,6) }, 'write').text).toBe('1/2')
  })
  it('reconoce comas grandes y preguntas en español', () => {
    const ink = penLines('0,1+0,2')!.strokes.map(s => s.map(p => ({ x: 25+5*p.x, y: 100+5*p.y })))
    expect(plot(interpret({ ink }).text)?.value).toBeCloseTo(0.3)
    expect(interpret({ ink: [], text: '¿Por qué?' }).mode).toBe('free')
  })
  it('no acepta una hipótesis visual alejada de los dos trazos originales', () => {
    const circle = [1,-1].map(sign => Array.from({ length: 60 }, (_, i) => toPaper({ x: 2.5*Math.cos(i*Math.PI/59), y: sign*2.5*Math.sin(i*Math.PI/59) }, 50)))
    const fit = fitCurve(circle, 50)!
    expect(fit.family).toBe('circle')
    expect(agrees(circle, plot(fit.formula)!.paths, 50)).toBe(true)
    expect(agrees(circle, plot('y=0')!.paths, 50)).toBe(false)
    expect(agrees(circle, [], 50)).toBe(false)
  })
  it('distingue un valor absoluto de una onda y conserva los ceros dobles', () => {
    const stroke = Array.from({ length: 61 }, (_, i) => toPaper({x:i/10-3, y:Math.abs(i/10-3)}, 50))
    expect(fitCurve([stroke],50)?.family).toBe('absolute')
    for (const eq of ['y^2=0','0=y^2','(y-x)^2=0']) expect(plot(eq)?.visible).toBe(true)
    for (const eq of ['x=0','y=0']) expect(plot(eq)!.cuts).toHaveLength(1)
    for (const eq of ['y=100','x=-8','y=x^2+5']) expect(plot(eq)?.visible).toBe(false)
    expect(plot('y=sqrt(-1)')).toBeNull()
    expect(plot('y=0.001/(x-0.013)')?.paths).toHaveLength(2)
  })
  it('resuelve y comprueba, y deriva al tutor lo que no sabe verificar', () => {
    expect(solve('2x+3=7')?.at(-2)?.ink).toBe('x=2')
    expect(solve('x^2-5x+6=0')?.at(-1)?.tex).toBe('x=3,\\qquad x=2')
    expect(solve('x/2+3=5')?.at(-3)?.ink).toBe('(1/2)x=2')
    expect(solve('x^2=-1')?.at(-1)?.key).toBe('none')
    expect(solve('1/2+1/4')?.at(-1)?.tex).toMatch(/3.*4.*0\.75/)
    expect(solve('x-x=0')?.at(-1)?.key).toBe('identity')
    expect(solve('y²=x+y+1')?.at(-1)?.ink).toBe('x=y^2-y-1')
    expect(penLines('x=y^2-y-1')!.strokes.length).toBeGreaterThan(6)
    expect(penLines('sin(x)')).toBeNull()
    expect(solve('sin(x)=1')).toBeNull()
    expect(solve('xy=x-y')).toBeNull()
    expect(solve('(x-1)^0=1')).toBeNull()
  })
  it('mantiene la tinta y su historial dentro del borrador correcto', () => {
    const book = openNotebook('a')
    book.page = { ink: example('side') }
    saveNotebook('a', book)
    moveNotebook('a', 'b')
    expect(openNotebook('a').page.ink).toEqual([])
    expect(openNotebook('b')).toEqual(book)
    moveNotebook('b')
    expect(openNotebook('b').page.ink).toEqual([])
  })
})

it('protege la aritmética frente al ajuste de rectas', () => {
  for (const [input, expected] of [['2*3', '2*3'], ['1/2+1/4', '1/2+1/4'], ['2.3', '2.3'], ['1,2+2','1.2+2'], ['3x+1', '3x+1'], ['2+3=', '2+3']]) {
    const ink = penLines(input)!.strokes.map(s => s.map(p => ({ x: 25+4*p.x, y: 100+4*p.y })))
    expect(interpret({ ink }), input).toMatchObject({ mode: 'write', text: expected })
  }
})
