import { describe, expect, it } from 'vitest'
import { replyText } from './visibleReply'

describe('fragmentos visibles de una respuesta', () => {
  it('mantiene el código como código al citarlo y omite los datos de elementos visuales', () => {
    const code = ['~~~python', 'print(2 + 2)', '~~~'].join('\n')
    expect(replyText('Ejemplo\n' + code + '\n~~~aula-block\n{"data":"privado"}\n~~~')).toBe('Ejemplo\n' + code)
    expect(replyText('A\n~~~mimir-slides\nprivado')).toBe('A')
  })

  it('descarta llamadas, notas anidadas y cortes de flujo sin filtrar el resto de una nota', () => {
    const hidden = '<think>privado<think>dato</think>privado</think>'
    expect(replyText('uno' + hidden + 'dos')).toBe('uno dos')
    expect(replyText('uno<tool_calls><tool_call>dato</tool_call></tool_calls>dos')).toBe('uno dos')
    for (const tail of ['<analysis>dato', '<|DSML|function_calls>dato', '<tool_call id="dato"', '\n~~~tool_result\ndato\n~~~']) {
      expect(replyText('antes' + tail).trim()).toBe('antes')
    }
  })
})
