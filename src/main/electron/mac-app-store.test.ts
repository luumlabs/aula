import { describe, expect, it, vi } from 'vitest'

const ipc = vi.hoisted(() => ({ handle: vi.fn(), on: vi.fn() }))
const provider = vi.hoisted(() => ({ id: 'anthropic' }))
vi.mock('electron', () => ({ ipcMain: ipc, BrowserWindow: { getAllWindows: () => [] } }))
vi.mock('@shared/distribution', () => ({ macAppStore: true }))
vi.mock('@main/services/ai/recipients', () => ({
  currentAIRecipients: async () => [{ id: provider.id, name: provider.id, uses: ['answers'] }]
}))
vi.mock('./updates', () => ({ updateState: () => ({ status: 'idle' }), startUpdates: vi.fn() }))

describe('Mac App Store', () => {
  it('no arranca el actualizador ni expone instalaciones y valida al destinatario en el proceso principal', async () => {
    const { installRpc, setTrustedPage, trustWebContents, handle } = await import('./rpc')
    const updates = await import('./handlers/updates')
    const { startUpdates } = await import('./updates')
    const send = vi.fn()
    installRpc()
    updates.register()
    expect(startUpdates).not.toHaveBeenCalled()
    handle('chat.send', send)
    setTrustedPage((url) => url === 'app://aula/index.html')
    const mainFrame = { processId: 1, routingId: 7, url: 'app://aula/index.html' }
    const sender = { id: 4, mainFrame, once: vi.fn() }
    trustWebContents(sender as never)
    const call = (method: string, args?: unknown) => ipc.handle.mock.calls[0][1]({ sender, senderFrame: mainFrame }, method, args)
    for (const method of ['updates.check', 'updates.install', 'updates.openDownloadPage']) {
      expect(await call(method)).toMatchObject({ ok: false, error: { code: 'unknown_method' } })
    }
    expect(await call('ai.consent')).toMatchObject({ ok: true, value: { needed: true } })
    expect(await call('chat.send')).toMatchObject({ ok: false, error: { code: 'ai_consent' } })
    expect(send).not.toHaveBeenCalled()
    expect(await call('ai.acceptConsent', { ids: ['anthropic'] })).toMatchObject({ ok: true, value: { needed: false } })
    expect(await call('chat.send')).toMatchObject({ ok: true })
    provider.id = 'openai'
    expect(await call('chat.send')).toMatchObject({ ok: false, error: { code: 'ai_consent' } })
    expect(send).toHaveBeenCalledTimes(1)
  })
})
