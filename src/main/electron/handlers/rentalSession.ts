import { BrowserWindow, dialog, type WebContents } from 'electron'
import { tr } from '@shared/ai/i18n'
import { RentalSession } from '@main/services/ai/rentalSession'
import { AulaError } from '@main/services/errors'
import { handle, type RpcContext } from '../rpc'

function allowLocal(ctx: RpcContext): WebContents {
  if (ctx.remote || !ctx.sender || ctx.sender.isDestroyed()) throw new AulaError('forbidden', 'VRAMfarm')
  return ctx.sender
}

async function confirmStop(sender: WebContents, id: number): Promise<boolean> {
  const win = BrowserWindow.fromWebContents(sender)
  if (!win || win.isDestroyed()) return false
  const result = await dialog.showMessageBox(win, {
    type: 'warning',
    message: tr(`¿Detener la instancia #${id} de VRAMfarm?`, `Stop VRAMfarm instance #${id}?`, `要停止 VRAMfarm 实例 #${id} 吗？`),
    detail: tr(
      'Se interrumpirán las tareas. Podrías perder archivos del servidor. Guarda una copia antes de continuar. Sigue pendiente el cargo mínimo de 15 minutos si la instancia llegó a arrancar.',
      'Running jobs will end. You may lose server files. Save a copy before continuing. A 15-minute minimum charge still applies if the instance started.',
      '正在运行的任务将中断，服务器上的文件可能丢失。请先备份。如果实例已启动，仍需支付至少 15 分钟的费用。'
    ),
    buttons: [tr('Cancelar', 'Cancel', '取消'), tr('Detener instancia', 'Stop instance', '停止实例')],
    defaultId: 0, cancelId: 0, noLink: true
  })
  return result.response === 1
}

export function registerRentalSessions(): void {
  const sessions = new WeakMap<WebContents, RentalSession>()
  function session(ctx: RpcContext): RentalSession {
    const sender = allowLocal(ctx)
    const existing = sessions.get(sender)
    if (existing) return existing
    const fresh = new RentalSession()
    const reset = () => fresh.disconnect()
    sender.once('destroyed', reset)
    sender.on('render-process-gone', reset)
    sender.on('did-start-navigation', (event) => { if (event.isMainFrame && !event.isSameDocument) reset() })
    sessions.set(sender, fresh)
    return fresh
  }
  handle('ai.rentalConnect', (args, ctx) => session(ctx).connect(args?.session, args?.token))
  handle('ai.rentalRefresh', (args, ctx) => session(ctx).refresh(args?.session))
  handle('ai.rentalDisconnect', (args, ctx) => session(ctx).disconnect(args?.session))
  handle('ai.rentalTunnel', (args, ctx) => session(ctx).tunnel(args?.session, args?.id))
  handle('ai.rentalStop', (args, ctx) => session(ctx).stop(args?.session, args?.id, (id) => confirmStop(ctx.sender, id)))
}
