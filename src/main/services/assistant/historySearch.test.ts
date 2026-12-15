import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CHAT_HISTORY_PAGE, CHAT_HISTORY_QUERY } from '@shared/assistant/historySearch'
import { UPDATES_THREAD } from '@shared/automations/types'
import { newMessage, newThread } from './models'
import { AssistantStore } from './store'
import { searchHistory } from './historySearch'

let root: string
let store: AssistantStore
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'aula-chat-history-'))
  store = new AssistantStore(join(root, 'Assistant'))
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

function save(id: string, messages: unknown[], extra: Record<string, unknown> = {}) {
  mkdirSync(store.threadsDirectory, { recursive: true })
  writeFileSync(store.path(id), JSON.stringify({ id, messages, ...extra }))
}

describe('búsqueda en el historial del chat general', () => {
  it('encuentra mensajes lejanos y sus dos vecinos, con la grafía original y el ID exacto', async () => {
    const messages = [
      newMessage('user', '¿Cómo la compruebo?'),
      newMessage('assistant', 'Probemos la hipo\u0301tesis\n   nula primero.', { id: 'respuesta' }),
      newMessage('user', '¿Con qué datos?'),
      ...Array.from({ length: 150 }, () => newMessage('assistant', 'Algo distinto.'))
    ]
    store.save(newThread({ id: 'estadistica', title: 'Hipótesis nula', messages }))
    expect(await searchHistory(store, ' HIPOTESIS   NULA ')).toEqual({ more: false, hits: [{
      threadId: 'estadistica', messageId: 'respuesta', role: 'assistant', threadTitle: 'Hipótesis nula', date: messages[1].date,
      before: 'Probemos la ', match: 'hipótesis nula', after: ' primero.',
      previous: { role: 'user', text: '¿Cómo la compruebo?' }, next: { role: 'user', text: '¿Con qué datos?' }
    }] })
  })

  it('conserva signos literales, ligaduras y emoji, limita el pasaje y admite búsquedas en chino', async () => {
    const text = '🧪'.repeat(150) + ' aﬁnidad 100%_[+] 物理学 ' + '🧬'.repeat(140)
    store.save(newThread({ id: 'ciencia', messages: [newMessage('user', text)] }))
    const result = await searchHistory(store, 'AFINIDAD 100%_[+]')
    expect(result.hits[0]?.match).toBe('aﬁnidad 100%_[+]')
    expect(result.hits[0]?.before).toMatch(/^…(🧪)+ $/u)
    expect(result.hits[0]?.after).toMatch(/^ 物理学 (🧬)+…$/u)
    expect((await searchHistory(store, '物理')).hits[0]?.match).toBe('物理')
    expect((await searchHistory(store, '.*')).hits).toEqual([])
  })

  it('busca en el título cuando no hay coincidencia en los mensajes, sin inventar un ancla', async () => {
    store.save(newThread({ id: 'e1', title: 'Química orgánica' }))
    expect((await searchHistory(store, 'quimica')).hits).toEqual([{
      threadId: 'e1', role: 'title', before: '', match: 'Química', after: ' orgánica'
    }])
  })

  it('no expone herramientas, campos del proveedor, avisos, adjuntos, errores ni notas internas como texto o contexto', async () => {
    const secret = 'privadisimo'
    const hidden = { id: 'privado', role: 'assistant', text: secret }
    save('visibilidad', [
      { id: 'figura', role: 'user', text: secret, context: { blockID: 'b', markedFigure: { studentText: 'Mira aquí', context: secret } } },
      ...['tool', 'system', 'developer', 'student', 'tutor', 'internal'].map((role) => ({ ...hidden, role })),
      ...['hidden', 'internal', 'incognito', 'private', 'failed', 'origin', 'toolCallId', 'toolName', 'turnRootID'].map((flag) => ({ ...hidden, [flag]: true })),
      { ...hidden, role: 'user', context: { blockID: 'b' } },
      {
        id: 'visible', role: 'assistant', text: [
          'Explicación', '<think>privadisimo</think>', '<tool_call x="yes">privadisimo</tool_call>',
          '~~~aula-block', '{"dato": "privadisimo"}', '~~~', '~~~python', 'print(2)', '~~~',
          'sk-proj-privadisimo1234567890abcde', '<｜DSML｜function_calls>privadisimo'
        ].join('\n'),
        provider: secret, attachments: [{ name: secret }], notices: [secret], citations: [{ title: secret }],
        steps: [{ detail: secret }], cards: [{ body: secret }], mentions: [{ title: secret }], context: { selection: secret }
      },
      { ...hidden, text: '<analysis>privadisimo' },
      newMessage('user', '¿Sigo?')
    ], { title: 'Resumen sk-proj-privadisimo1234567890abcde' })
    expect((await searchHistory(store, secret)).hits).toEqual([])
    const report = await searchHistory(store, 'explicacion')
    expect(JSON.stringify(report)).not.toContain(secret)
    expect(report.hits[0]).toMatchObject({ previous: { text: 'Mira aquí' }, next: { text: '¿Sigo?' } })
    expect(report.hits[0]?.after).toContain('print(2)')
    expect((await searchHistory(store, 'mira')).hits[0]?.messageId).toBe('figura')
  })

  it('ignora otros ámbitos, hilos privados, borradores, archivos rotos, enlaces y copias sin modificar el disco', async () => {
    const messages = [newMessage('user', 'excluido')]
    for (const flag of ['hidden', 'internal', 'private', 'incognito']) save(flag, messages, { [flag]: true })
    save('tutor', messages, { courseID: 'curso' })
    save(UPDATES_THREAD, messages)
    save('distinto', messages, { id: 'invalido' })
    const other = join(root, 'Packs', 'curso', 'chats')
    mkdirSync(other, { recursive: true })
    const body = JSON.stringify({ id: 'otro', messages })
    writeFileSync(join(other, 'otro.json'), body)
    if (process.platform !== 'win32') symlinkSync(join(other, 'otro.json'), store.path('otro'))
    for (const name of ['.index.json', '.partial-otro.draft', '.otro.json.bak']) {
      writeFileSync(join(store.threadsDirectory, name), body)
    }
    writeFileSync(store.path('otro-roto'), '{')
    const initial = readdirSync(store.threadsDirectory)
    expect(await searchHistory(store, 'excluido')).toEqual({ hits: [], more: false })
    expect(readdirSync(store.threadsDirectory)).toEqual(initial)
  })

  it('pagina sin repetir, conserva vecinos en el corte y no depende de un índice tras borrar', async () => {
    const messages = Array.from({ length: CHAT_HISTORY_PAGE + 2 }, (_, i) => newMessage('user', 'Caso ' + i, { id: String(i) }))
    store.save(newThread({ id: 'casos', messages }))
    const first = await searchHistory(store, 'caso')
    expect(first.more).toBe(true)
    expect(first.hits).toHaveLength(CHAT_HISTORY_PAGE)
    expect(first.hits.at(-1)).toMatchObject({ messageId: '2', previous: { text: 'Caso 1' } })
    const last = await searchHistory(store, 'caso', CHAT_HISTORY_PAGE)
    expect(last.more).toBe(false)
    expect(last.hits.map((h) => h.messageId)).toEqual(['1', '0'])
    expect(last.hits[0].next?.text).toBe('Caso 2')
    store.delete('casos')
    expect((await searchHistory(store, 'caso')).hits).toEqual([])
  })

  it('permite cancelar, descarta consultas fuera de límites y no crea el directorio si falta', async () => {
    const empty = { hits: [], more: false }
    expect(await searchHistory(store, 'nada')).toEqual(empty)
    expect(readdirSync(root)).toEqual([])
    save('cancelar', [newMessage('user', 'resultado')])
    const controller = new AbortController()
    const response = searchHistory(store, 'resultado', 0, controller.signal)
    controller.abort()
    expect(await response).toEqual(empty)
    for (const query of [' ', '', '\u0301', 'x'.repeat(CHAT_HISTORY_QUERY + 1)]) expect(await searchHistory(store, query)).toEqual(empty)
    for (const offset of [-2, 0.2, Infinity]) expect(await searchHistory(store, 'resultado', offset)).toEqual(empty)
  })
})

it('busca fórmulas antes de cortar los pasajes, conserva precios y código y muestra las raíces y fracciones', async () => {
  const msg = 'Calcula $$l = \\sqrt{A}$$. Vale $5 o $10. Después usa $\\frac{x+1}{2}$ y \\(\\sqrt[3]{27}\\).'
  store.save(newThread({ id: 'math', messages: [newMessage('assistant', msg), newMessage('user', '~~~py\nprint("\\sqrt{9}")\n~~~')] }))
  const [hit] = (await searchHistory(store, '√A')).hits
  expect(hit).toMatchObject({ match: '√A', before: 'Calcula l = ', after: '. Vale $5 o $10. Después usa (x+1)/2 y ∛27.', next: { text: '~~~py print("\\sqrt{9}") ~~~' } })
  expect((await searchHistory(store, '\\sqrt{A}')).hits).toEqual([hit])
})
