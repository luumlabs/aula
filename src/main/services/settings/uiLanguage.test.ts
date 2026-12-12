import { afterEach, describe, expect, it } from 'vitest'
import { applyUILanguage, resolveUILanguage, uiLanguage } from './uiLanguage'
import { interfaceLocale } from '@shared/settings/interfaceLanguage'
import { AppLanguage } from '@engine/base/language'
import { tr } from '@shared/ai/i18n'

describe('idioma de la interfaz en el proceso principal', () => {
  afterEach(() => { applyUILanguage('es', 'es-ES') })

  it('los campos nativos usan la región de la interfaz solo cuando hay una elección explícita', () => {
    expect(interfaceLocale('zh-CN')).toBe('zh-CN')
    expect(interfaceLocale('en')).toBe('en-US')
    expect(interfaceLocale('es')).toBe('es-ES')
    for (const language of ['system', '', 'zh-Hant', null, { language: 'es' }]) {
      expect(interfaceLocale(language)).toBeUndefined()
    }
  })

  it('resuelve «system» como la interfaz: español solo si el sistema es español', () => {
    expect(resolveUILanguage('system', 'es-MX')).toBe('es')
    expect(resolveUILanguage('system', 'en-US')).toBe('en')
    expect(resolveUILanguage('system', 'fr-FR')).toBe('en')
    expect(resolveUILanguage('system', 'de')).toBe('en')
    expect(resolveUILanguage('system', '')).toBe('en')
    expect(resolveUILanguage('es', 'en-US')).toBe('es')
    expect(resolveUILanguage('en', 'es-ES')).toBe('en')
  })

  it('un Mac en francés con «system» da inglés en tr(), en las listas y en uiLanguage()', () => {
    applyUILanguage('system', 'fr-FR')
    expect(uiLanguage()).toBe('en')
    expect(tr('Hola', 'Hello')).toBe('Hello')
    expect(AppLanguage.list(['Canvas', 'Moodle'])).toBe('Canvas and Moodle')
  })

  it('reconoce chino simplificado sin sustituir el tradicional ni una elección explícita', () => {
    for (const tag of ['zh', 'zh-CN', 'zh_SG', 'zh-Hans-CN']) expect(resolveUILanguage('system', tag)).toBe('zh-CN')
    for (const tag of ['zh-TW', 'zh-Hant-CN', 'zh-HK', 'zh-MO']) expect(resolveUILanguage('system', tag)).toBe('en')
    expect(applyUILanguage('zh-CN', 'es-ES')).toBe('zh-CN')
    expect(AppLanguage.code).toBe('zh-CN')
    expect(tr('Hola', 'Hello', '你好')).toBe('你好')
    expect(tr('Hola', 'Hello')).toBe('Hello')
    expect(resolveUILanguage('es', 'zh-CN')).toBe('es')
  })

  it('en español une con «y»', () => {
    applyUILanguage('es', 'es-ES')
    expect(tr('Hola', 'Hello')).toBe('Hola')
    expect(AppLanguage.list(['Canvas', 'Moodle'])).toBe('Canvas y Moodle')
  })
})
