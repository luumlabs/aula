// Fixed public destinations shared by the desktop menu and the device UI.
export function projectLinks(language: string) {
  const es = language.toLowerCase().startsWith('es')
  return {
    website: 'https://luumlabs.github.io/aula/' + (es ? 'es.html' : ''),
    faro: 'https://github.com/luumlabs/Faro' + (es ? '/blob/main/README.es.md' : '')
  }
}
