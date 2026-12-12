// Los códigos de interfaz son también los nombres de las carpetas de i18next.
export const UI_LANGUAGES = ['es', 'en', 'zh-CN'] as const
export const UI_CHOICES = ['system', ...UI_LANGUAGES] as const
export type UILang = (typeof UI_LANGUAGES)[number]

export function pickLanguage(pref: string | null | undefined, system: string | null | undefined): UILang {
  const tag = (pref && pref !== 'system' ? pref : system || 'en').toLowerCase().replaceAll('_', '-')
  const [base, script] = tag.split('-')
  if (base === 'es') return 'es'
  // No cambiar una interfaz de chino tradicional a simplificado por compartir el prefijo zh.
  if (base === 'zh' && (!script || ['hans', 'cn', 'sg'].includes(script))) return 'zh-CN'
  return 'en'
}

/** Chromium conserva el idioma del equipo con «sistema» o si el ajuste está dañado. */
export function interfaceLocale(preference: unknown): string | undefined {
  switch (preference) {
    case 'es': return 'es-ES'
    case 'en': return 'en-US'
    case 'zh-CN': return 'zh-CN'
    default: return undefined
  }
}
