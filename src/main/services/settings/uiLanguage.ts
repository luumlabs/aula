// El proceso principal y el renderizador resuelven la misma preferencia de interfaz.
// Lo fija `src/main/index.ts` antes de registrar los handlers, y lo siguen tr(), el motor (matemáticas, química), las
// listas («A y B» / «A and B»), los documentos, el estudio, los diálogos y el menú.
import { aiLocale, type AILocale } from '@shared/ai/i18n'
import { pickLanguage, type UILang } from '@shared/settings/interfaceLanguage'
import { applyEngineLanguage } from '@engine/language'
import { AppLanguage } from '@engine/base/language'
import { getSettings, onSettingsChange } from './index'

export const resolveUILanguage = pickLanguage

/** La región del sistema («es-MX» → «MX»), para formatear listas y fechas dentro de las frases. */
function regionOf(locale: string | null | undefined): string | null {
  const m = /^[a-z]{2,3}[-_]([A-Za-z]{2}|\d{3})\b/.exec(locale ?? '')
  return m ? m[1].toUpperCase() : null
}

/** Fija el idioma en todos los módulos que generan textos. Devuelve el idioma elegido. */
export function applyUILanguage(pref: string | null | undefined, systemLocale: string | null | undefined): UILang {
  const lang = resolveUILanguage(pref, systemLocale)
  applyEngineLanguage(lang)
  AppLanguage.set(lang, regionOf(systemLocale))
  return lang
}

/** Lo llama el arranque una vez: fija el idioma y lo sigue cuando cambian los ajustes. */
export function installUILanguage(systemLocale: () => string): UILang {
  const lang = applyUILanguage(getSettings().general.language, systemLocale())
  onSettingsChange((next, prev) => {
    if (next.general.language !== prev.general.language) applyUILanguage(next.general.language, systemLocale())
  })
  return lang
}

/** Idioma de respaldo para los servicios que solo admiten es/en. */
export function uiLanguage(): AILocale {
  return aiLocale()
}
