/** Se fija al compilar el proceso principal y la interfaz, también en las páginas que sirve a dispositivos. */
declare const __AULA_MAC_STORE__: boolean
export const macAppStore = typeof __AULA_MAC_STORE__ !== 'undefined' && __AULA_MAC_STORE__
