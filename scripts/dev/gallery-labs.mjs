// Publish real, offline-capable exports. Use the app's compiler, artwork and CSP without a second player.
import { createServer } from 'vite'
import { join, resolve } from 'node:path'
import { writeFileSync } from 'node:fs'

export async function exportLabs(dest) {
  const vite = await createServer({
    configFile: false, appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    resolve: { alias: { '@shared': resolve('src/shared'), '@engine': resolve('src/engine') } }
  })
  try {
    const { pageHTML } = await vite.ssrLoadModule('/src/main/services/figures/page.ts')
    const { gardenProject } = await vite.ssrLoadModule('/src/engine/drawing/gardenProject.ts')
    const { sceneExample } = await vite.ssrLoadModule('/src/engine/drawing/sceneExamples.ts')
    const { sceneSpec } = await vite.ssrLoadModule('/src/shared/schema/scene.ts')
    const { labCatalog } = await vite.ssrLoadModule('/src/engine/drawing/labCatalog.ts')
    for (const language of ['en', 'es']) {
      const t = (es, en) => language === 'es' ? es : en
      const chapter = experiment => {
        const { title, scenes } = labCatalog(experiment, t)
        return { title, scenes, lab: { experiment } }
      }
      const illustrated = id => {
        const recipe = sceneExample(id, language)
        return {
          title: recipe.title, lab: sceneSpec(recipe, recipe.labels.length),
          scenes: recipe.labels.map((title, i) => ({ title, asset: recipe.assets[i], caption: recipe.captions[i] }))
        }
      }
      const studio = {
        title: t('Seis experimentos para probar', 'Six experiments to try'), language,
        pages: [chapter('balance'), chapter('dilution'), chapter('wave'), illustrated('rhythm'), illustrated('tense'), illustrated('press')]
      }
      writeFileSync(join(dest, 'garden-' + language + '.html'), pageHTML(gardenProject(language)))
      writeFileSync(join(dest, 'studio-' + language + '.html'), pageHTML(studio))
    }
  } finally {
    await vite.close()
  }
}
