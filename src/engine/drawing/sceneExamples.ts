// These are ordinary authoring requests. No subject-specific branches in the renderer.
export const sceneIds = ['orchard', 'rhythm', 'tense', 'press'] as const
export type Example = (typeof sceneIds)[number]
export function sceneExample(id: Example, language: string) {
  const t = (es: string, en: string, zh: string) => (language === 'es' ? es : language === 'zh-CN' ? zh : en)
  const labels = (es: string, en: string, zh: string) => t(es, en, zh).split('|')
  switch (id) {
    case 'orchard':
      return {
        kind: 'scene',
        setting: 'nature',
        title: t('Un huerto de manzanos', 'An apple orchard', '苹果园'),
        labels: labels('Agua|Luz|Manzano|Cosecha', 'Water|Light|Apple tree|Harvest', '水|光|苹果树|收成'),
        assets: ['rain', 'sun', 'tree', 'apple'],
        controls: [{ start: 75 }, { start: 80 }],
        responses: [
          {
            rule: 'both',
            effect: 'grow',
            frames: ['seed', 'sprout', 'tree', 'tree'],
            states: labels('Semilla|Brote|Árbol joven|Árbol adulto', 'Seed|Sprout|Sapling|Mature tree', '种子|幼苗|小树|成树')
          },
          {
            rule: 'both',
            effect: 'count',
            states: labels('Sin fruta|Escasa|Moderada|Abundante', 'No fruit|Small|Moderate|Abundant', '没有果实|少量|中等|丰富')
          }
        ],
        captions: [
          t('Las raíces absorben este recurso del suelo.', 'Roots absorb this resource from soil.', '根从土壤中吸收这种资源。'),
          t('Aporta energía para la fotosíntesis.', 'It provides energy for photosynthesis.', '为光合作用提供能量。'),
          t(
            'El crecimiento depende de varios recursos juntos.',
            'Growth depends on several resources together.',
            '生长依赖多种资源共同作用。'
          ),
          t(
            'La cantidad de fruta representa un resultado posible.',
            'The amount of fruit stands for a possible outcome.',
            '果实的数量代表一种可能的结果。'
          )
        ],
        explanation: t(
          'Ensayo conceptual con dos recursos limitantes. Supone un intervalo sin excesos y omite el clima, el suelo y la edad real del árbol.',
          'A conceptual model of two limiting resources. It assumes no excess and omits climate, soil and the tree’s actual age.',
          '两个限制因素的概念模型，假设资源不过量，不考虑气候、土壤和树龄。'
        )
      }
    case 'rhythm':
      return {
        kind: 'scene',
        setting: 'paper',
        title: t('¿Cuánto dura el compás?', 'How long is a bar?', '一小节有多长？'),
        labels: labels('Tempo|Pulsos|Un pulso|Duración', 'Tempo|Beats|One beat|Duration', '速度|拍数|每拍时长|总时长'),
        assets: ['note', 'speaker', 'clock', 'wave'],
        controls: [
          { min: 60, max: 160, start: 100, unit: 'BPM' },
          { min: 2, max: 4, start: 4, stops: ['2', '3', '4'] }
        ],
        responses: [
          { rule: '60/x', unit: 's', effect: 'turn' },
          { rule: 'a*k', unit: 's', effect: 'grow' }
        ],
        captions: [
          t('Indica los pulsos que caben en un minuto.', 'This tells you the beats per minute.', '表示每分钟的拍数。'),
          t('Es la cantidad que contiene cada compás.', 'How many beats fit in each bar.', '每小节的拍数。'),
          t('Se obtiene dividiendo 60 segundos por el tempo.', 'Divide 60 seconds by the tempo.', '用 60 秒除以速度。'),
          t(
            'Se calcula multiplicando la duración del pulso por el número de pulsos.',
            'Multiply seconds per beat by the beat count.',
            '每拍时长乘以拍数。'
          )
        ],
        explanation: t(
          'El tempo es constante. A 120 BPM un pulso dura medio segundo. ¿Cuánto duran tres pulsos?',
          'The tempo is constant. At 120 BPM a beat takes half a second. How long are three beats?',
          '速度固定。120 BPM 时每拍半秒，三拍多长？'
        )
      }
    case 'tense':
      return {
        kind: 'scene',
        setting: 'paper',
        title: t('El tiempo cambia la frase', 'Time changes a sentence', '时间与句子'),
        labels: labels('Momento|Verbo|Frase', 'Time|Verb|Sentence', '时间|动词|句子'),
        assets: ['clock', 'pen', 'message'],
        controls: [{ stops: labels('Ayer|Hoy|Mañana', 'Yesterday|Today|Tomorrow', '昨天|今天|明天'), start: 1 }],
        responses: [
          { rule: 'more', effect: 'turn', states: ['walked', 'walk', 'will walk'] },
          {
            rule: 'more',
            effect: 'still',
            states: ['Yesterday I walked home.', 'Today I walk home.', 'Tomorrow I will walk home.'],
            frames: ['moon', 'sun', 'star']
          }
        ],
        captions: [
          t('Sitúa la acción en el tiempo.', 'It tells us when the action takes place.', '它说明动作发生的时间。'),
          t(
            'En inglés puede cambiar de forma o llevar un auxiliar.',
            'In English it can change form or take an auxiliary.',
            '英语中它可以变形或使用助动词。'
          ),
          t('Combina sujeto, acción y contexto.', 'It combines subject, action and context.', '它将主语、动作和语境结合起来。')
        ],
        explanation: t(
          'Compara el pasado simple, el presente simple y el futuro con will. Aquí el orden representa momentos, no una cantidad.',
          'Compare the simple past, simple present and future with will. Position marks time, not quantity.',
          '比较一般过去时、一般现在时和 will 表示的将来。位置表示时间，不是数量。'
        )
      }
    case 'press':
      return {
        kind: 'scene',
        setting: 'city',
        title: t('Un taller de impresión', 'A print workshop', '印刷作坊'),
        labels: labels('Prensas|Horas|Hojas|Cuadernos', 'Presses|Hours|Sheets|Booklets', '印刷机|小时|纸张|小册子'),
        assets: ['factory', 'clock', 'scroll', 'book'],
        controls: [
          { min: 1, max: 4, start: 2, stops: ['1', '2', '3', '4'] },
          { min: 1, max: 5, start: 3, stops: ['1', '2', '3', '4', '5'] }
        ],
        responses: [
          { rule: '40*x*k', effect: 'count' },
          { rule: 'a/8', effect: 'grow' }
        ],
        captions: [
          t('Trabajan en paralelo al mismo ritmo.', 'These machines work in parallel at the same rate.', '这些机器以相同速度并行工作。'),
          t('Miden el tiempo durante el que funciona el taller.', 'The time the workshop operates.', '作坊的工作时间。'),
          t(
            'Cada máquina produce cuarenta por hora en este ejemplo.',
            'Each machine produces forty per hour in this example.',
            '本例中每台机器每小时生产四十张。'
          ),
          t('Cada ejemplar usa ocho hojas.', 'Each copy uses eight sheets.', '每本使用八张纸。')
        ],
        explanation: t(
          'Taller imaginario, sin desperdicio. Cada prensa imprime 40 hojas por hora. Los números son exactos para este supuesto. Las figuras ilustran niveles.',
          'A fictional workshop with no waste. Each press prints 40 sheets an hour. The numbers are exact for these assumptions. The pictures show relative levels.',
          '假设每台机器每小时印四十张，没有损耗。图示只表示相对水平。'
        )
      }
  }
}
