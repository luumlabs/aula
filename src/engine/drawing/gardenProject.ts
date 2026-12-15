// Un recorrido de ejemplo que se puede reorganizar y exportar igual que cualquier otro proyecto.
import type { StudyChapter, StudyCheck } from '@shared/schema/study'
import { sceneSpec } from '@shared/schema/scene'
import { sceneExample } from './sceneExamples'
import { labCatalog } from './labCatalog'

export function gardenProject(language: string) {
  const t = (es: string, en: string, zh: string) => language === 'es' ? es : language === 'zh-CN' ? zh : en
  const chapter = (experiment: 'area' | 'solar', check: StudyCheck): StudyChapter => {
    const preset = labCatalog(experiment, t)
    return { title: preset.title!, scenes: preset.scenes!, lab: { experiment }, check }
  }
  const tree = sceneExample('orchard', language)
  const pages: StudyChapter[] = [
    chapter('area', {
      question: t('El huerto mide 4 m por 6 m. Si un lado pasa a medir 3 m, ¿cuánto debe medir el otro para conservar la superficie?',
        'Your garden measures 4 m by 6 m. If one side is now 3 m long, how long must the other side be to keep the same area?',
        '花园原来长 6 米、宽 4 米。现在一条边是 3 米，另一条边需要多长才能保持面积不变？'),
      options: ['6 m', '7 m', '8 m'], answer: 3,
      explanation: t('Las dos parcelas ocupan 24 m². Compruébalo al mover las esquinas.', 'Both plots cover 24 m². Move the corners to compare them.', '两块地的面积都是 24 平方米。拖动顶点比较一下。')
    }),
    chapter('solar', {
      question: t('El panel del huerto apunta al sol. Si una rama bloquea el 30 % de la luz, ¿qué brillo alcanza la bombilla en este modelo?',
        'The garden panel faces the sun. A branch blocks 30% of the light. How bright is the bulb in this model?',
        '花园的太阳能板正对太阳。树枝挡住了 30% 的光，这个模型中灯泡的亮度是多少？'),
      options: ['30%', '70%', '100%'], answer: 2,
      explanation: t('Al coincidir los ángulos se aprovecha toda la luz disponible. Queda el 70 %.',
        'Matching the two angles lets the panel use all the remaining light, which is 70%.', '两个角度相同，面板能用上全部剩余的光，也就是 70%。')
    }),
    {
      title: tree.title, lab: sceneSpec(tree, tree.labels.length),
      scenes: tree.labels.map((title, i) => ({ title, asset: tree.assets[i], caption: tree.captions[i] })),
      check: {
        question: t('El árbol ya recibe mucha luz y casi nada de agua. ¿Qué probarías primero para aumentar la cosecha en este modelo?',
          'The tree has plenty of light and almost no water. What would you try first to improve the harvest in this model?',
          '果树的光照充足，但几乎没有水。在这个模型中，要提高产量，应该先试什么？'),
        options: [t('Aumentar el riego', 'Water the tree', '增加浇水量'), t('Dar más luz', 'Add more light', '增加光照'), t('Reducir el riego', 'Use less water', '减少浇水量')],
        answer: 1,
        explanation: t('El agua limita el crecimiento. Mantén fija la luz y compara la cosecha con dos niveles de riego.',
          'Water limits growth here. Keep light fixed and compare the harvest at two water levels.', '现在限制生长的是水。保持光照不变，比较两种浇水量下的收成。')
      }
    }
  ]
  return { title: t('Un huerto solar', 'A solar garden', '阳光果园'), language, pages }
}
