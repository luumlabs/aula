import type { AgentTool } from '../ai/model'

// Solo cambia las fichas que recibe el modelo. El ejecutor conserva las mismas herramientas,
// permisos y confirmaciones. La selección vive en este turno, nunca en otro chat.
export function compactTools(tools: AgentTool[]) {
  const core = new Set(['simulate', 'compose_visual', 'graph_function', 'calculate', 'load_tool'])
  const names = [...new Set(tools.map((t) => t.name).filter((n) => !core.has(n)))]
  let current = ''
  const load: AgentTool = {
    name: 'load_tool',
    description: 'Select a tool from the list. Its full schema will be available on your next turn. Does not perform the action.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', enum: names } }, required: ['name'], additionalProperties: false },
    run({ name }) {
      if (typeof name !== 'string' || !names.includes(name)) return { isError: true, text: 'Choose a tool name from the list.' }
      current = name
      return 'Ready. Call ' + current + ' with the required arguments.'
    }
  }
  return { tools: [...tools, load], visible: (name: string) => core.has(name) || current === name }
}
