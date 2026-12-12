// Prueba sobre las láminas y el CSS de producción. Avanzar el reloj de la animación evita depender de
// la frecuencia de refresco o de la velocidad de los runners.
import { test, expect } from 'playwright/test'
import { launch, go } from './helpers'

test('la acuarela se dibuja, cambia de estado sin saltar y respeta el movimiento reducido', async () => {
  const { app, page } = await launch({ env: { AULA_AMBIENT: 'run' } })
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' })
    await go(page, { name: 'chat' })
    const mark = page.locator('[data-chat-opening] .umbral-mark')
    await expect(mark).toBeVisible()
    const film = await page.evaluate<{ draw: number; idle: number; sun: number; signals: number; bounds: number; columns: number; rows: number }>(`(async () => {
      const node = document.querySelector('[data-chat-opening] .umbral-mark').cloneNode(false)
      document.body.append(node)
      try {
        const rects = new Set()
        const sample = () => {
          const rect = node.getBoundingClientRect()
          rects.add(JSON.stringify([rect.x, rect.y, rect.width, rect.height]))
          return getComputedStyle(node).backgroundPosition
        }
        const frames = (start, step, count) => {
          const cells = new Set()
          const anim = node.getAnimations()
          for (let i = 0; i < count; i++) {
            for (const a of anim) { a.pause(); a.currentTime = start + (i + 0.25) * step }
            cells.add(sample())
          }
          return cells.size
        }
        const draw = frames(0, 130, 8)
        const idle = frames(1040, 420, 4)
        node.removeAttribute('data-draw')
        node.removeAttribute('data-loop')
        node.dataset.state = 'thinking'
        const sun = frames(0, 200, 8)
        const signals = new Set(['done', 'waiting', 'paused', 'offline'].map((state) => { node.dataset.state = state; return sample() })).size
        const img = new Image()
        img.src = getComputedStyle(node).backgroundImage.slice(5, -2)
        await img.decode()
        return { draw, idle, sun, signals, bounds: rects.size, columns: img.naturalWidth / 336, rows: img.naturalHeight / 336 }
      } finally { node.remove() }
    })()`)
    expect(film).toEqual({ draw: 8, idle: 4, sun: 8, signals: 4, bounds: 1, columns: 8, rows: 3 })
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' })
    await expect(mark).toHaveCSS('background-image', /arch-dark/)
    await expect(mark).toHaveCSS('animation-name', 'none')
    await expect(page.getByRole('navigation', { name: 'Aula' }).locator('.umbral-mark').first()).toHaveCSS('background-image', /arch-small-dark/)
  } finally { await app.close() }
})
