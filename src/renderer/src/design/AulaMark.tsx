// El umbral. Una sola lámina de acuarela por tamaño y tema, con ocho columnas y tres filas.
// El mismo dibujo en Hoy, en el chat (incluido el sol que se mueve al pensar) y en los avisos.
import { useEffect, useRef, useState } from 'react'
import './aulaMark.css'

export type MarkState = 'idle' | 'thinking' | 'working' | 'done' | 'waiting' | 'paused' | 'offline'

interface MarkProps {
  size?: number
  state?: MarkState
  className?: string
  hover?: boolean
  label?: string
  draw?: boolean
  alive?: boolean
  boil?: boolean
}

export function AulaMark(props: MarkProps) {
  const { size = 24, state = 'idle', className, hover = false, label, draw = false, alive = false, boil = false } = props
  const animate = state === 'idle' && (alive || boil || draw || size >= 40)
  return (
    <span
      className={['umbral-mark', className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
      data-state={state}
      data-small={size <= 32 ? '' : undefined}
      data-loop={animate ? '' : undefined}
      data-draw={draw && state === 'idle' ? '' : undefined}
      data-hover={hover ? 'true' : undefined}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}

/** El estado de la marca para algo que trabaja: «trabajando» mientras `busy`, «listo» un momento al terminar y después «disponible»
 * (o `rest`). `thinking`: aún no ha empezado a hacer nada visible. */
export function useMarkPhase(busy: boolean, { thinking = false, rest = 'idle', doneMs = 1300 }: { thinking?: boolean; rest?: MarkState; doneMs?: number } = {}): MarkState {
  const [done, setDone] = useState(false)
  const was = useRef(busy)
  useEffect(() => {
    if (was.current && !busy) {
      setDone(true)
      const id = setTimeout(() => setDone(false), doneMs)
      was.current = busy
      return () => clearTimeout(id)
    }
    was.current = busy
    if (busy) setDone(false)
    return undefined
  }, [busy, doneMs])
  if (busy) return thinking ? 'thinking' : 'working'
  return done ? 'done' : rest
}
