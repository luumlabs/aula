// Pistas de vocabulario para modelos pequeños. Solo se adjunta una fila cuando coincide
// con la petición. Las relaciones y explicaciones las sigue escribiendo el modelo.
const vocabulary: [RegExp, string, string, string][] = [
  [/\b(?:ciclo del agua|ciclo hidrologico|water cycle|hydrologic(?:al)? cycle)\b|水循环/,
    'evaporación, transpiración, condensación, precipitación, infiltración, escorrentía',
    'evaporation, transpiration, condensation, precipitation, infiltration, runoff',
    '蒸发、蒸腾、凝结、降水、下渗、地表径流'],
  [/\b(?:sistema solar|solar system)\b|太阳系/,
    'Sol, Tierra, Luna, órbita, asteroide, cometa',
    'Sun, Earth, Moon, orbit, asteroid, comet',
    '太阳、地球、月球、轨道、小行星、彗星'],
  [/\b(?:fotosintesis|photosynthesis)\b|光合作用/,
    'luz, clorofila, dióxido de carbono, agua, glucosa, oxígeno',
    'light, chlorophyll, carbon dioxide, water, glucose, oxygen',
    '光、叶绿素、二氧化碳、水、葡萄糖、氧气'],
  [/\b(?:circuitos? electricos?|electric(?:al)? circuits?)\b|电路/,
    'pila, conductor, corriente, voltaje, resistencia, interruptor',
    'battery, conductor, current, voltage, resistance, switch',
    '电池、导体、电流、电压、电阻、开关'],
  [/\b(?:ondas? sonoras?|sound waves?|acustica|acoustics)\b|声波|声学/,
    'frecuencia, tono, amplitud, intensidad, longitud de onda, medio',
    'frequency, pitch, amplitude, intensity, wavelength, medium',
    '频率、音调、振幅、声强、波长、介质'],
  [/\b(?:oferta y demanda|supply and demand)\b|供求关系/,
    'oferta, demanda, precio, equilibrio, excedente, escasez',
    'supply, demand, price, equilibrium, surplus, shortage',
    '供给、需求、价格、均衡、过剩、短缺'],
  [/\b(?:recursos literarios|figuras retoricas|literary devices|figures of speech)\b|修辞手法/,
    'metáfora, símil, personificación, hipérbole, aliteración, anáfora',
    'metaphor, simile, personification, hyperbole, alliteration, anaphora',
    '暗喻、明喻、拟人、夸张、排比、反复']
]

export function studyVocabulary(text: string, language: 'es' | 'en' | 'zh-CN'): string {
  const query = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const match = vocabulary.find(([topic]) => topic.test(query))
  if (!match) return ''
  return language === 'es' ? ' Vocabulario sugerido si encaja con la petición: ' + match[1] + '.'
    : language === 'zh-CN' ? ' 可按需选用这些概念：' + match[3] + '。' : ' If relevant to the request, use these as the concepts in order, two per page: ' + match[2] + '.'
}
