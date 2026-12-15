// Vectores dispersos calculados sobre el conjunto visible. No se guardan ni salen del equipo.
// Los trigramas toleran erratas; los ejes compartidos conectan vocabulario de estudio entre idiomas.
import { fold } from '@engine/assistant'

const groups = [
  'quiz quizzes exam exams examination midterm midterms test tests examen examenes parcial parciales prueba pruebas evaluacion 考试 测验 期中 期末',
  'deadline deadlines submission submissions assignment assignments homework entrega entregas tarea tareas deberes 作业 截止',
  'schedule timetable availability horario horarios disponibilidad 时间表 课表',
  'morning mornings mananas 上午 早上', 'evening evenings night nights noche noches 晚上 夜间',
  'goal goals target targets objetivo objetivos meta metas 目标',
  'diagram diagrams charts chart drawings drawing graphs graph visual visuals illustrations illustration graficas grafica grafico graficos dibujos dibujo ilustraciones ilustracion esquema esquemas diagramas diagrama 图解 图示 图表 插图',
  'examples example ejemplos ejemplo 例子 示例 举例',
  'flashcard flashcards fichas tarjetas 卡片 闪卡',
  'practice exercises exercise drills practicar practica ejercicios ejercicio 练习 习题',
  'mistake mistakes errors error errores fallos fallo 错误 易错',
  'difficulty difficulties hard struggle struggles difficult dificultad dificultades cuesta dificil 难点 困难',
  'brief concise short shorter corta cortas cortos corto breve breves conciso concisa 简短 简洁',
  'english ingles 英语 英文', 'spanish espanol castellano 西班牙语', 'mandarin chinese chino 中文 汉语',
  'biology biologia 生物 生物学', 'photosynthesis fotosintesis 光合作用', 'cell cells celula celulas 细胞',
  'chemistry quimica 化学', 'physics fisica 物理 物理学', 'electricity electricidad 电学 电力',
  'mathematics math maths matematicas matematica mates 数学', 'algebra 代数', 'geometry geometria 几何',
  'fraction fractions fraccion fracciones 分数', 'equation equations ecuacion ecuaciones 方程 方程式',
  'trigonometry trig trigonometria 三角函数 三角学', 'calculus calculo 微积分',
  'derivative derivatives derivadas derivada derivar 导数 求导', 'integrals integral integrales integrar 积分',
  'probability probabilidad 概率', 'statistics estadistica 统计 统计学',
  'programming coding programacion programar 编程', 'history historia 历史', 'geography geografia 地理',
  'economics economia 经济 经济学', 'music musica 音乐', 'anatomy anatomia 解剖 解剖学'
]
const concepts = new Map(groups.flatMap((g, i) => g.split(' ').map(w => [w, '@' + i] as const)))
const zh = [...concepts.keys()].filter(w => /\p{Script=Han}/u.test(w))

function features(text: string, terms: ReadonlySet<string>): Set<string> {
  const out = new Set<string>()
  for (const w of fold(text).split(' ')) {
    const key = concepts.get(w)
    if (key) out.add(key)
  }
  if (/\p{Script=Han}/u.test(text)) {
    for (const word of zh) if (text.includes(word)) out.add(concepts.get(word)!)
  }
  for (const t of terms) {
    if (t.length < 5 || t.length > 48 || /\d/u.test(t)) continue
    for (let i = 0; i <= t.length - 3; i++) out.add(t.slice(i, i + 3))
  }
  return out
}

/** Coseno TF-IDF (presencia binaria). Una coincidencia suelta de tres letras no abre un recuerdo. */
export function localSimilarities(query: string, q: Set<string>, texts: readonly string[], terms: Set<string>[]): number[] {
  const needle = features(query, q)
  if (!needle.size) return texts.map(() => 0)
  const rows = texts.map((text, i) => features(text, terms[i]))
  const df = new Map<string, number>()
  for (const row of rows) for (const k of row) df.set(k, 1 + (df.get(k) ?? 0))
  const weight2 = (k: string) => (k.startsWith('@') ? 14 : 1) * (1 + Math.log((1 + rows.length) / (1 + (df.get(k) ?? 0)))) ** 2
  let norm = 0
  for (const k of needle) norm += weight2(k)
  return rows.map(row => {
    let dot = 0, den = 0, shared = 0, related = false
    for (const k of row) {
      const weight = weight2(k)
      den += weight
      if (!needle.has(k)) continue
      dot += weight
      if (k.startsWith('@')) related = true
      else shared++
    }
    const cosine = dot / Math.sqrt(norm * den || 1)
    return related || (shared >= 4 && cosine >= 0.29) ? cosine : 0
  })
}
