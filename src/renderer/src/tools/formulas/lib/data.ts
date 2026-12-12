// Hoja de fórmulas y constantes (contenido multilingüe: es la «chuleta» de la herramienta, no texto de la interfaz).
// Constantes: valores CODATA 2018 (los del SI de 2019 son exactos).

export type Subject = 'math' | 'physics' | 'chemistry'
export interface L10n {
  es: string
  en: string
  'zh-CN': string
}

export interface FormulaEntry {
  id: string
  subject: Subject
  topic: L10n
  name: L10n
  /** La fórmula en LaTeX. Bilingüe cuando lleva palabras o la notación cambia con el idioma (E_c en español, KE en inglés). */
  tex: string | L10n
  /** Cuándo se usa. */
  when: L10n
  /** Qué es cada letra (LaTeX en línea con $…$ no; texto plano con símbolos Unicode). */
  vars?: L10n
}

export interface Constant {
  id: string
  symbol: string
  name: L10n
  /** Valor en LaTeX (con \times10^{}). */
  value: string
  unit: string
  exact?: boolean
}

const T = (es: string, en: string, zh = en): L10n => ({ es, en, 'zh-CN': zh })

/** La fórmula en el idioma de la interfaz (A4-P1-2: «casos favorables» u «op/hip» no van en la hoja en inglés). */
export function texOf(f: Pick<FormulaEntry, 'tex'>, lang: keyof L10n): string {
  return typeof f.tex === 'string' ? f.tex : f.tex[lang]
}

const ALG = T('Álgebra', 'Algebra', '代数')
const GEO = T('Geometría', 'Geometry', '几何')
const TRIG = T('Trigonometría', 'Trigonometry', '三角学')
const CALC = T('Cálculo', 'Calculus', '微积分')
const PROB = T('Probabilidad y estadística', 'Probability and statistics', '概率与统计')
const KIN = T('Cinemática', 'Kinematics', '运动学')
const DYN = T('Dinámica', 'Dynamics', '动力学')
const ENE = T('Trabajo y energía', 'Work and energy', '功和能')
const FLU = T('Fluidos', 'Fluids', '流体')
const OSC = T('Oscilaciones y ondas', 'Oscillations and waves', '振动与波')
const ELEC = T('Electricidad y magnetismo', 'Electricity and magnetism', '电磁学')
const THERMO = T('Termodinámica', 'Thermodynamics', '热力学')
const MOD = T('Física moderna', 'Modern physics', '近代物理')
const STO = T('Mol y estequiometría', 'Moles and stoichiometry', '摩尔与化学计量')
const GAS = T('Gases', 'Gases', '气体')
const SOL = T('Disoluciones', 'Solutions', '溶液')
const TCH = T('Termoquímica y equilibrio', 'Thermochemistry and equilibrium', '热化学与平衡')
const AB = T('Ácidos y bases', 'Acids and bases', '酸和碱')
const ECH = T('Electroquímica y cinética', 'Electrochemistry and kinetics', '电化学与动力学')

export const FORMULAS: FormulaEntry[] = [
  // MARK: Matemáticas
  { id: 'quadratic', subject: 'math', topic: ALG, name: T('Ecuación de segundo grado', 'Quadratic formula', '一元二次方程求根公式'), tex: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}', when: T('Para resolver ax² + bx + c = 0. El discriminante b² − 4ac dice cuántas soluciones reales hay.', 'To solve ax² + bx + c = 0. The discriminant b² − 4ac tells how many real solutions there are.', '解 ax² + bx + c = 0。判别式 b² − 4ac 决定实根个数。') },
  { id: 'vieta', subject: 'math', topic: ALG, name: T('Suma y producto de raíces', 'Sum and product of roots', '根与系数的关系（韦达定理）'), tex: 'x_1 + x_2 = -\\frac{b}{a} \\qquad x_1 x_2 = \\frac{c}{a}', when: T('Para comprobar soluciones o construir una ecuación conociendo sus raíces.', 'To check solutions or build an equation from its roots.', '检验解，或根据已知的根构造方程。') },
  { id: 'binomial', subject: 'math', topic: ALG, name: T('Binomio de Newton', 'Binomial theorem', '二项式定理'), tex: '(a+b)^n = \\sum_{k=0}^{n} \\binom{n}{k} a^{n-k} b^{k}', when: T('Para desarrollar potencias de una suma sin multiplicar a mano.', 'To expand powers of a sum without multiplying by hand.', '展开和的幂，无需逐项相乘。') },
  { id: 'logs', subject: 'math', topic: ALG, name: T('Propiedades de los logaritmos', 'Logarithm rules', '对数运算法则'), tex: '\\log_b(xy) = \\log_b x + \\log_b y \\qquad \\log_b x^n = n\\log_b x \\qquad \\log_b x = \\frac{\\ln x}{\\ln b}', when: T('Para despejar exponentes y cambiar de base.', 'To solve for exponents and change bases.', '求解指数或换底。') },
  { id: 'arith', subject: 'math', topic: ALG, name: T('Progresión aritmética', 'Arithmetic sequence', '等差数列'), tex: 'a_n = a_1 + (n-1)d \\qquad S_n = \\frac{n(a_1 + a_n)}{2}', when: T('Cuando cada término se obtiene sumando la misma diferencia d.', 'When each term adds the same difference d.', '每一项都比前一项增加相同的公差 d。') },
  { id: 'geomseq', subject: 'math', topic: ALG, name: T('Progresión geométrica', 'Geometric sequence', '等比数列'), tex: 'a_n = a_1 r^{n-1} \\qquad S_n = a_1\\frac{1 - r^n}{1 - r}', when: T('Cuando cada término se multiplica por la misma razón r (interés compuesto, crecimiento).', 'When each term is multiplied by the same ratio r (compound interest, growth).', '每一项都等于前一项乘以公比 r，如复利和增长问题。') },
  { id: 'pythagoras', subject: 'math', topic: GEO, name: T('Teorema de Pitágoras', 'Pythagorean theorem', '勾股定理'), tex: 'a^2 + b^2 = c^2', when: T('En triángulos rectángulos: relaciona los catetos con la hipotenusa.', 'In right triangles: relates the legs to the hypotenuse.', '直角三角形两直角边与斜边的关系。') },
  { id: 'distance', subject: 'math', topic: GEO, name: T('Distancia entre dos puntos', 'Distance between two points', '两点间距离'), tex: 'd = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}', when: T('Para medir segmentos en el plano a partir de sus coordenadas.', 'To measure segments in the plane from their coordinates.', '根据平面坐标计算线段长度。') },
  { id: 'line', subject: 'math', topic: GEO, name: T('Recta: pendiente y punto', 'Line: point-slope form', '直线的点斜式'), tex: 'y - y_1 = m(x - x_1) \\qquad m = \\frac{y_2 - y_1}{x_2 - x_1}', when: T('Para escribir la recta que pasa por dos puntos o por un punto con una pendiente.', 'To write the line through two points, or through a point with a given slope.', '已知两点，或已知一点和斜率，求直线方程。') },
  { id: 'circlearea', subject: 'math', topic: GEO, name: T('Círculo', 'Circle', '圆'), tex: T('A = \\pi r^2 \\qquad L = 2\\pi r', 'A = \\pi r^2 \\qquad C = 2\\pi r'), when: T('Área y longitud de la circunferencia de radio r.', 'Area and circumference for radius r.', '半径为 r 的圆的面积和周长。') },
  { id: 'sphere', subject: 'math', topic: GEO, name: T('Esfera', 'Sphere', '球'), tex: 'V = \\tfrac{4}{3}\\pi r^3 \\qquad A = 4\\pi r^2', when: T('Volumen y superficie de una esfera.', 'Volume and surface area of a sphere.', '球的体积和表面积。') },
  { id: 'cylcone', subject: 'math', topic: GEO, name: T('Cilindro y cono', 'Cylinder and cone', '圆柱和圆锥'), tex: T('V_{\\text{cil}} = \\pi r^2 h \\qquad V_{\\text{cono}} = \\tfrac{1}{3}\\pi r^2 h', 'V_{\\text{cyl}} = \\pi r^2 h \\qquad V_{\\text{cone}} = \\tfrac{1}{3}\\pi r^2 h', 'V_{\\text{柱}} = \\pi r^2 h \\qquad V_{\\text{锥}} = \\tfrac{1}{3}\\pi r^2 h'), when: T('Volúmenes de cuerpos de revolución; el cono es un tercio del cilindro.', 'Volumes of solids of revolution; a cone is a third of the cylinder.', '计算旋转体的体积。圆锥的体积是同底等高圆柱的三分之一。') },
  { id: 'sohcahtoa', subject: 'math', topic: TRIG, name: T('Razones trigonométricas', 'Trigonometric ratios', '三角比'), tex: T('\\sin\\alpha = \\frac{\\text{op}}{\\text{hip}} \\quad \\cos\\alpha = \\frac{\\text{cont}}{\\text{hip}} \\quad \\tan\\alpha = \\frac{\\text{op}}{\\text{cont}}', '\\sin\\alpha = \\frac{\\text{opp}}{\\text{hyp}} \\quad \\cos\\alpha = \\frac{\\text{adj}}{\\text{hyp}} \\quad \\tan\\alpha = \\frac{\\text{opp}}{\\text{adj}}', '\\sin\\alpha = \\frac{\\text{对边}}{\\text{斜边}} \\quad \\cos\\alpha = \\frac{\\text{邻边}}{\\text{斜边}} \\quad \\tan\\alpha = \\frac{\\text{对边}}{\\text{邻边}}'), when: T('En un triángulo rectángulo, para pasar de ángulos a lados y al revés.', 'In a right triangle, to go from angles to sides and back.', '在直角三角形中根据角求边，或根据边求角。') },
  { id: 'pythid', subject: 'math', topic: TRIG, name: T('Identidad fundamental', 'Pythagorean identity', '平方关系'), tex: '\\sin^2\\alpha + \\cos^2\\alpha = 1', when: T('Para obtener el seno conociendo el coseno (o al revés) y simplificar.', 'To get the sine from the cosine (or vice versa) and simplify.', '已知余弦求正弦，或已知正弦求余弦。') },
  { id: 'lawsines', subject: 'math', topic: TRIG, name: T('Teorema del seno', 'Law of sines', '正弦定理'), tex: '\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R', when: T('En cualquier triángulo cuando conoces un lado y su ángulo opuesto.', 'In any triangle when you know a side and its opposite angle.', '已知三角形的一边及其对角时使用。') },
  { id: 'lawcos', subject: 'math', topic: TRIG, name: T('Teorema del coseno', 'Law of cosines', '余弦定理'), tex: 'a^2 = b^2 + c^2 - 2bc\\cos A', when: T('Con tres lados, o con dos lados y el ángulo que forman.', 'With three sides, or two sides and the angle between them.', '已知三边或两边及其夹角时使用。') },
  { id: 'addition', subject: 'math', topic: TRIG, name: T('Seno y coseno de una suma', 'Sum formulas', '和角公式'), tex: '\\sin(\\alpha\\pm\\beta) = \\sin\\alpha\\cos\\beta \\pm \\cos\\alpha\\sin\\beta \\\\ \\cos(\\alpha\\pm\\beta) = \\cos\\alpha\\cos\\beta \\mp \\sin\\alpha\\sin\\beta', when: T('Para ángulos que son suma de otros conocidos (75° = 45° + 30°).', 'For angles that are sums of known ones (75° = 45° + 30°).', '求两个已知角之和的三角函数值，如 75° = 45° + 30°。') },
  { id: 'double', subject: 'math', topic: TRIG, name: T('Ángulo doble', 'Double angle', '二倍角公式'), tex: '\\sin 2\\alpha = 2\\sin\\alpha\\cos\\alpha \\qquad \\cos 2\\alpha = \\cos^2\\alpha - \\sin^2\\alpha', when: T('Para simplificar expresiones y resolver ecuaciones trigonométricas.', 'To simplify expressions and solve trigonometric equations.', '化简表达式，求解三角方程。') },
  { id: 'powerrule', subject: 'math', topic: CALC, name: T('Derivadas básicas', 'Basic derivatives', '基本导数'), tex: '(x^n)\' = n x^{n-1} \\quad (e^x)\' = e^x \\quad (\\ln x)\' = \\tfrac{1}{x} \\quad (\\sin x)\' = \\cos x', when: T('Las piezas con las que se derivan casi todas las funciones.', 'The building blocks for differentiating almost any function.', '常用函数求导的基础。') },
  { id: 'chain', subject: 'math', topic: CALC, name: T('Regla de la cadena', 'Chain rule', '链式法则'), tex: '\\big(f(g(x))\\big)\' = f\'(g(x))\\,g\'(x)', when: T('Para derivar funciones compuestas (una dentro de otra).', 'To differentiate composite functions (one inside another).', '对复合函数求导。') },
  { id: 'product', subject: 'math', topic: CALC, name: T('Producto y cociente', 'Product and quotient rules', '乘积与商的求导法则'), tex: '(fg)\' = f\'g + fg\' \\qquad \\left(\\frac{f}{g}\\right)\' = \\frac{f\'g - fg\'}{g^2}', when: T('Para derivar productos y cocientes de funciones.', 'To differentiate products and quotients of functions.', '对两个函数的积或商求导。') },
  { id: 'tangent', subject: 'math', topic: CALC, name: T('Recta tangente', 'Tangent line', '切线'), tex: 'y - f(a) = f\'(a)(x - a)', when: T('La recta que toca la curva en x = a con su misma pendiente.', 'The line touching the curve at x = a with the same slope.', '在 x = a 处与曲线相切且斜率相同的直线。') },
  { id: 'ftc', subject: 'math', topic: CALC, name: T('Regla de Barrow', 'Fundamental theorem of calculus', '微积分基本定理'), tex: '\\int_a^b f(x)\\,dx = F(b) - F(a)', when: T('Para calcular integrales definidas (áreas) con una primitiva F.', 'To evaluate definite integrals (areas) with an antiderivative F.', '用原函数 F 计算定积分，如求面积。') },
  { id: 'parts', subject: 'math', topic: CALC, name: T('Integración por partes', 'Integration by parts', '分部积分法'), tex: '\\int u\\,dv = uv - \\int v\\,du', when: T('Para integrales de productos (x·eˣ, x·sen x, ln x…).', 'For integrals of products (x·eˣ, x·sin x, ln x…).', '用于乘积的积分，如 x·eˣ、x·sin x，也可用于 ln x。') },
  { id: 'combin', subject: 'math', topic: PROB, name: T('Combinaciones y variaciones', 'Combinations and permutations', '组合与排列'), tex: T('\\binom{n}{k} = \\frac{n!}{k!\\,(n-k)!} \\qquad V_{n,k} = \\frac{n!}{(n-k)!}', '\\binom{n}{k} = \\frac{n!}{k!\\,(n-k)!} \\qquad P(n,k) = \\frac{n!}{(n-k)!}'), when: T('Combinaciones si no importa el orden; variaciones si importa.', 'Combinations when order doesn\'t matter; permutations when it does.', '不考虑顺序时用组合，考虑顺序时用排列。') },
  { id: 'laplace', subject: 'math', topic: PROB, name: T('Regla de Laplace', 'Classical probability', '古典概型'), tex: T('P(A) = \\frac{\\text{casos favorables}}{\\text{casos posibles}}', 'P(A) = \\frac{\\text{favorable outcomes}}{\\text{possible outcomes}}', 'P(A) = \\frac{\\text{有利结果数}}{\\text{所有可能结果数}}'), when: T('Cuando todos los resultados son igual de probables.', 'When all outcomes are equally likely.', '所有基本结果等可能时使用。') },
  { id: 'union', subject: 'math', topic: PROB, name: T('Unión y condicionada', 'Union and conditional', '并事件与条件概率'), tex: 'P(A\\cup B) = P(A) + P(B) - P(A\\cap B) \\qquad P(A\\mid B) = \\frac{P(A\\cap B)}{P(B)}', when: T('Para sucesos que pueden ocurrir a la vez y para probabilidades «sabiendo que».', 'For events that can overlap and for “given that” probabilities.', '计算可能同时发生的事件的并，或给定条件下的概率。') },
  { id: 'bayes', subject: 'math', topic: PROB, name: T('Teorema de Bayes', 'Bayes\' theorem', '贝叶斯定理'), tex: 'P(A\\mid B) = \\frac{P(B\\mid A)\\,P(A)}{P(B)}', when: T('Para «darle la vuelta» a una probabilidad condicionada (pruebas médicas, diagnósticos).', 'To “flip” a conditional probability (medical tests, diagnoses).', '由一种条件概率反推另一种，如医学检测和诊断。') },
  { id: 'binomialdist', subject: 'math', topic: PROB, name: T('Distribución binomial', 'Binomial distribution', '二项分布'), tex: 'P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k} \\qquad \\mu = np \\quad \\sigma = \\sqrt{np(1-p)}', when: T('Número de éxitos en n intentos independientes con la misma probabilidad p.', 'Number of successes in n independent trials with the same probability p.', '成功概率同为 p 的 n 次独立试验中成功的次数。') },
  { id: 'zscore', subject: 'math', topic: PROB, name: T('Tipificación', 'z-score', '标准分数'), tex: 'z = \\frac{x - \\mu}{\\sigma}', when: T('Para pasar una normal N(μ, σ) a la N(0, 1) y usar la tabla.', 'To turn a normal N(μ, σ) into N(0, 1) and use the table.', '将正态分布标准化为 N(0, 1)，便于查表。') },
  { id: 'stddev', subject: 'math', topic: PROB, name: T('Media y desviación típica', 'Mean and standard deviation', '均值与标准差'), tex: '\\bar x = \\frac{\\sum x_i}{n} \\qquad s = \\sqrt{\\frac{\\sum (x_i - \\bar x)^2}{n - 1}}', when: T('Centro y dispersión de unos datos (s con n − 1 para una muestra).', 'Center and spread of data (s uses n − 1 for a sample).', '描述数据的中心和离散程度。样本标准差 s 的分母用 n − 1。') },

  // MARK: Física
  { id: 'uniform', subject: 'physics', topic: KIN, name: T('Movimiento uniforme', 'Uniform motion', '匀速直线运动'), tex: 'x = x_0 + v\\,t', when: T('Velocidad constante: sin aceleración.', 'Constant velocity: no acceleration.', '速度恒定，加速度为零。'), vars: T('x posición, x₀ posición inicial, v velocidad, t tiempo', 'x position, x₀ initial position, v velocity, t time', 'x 位置，x₀ 初始位置，v 速度，t 时间') },
  { id: 'suvat', subject: 'physics', topic: KIN, name: T('Movimiento uniformemente acelerado', 'Constant acceleration', '匀变速直线运动'), tex: 'v = v_0 + a t \\qquad x = x_0 + v_0 t + \\tfrac12 a t^2 \\qquad v^2 = v_0^2 + 2a\\,\\Delta x', when: T('Aceleración constante (caída libre con a = −g). La tercera no necesita el tiempo.', 'Constant acceleration (free fall with a = −g). The third one doesn\'t need time.', '加速度恒定，如自由落体时 a = −g。第三个公式不含时间。'), vars: T('v₀ velocidad inicial, a aceleración, Δx desplazamiento', 'v₀ initial velocity, a acceleration, Δx displacement', 'v₀ 初速度，a 加速度，Δx 位移') },
  { id: 'projectile', subject: 'physics', topic: KIN, name: T('Tiro parabólico', 'Projectile motion', '抛体运动'), tex: 'R = \\frac{v_0^2 \\sin 2\\theta}{g} \\qquad h_{\\max} = \\frac{v_0^2 \\sin^2\\theta}{2g}', when: T('Alcance y altura máxima lanzando desde el suelo y volviendo a él, sin rozamiento.', 'Range and peak height when launched from and landing on the ground, without drag.', '忽略阻力且起落点等高时的射程和最大高度。') },
  { id: 'circular', subject: 'physics', topic: KIN, name: T('Movimiento circular', 'Circular motion', '圆周运动'), tex: 'v = \\omega r \\qquad a_c = \\frac{v^2}{r} = \\omega^2 r \\qquad T = \\frac{2\\pi}{\\omega}', when: T('Giros: relaciona la velocidad lineal, la angular y la aceleración hacia el centro.', 'Rotation: links linear speed, angular speed and acceleration toward the center.', '描述线速度、角速度和向心加速度之间的关系。') },
  { id: 'newton2', subject: 'physics', topic: DYN, name: T('Segunda ley de Newton', 'Newton\'s second law', '牛顿第二定律'), tex: '\\sum \\vec F = m\\,\\vec a', when: T('Siempre que haya fuerzas: la resultante da la aceleración.', 'Whenever forces act: the net force gives the acceleration.', '物体所受合力决定其加速度。') },
  { id: 'weight', subject: 'physics', topic: DYN, name: T('Peso y rozamiento', 'Weight and friction', '重力与摩擦力'), tex: T('P = m g \\qquad F_r = \\mu N', 'F_g = m g \\qquad F_f = \\mu N'), when: T('Fuerza de la gravedad cerca de la Tierra y rozamiento con la superficie.', 'Gravity near Earth\'s surface and friction with a surface.', '计算地表附近的重力和接触面上的摩擦力。'), vars: T('μ coeficiente de rozamiento, N fuerza normal', 'μ friction coefficient, N normal force', 'μ 摩擦系数，N 支持力') },
  { id: 'gravity', subject: 'physics', topic: DYN, name: T('Gravitación universal', 'Universal gravitation', '万有引力'), tex: 'F = G\\,\\frac{m_1 m_2}{r^2}', when: T('Atracción entre dos masas cualesquiera (planetas, satélites).', 'Attraction between any two masses (planets, satellites).', '任意两个有质量的物体之间的引力，如行星和卫星。') },
  { id: 'hooke', subject: 'physics', topic: DYN, name: T('Ley de Hooke', 'Hooke\'s law', '胡克定律'), tex: 'F = -k\\,x', when: T('Muelles y gomas mientras no se deformen para siempre.', 'Springs and elastic bands as long as they don\'t deform permanently.', '用于弹性限度内且形变与弹力成正比的弹簧等。') },
  { id: 'momentum', subject: 'physics', topic: DYN, name: T('Momento lineal e impulso', 'Momentum and impulse', '动量与冲量'), tex: '\\vec p = m\\vec v \\qquad \\vec F\\,\\Delta t = \\Delta \\vec p', when: T('Choques y explosiones: sin fuerzas externas el momento total se conserva.', 'Collisions and explosions: with no external forces, total momentum is conserved.', '碰撞和爆炸中，若合外力为零，则总动量守恒。') },
  { id: 'work', subject: 'physics', topic: ENE, name: T('Trabajo y potencia', 'Work and power', '功和功率'), tex: 'W = F\\,d\\cos\\theta \\qquad P = \\frac{W}{t}', when: T('Energía que transmite una fuerza al desplazar algo, y lo rápido que lo hace.', 'Energy a force transfers by moving something, and how fast it does so.', '力使物体移动时传递的能量以及传递的快慢。') },
  { id: 'energies', subject: 'physics', topic: ENE, name: T('Energías cinética y potencial', 'Kinetic and potential energy', '动能与势能'), tex: T('E_c = \\tfrac12 m v^2 \\qquad E_p = m g h \\qquad E_{p,e} = \\tfrac12 k x^2', '\\text{KE} = \\tfrac12 m v^2 \\qquad \\text{PE} = m g h \\qquad \\text{PE}_{\\text{spring}} = \\tfrac12 k x^2', 'E_k = \\tfrac12 m v^2 \\qquad E_p = m g h \\qquad E_{p,\\text{弹}} = \\tfrac12 k x^2'), when: T('Sin rozamiento la suma se conserva: E_c + E_p = constante.', 'Without friction the sum is conserved: KE + PE = constant.', '只有保守力做功时，动能与势能之和保持不变。') },
  { id: 'workenergy', subject: 'physics', topic: ENE, name: T('Teorema trabajo-energía', 'Work–energy theorem', '动能定理'), tex: T('W_{\\text{total}} = \\Delta E_c', 'W_{\\text{total}} = \\Delta \\text{KE}', 'W_{\\text{合}} = \\Delta E_k'), when: T('Cuando quieres la velocidad después de que actúen fuerzas, sin pasar por la aceleración.', 'To get the speed after forces act, without going through acceleration.', '直接由合力做功求速率，无需先求加速度。') },
  {
    id: 'pressure', subject: 'physics', topic: FLU, name: T('Presión media', 'Average pressure', '平均压强'),
    tex: 'p = \\frac{F}{A}',
    when: T('Divide la fuerza perpendicular a una superficie por su área.', 'Divide the force perpendicular to a surface by its area.', '垂直于表面的压力除以受力面积。')
  },
  {
    id: 'hydrostatic', subject: 'physics', topic: FLU, name: T('Presión hidrostática', 'Hydrostatic pressure', '液体静压'),
    tex: 'p = p_0 + \\rho g h',
    when: T('Calcula la presión a profundidad h en un líquido en reposo de densidad constante.', 'Find the pressure at depth h in a stationary liquid of constant density.', '求密度均匀的静止液体在深度 h 处的压强。'),
    vars: T('p₀ presión en la superficie, ρ densidad del líquido, g aceleración de la gravedad', 'p₀ surface pressure, ρ liquid density, g gravitational acceleration', 'p₀ 液面压强，ρ 液体密度，g 重力加速度')
  },
  {
    id: 'pascal', subject: 'physics', topic: FLU, name: T('Principio de Pascal', "Pascal's principle", '帕斯卡原理'),
    tex: '\\frac{F_1}{A_1} = \\frac{F_2}{A_2}',
    when: T('Relaciona las fuerzas en los pistones de una prensa hidráulica ideal a la misma altura.', 'Relate the piston forces in an ideal hydraulic press when the pistons are at the same height.', '求同一高度处理想液压机两个活塞的受力关系。')
  },
  {
    id: 'archimedes', subject: 'physics', topic: FLU, name: T('Empuje de Arquímedes', 'Buoyancy (Archimedes’ principle)', '浮力（阿基米德原理）'),
    tex: T('E = \\rho_f V_{\\mathrm{sum}} g', 'F_b = \\rho_f V_{\\mathrm{sub}} g'),
    when: T('El empuje sobre un cuerpo sumergido total o parcialmente es igual al peso del fluido desplazado.', 'The upward force on a fully or partially submerged object equals the weight of the displaced fluid.', '完全或部分浸入流体的物体所受浮力等于排开的流体所受重力。'),
    vars: T('ρf densidad del fluido, Vsum volumen sumergido', 'ρf fluid density, Vsub submerged volume', 'ρf 流体密度，Vsub 浸入体积')
  },
  {
    id: 'fluid-continuity', subject: 'physics', topic: FLU, name: T('Ecuación de continuidad', 'Continuity equation', '连续性方程'),
    tex: 'A_1 v_1 = A_2 v_2',
    when: T('En un conducto sin ramificaciones ni fugas, un flujo estacionario e incompresible conserva el caudal.', 'Steady, incompressible flow through a pipe with no branches or leaks has the same volume flow rate at each section.', '不可压缩流体在无分支、无泄漏的管道中稳定流动时，各截面的体积流量相同。'),
    vars: T('A área de la sección, v velocidad media', 'A cross-sectional area, v average speed', 'A 截面积，v 平均速率')
  },
  {
    id: 'bernoulli', subject: 'physics', topic: FLU, name: T('Ecuación de Bernoulli', 'Bernoulli equation', '伯努利方程'),
    tex: T('p + \\tfrac12 \\rho v^2 + \\rho g h = \\text{cte.}', 'p + \\tfrac12 \\rho v^2 + \\rho g h = \\text{const.}', 'p + \\tfrac12 \\rho v^2 + \\rho g h = \\text{常量}'),
    when: T('Compara dos puntos de una línea de corriente en un flujo estacionario, incompresible y sin viscosidad.', 'Compare two points on a streamline in steady, incompressible, inviscid flow.', '比较不可压缩、无黏性流体稳定流动时同一流线上两点的状态。'),
    vars: T('p presión, ρ densidad, v rapidez, h altura', 'p pressure, ρ density, v speed, h elevation', 'p 压强，ρ 密度，v 速率，h 高度')
  },
  { id: 'shm', subject: 'physics', topic: OSC, name: T('Movimiento armónico simple', 'Simple harmonic motion', '简谐运动'), tex: 'x(t) = A\\cos(\\omega t + \\varphi) \\qquad \\omega = \\sqrt{\\frac{k}{m}}', when: T('Oscilaciones de un muelle (y de muchas cosas cerca del equilibrio).', 'Spring oscillations (and many things near equilibrium).', '弹簧振动及平衡位置附近的许多振动。') },
  { id: 'pendulum', subject: 'physics', topic: OSC, name: T('Periodo del péndulo', 'Pendulum period', '单摆周期'), tex: 'T = 2\\pi\\sqrt{\\frac{L}{g}}', when: T('Péndulo simple con ángulos pequeños (menos de unos 15°).', 'Simple pendulum at small angles (under about 15°).', '小角度单摆（约 15° 以下）。') },
  { id: 'wave', subject: 'physics', topic: OSC, name: T('Ondas', 'Waves', '波'), tex: 'v = \\lambda f \\qquad y = A\\sin(kx - \\omega t)', when: T('Relaciona velocidad, longitud de onda y frecuencia de cualquier onda.', 'Relates speed, wavelength and frequency of any wave.', '波速、波长和频率之间的关系。') },
  { id: 'snell', subject: 'physics', topic: OSC, name: T('Ley de Snell', 'Snell\'s law', '折射定律'), tex: 'n_1 \\sin\\theta_1 = n_2 \\sin\\theta_2 \\qquad n = \\frac{c}{v}', when: T('Refracción de la luz al cambiar de medio.', 'Refraction of light when it changes medium.', '光从一种介质进入另一种介质时的折射。') },
  { id: 'lens', subject: 'physics', topic: OSC, name: T('Lentes delgadas', 'Thin lens equation', '薄透镜公式'), tex: '\\frac{1}{f} = \\frac{1}{s\'} - \\frac{1}{s} \\qquad M = \\frac{s\'}{s}', when: T('Dónde se forma la imagen y de qué tamaño (criterio de signos DIN).', 'Where the image forms and how big (Cartesian sign convention).', '计算像的位置和大小，采用笛卡尔符号约定。') },
  { id: 'coulomb', subject: 'physics', topic: ELEC, name: T('Ley de Coulomb', 'Coulomb\'s law', '库仑定律'), tex: 'F = k\\,\\frac{|q_1 q_2|}{r^2} \\qquad E = k\\,\\frac{|q|}{r^2}', when: T('Fuerza entre cargas puntuales y el campo que crean.', 'Force between point charges and the field they create.', '点电荷之间的力及其产生的电场。') },
  { id: 'ohm', subject: 'physics', topic: ELEC, name: T('Ley de Ohm y potencia', 'Ohm\'s law and power', '欧姆定律与电功率'), tex: 'V = I R \\qquad P = V I = I^2 R', when: T('Circuitos con resistencias: tensión, corriente y energía disipada.', 'Resistor circuits: voltage, current and power dissipated.', '计算电阻电路中的电压、电流和耗散功率。') },
  { id: 'resistors', subject: 'physics', topic: ELEC, name: T('Resistencias en serie y paralelo', 'Series and parallel resistors', '电阻串联与并联'), tex: 'R_s = R_1 + R_2 + \\dots \\qquad \\frac{1}{R_p} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\dots', when: T('Para reducir un circuito a una sola resistencia equivalente.', 'To reduce a circuit to a single equivalent resistance.', '将电路化简为一个等效电阻。') },
  { id: 'lorentz', subject: 'physics', topic: ELEC, name: T('Fuerza magnética', 'Magnetic force', '磁场力'), tex: '\\vec F = q\\,\\vec v \\times \\vec B \\qquad F = I L B \\sin\\theta', when: T('Cargas en movimiento y cables con corriente dentro de un campo magnético.', 'Moving charges and current-carrying wires in a magnetic field.', '运动电荷和通电导线在磁场中的受力。') },
  { id: 'faraday', subject: 'physics', topic: ELEC, name: T('Ley de Faraday', 'Faraday\'s law', '法拉第电磁感应定律'), tex: '\\varepsilon = -\\frac{d\\Phi_B}{dt} \\qquad \\Phi_B = B A \\cos\\theta', when: T('Corriente inducida al cambiar el flujo magnético (generadores, transformadores).', 'Induced current when the magnetic flux changes (generators, transformers).', '磁通量变化引起电磁感应，如发电机和变压器。') },
  { id: 'heat', subject: 'physics', topic: THERMO, name: T('Calor', 'Heat', '热量'), tex: 'Q = m c\\,\\Delta T \\qquad Q = m L', when: T('Calentar sin cambiar de estado (c, calor específico) o cambiar de estado (L, calor latente).', 'Heating without a phase change (c, specific heat) or changing phase (L, latent heat).', '无相变时升温（c 为比热容），或发生相变（L 为比潜热）。') },
  { id: 'firstlaw', subject: 'physics', topic: THERMO, name: T('Primer principio', 'First law of thermodynamics', '热力学第一定律'), tex: '\\Delta U = Q - W', when: T('Balance de energía de un sistema: el calor que entra menos el trabajo que hace.', 'Energy balance of a system: heat in minus work done by it.', '系统内能变化等于吸收的热量减去系统对外做的功。') },
  { id: 'efficiency', subject: 'physics', topic: THERMO, name: T('Rendimiento de Carnot', 'Carnot efficiency', '卡诺效率'), tex: T('\\eta = 1 - \\frac{T_f}{T_c}', '\\eta = 1 - \\frac{T_C}{T_H}'), when: T('El máximo rendimiento posible de una máquina térmica (temperaturas en K).', 'The best possible efficiency of a heat engine (temperatures in K).', '热机可达到的最高效率（温度用 K 表示）。') },
  { id: 'photon', subject: 'physics', topic: MOD, name: T('Energía del fotón', 'Photon energy', '光子能量'), tex: 'E = h f = \\frac{h c}{\\lambda}', when: T('Luz como partículas: efecto fotoeléctrico, espectros.', 'Light as particles: photoelectric effect, spectra.', '光的粒子性，如光电效应、光谱。') },
  { id: 'photoelectric', subject: 'physics', topic: MOD, name: T('Efecto fotoeléctrico', 'Photoelectric effect', '光电效应'), tex: T('h f = W_0 + E_{c,\\max}', 'h f = W_0 + \\text{KE}_{\\max}', 'h f = W_0 + E_{k,\\max}'), when: T('Electrones arrancados por la luz: solo si hf supera el trabajo de extracción W₀.', 'Electrons ejected by light: only if hf exceeds the work function W₀.', '只有当光子能量 hf 达到逸出功 W₀ 时，电子才能逸出。') },
  { id: 'debroglie', subject: 'physics', topic: MOD, name: T('Longitud de onda de De Broglie', 'De Broglie wavelength', '德布罗意波长'), tex: '\\lambda = \\frac{h}{p} = \\frac{h}{m v}', when: T('La onda asociada a una partícula en movimiento.', 'The wave associated with a moving particle.', '运动粒子对应的物质波。') },
  { id: 'emc2', subject: 'physics', topic: MOD, name: T('Equivalencia masa-energía', 'Mass–energy equivalence', '质能关系'), tex: 'E = m c^2', when: T('Defecto de masa y energía en reacciones nucleares.', 'Mass defect and energy in nuclear reactions.', '核反应中的质量亏损和能量。') },
  { id: 'decay', subject: 'physics', topic: MOD, name: T('Desintegración radiactiva', 'Radioactive decay', '放射性衰变'), tex: 'N = N_0\\,e^{-\\lambda t} \\qquad T_{1/2} = \\frac{\\ln 2}{\\lambda}', when: T('Cuántos núcleos quedan tras un tiempo; datación por carbono-14.', 'How many nuclei remain after a time; carbon-14 dating.', '求经过一段时间后剩余的原子核数，如碳 14 测年。') },

  // MARK: Química
  { id: 'moles', subject: 'chemistry', topic: STO, name: T('Moles', 'Moles', '物质的量'), tex: 'n = \\frac{m}{M} = \\frac{N}{N_A}', when: T('Para pasar de gramos o de partículas a moles (el idioma de las ecuaciones químicas).', 'To go from grams or particles to moles (the language of chemical equations).', '将质量或粒子数换算为物质的量，便于化学方程式计算。'), vars: T('m masa (g), M masa molar (g/mol), N partículas', 'm mass (g), M molar mass (g/mol), N particles', 'm 质量（g），M 摩尔质量（g/mol），N 粒子数') },
  { id: 'yield', subject: 'chemistry', topic: STO, name: T('Rendimiento', 'Percent yield', '产率'), tex: T('\\text{rend.} = \\frac{\\text{real}}{\\text{teórico}}\\times 100', '\\text{yield} = \\frac{\\text{actual}}{\\text{theoretical}}\\times 100', '\\text{产率} = \\frac{\\text{实际产量}}{\\text{理论产量}}\\times 100\\%'), when: T('Cuánto producto se obtuvo frente al que daba la estequiometría.', 'How much product you got compared with the stoichiometric amount.', '实际产量与按化学计量计算的理论产量之比。') },
  { id: 'percent', subject: 'chemistry', topic: STO, name: T('Composición centesimal', 'Percent composition', '质量分数'), tex: '\\%\\,X = \\frac{n_X\\,M_X}{M}\\times 100', when: T('Qué parte de la masa de un compuesto es de cada elemento.', 'What share of a compound\'s mass belongs to each element.', '化合物中各元素所占的质量比例。') },
  { id: 'idealgas', subject: 'chemistry', topic: GAS, name: T('Gases ideales', 'Ideal gas law', '理想气体状态方程'), tex: 'PV = nRT', when: T('Gases a presiones normales. T siempre en kelvin; R según las unidades.', 'Gases at ordinary pressures. T always in kelvin; R depends on the units.', '适用于常压附近的气体。T 使用开尔文，R 的取值取决于单位。') },
  { id: 'combined', subject: 'chemistry', topic: GAS, name: T('Ley combinada', 'Combined gas law', '综合气体定律'), tex: '\\frac{P_1 V_1}{T_1} = \\frac{P_2 V_2}{T_2}', when: T('El mismo gas en dos estados (Boyle, Charles y Gay-Lussac son casos particulares).', 'The same gas in two states (Boyle\'s, Charles\'s and Gay-Lussac\'s laws are special cases).', '比较一定量气体的两种状态，玻意耳、查理和盖–吕萨克定律都是特例。') },
  { id: 'dalton', subject: 'chemistry', topic: GAS, name: T('Presiones parciales de Dalton', 'Dalton\'s partial pressures', '道尔顿分压定律'), tex: 'P_T = \\sum P_i \\qquad P_i = x_i P_T', when: T('Mezclas de gases: cada uno aporta según su fracción molar.', 'Gas mixtures: each gas contributes by its mole fraction.', '混合气体中，各组分的分压与其摩尔分数成正比。') },
  { id: 'molarity', subject: 'chemistry', topic: SOL, name: T('Molaridad', 'Molarity', '物质的量浓度'), tex: T('M = \\frac{n_{\\text{soluto}}}{V_{\\text{disolución}}\\,(\\text{L})}', 'M = \\frac{n_{\\text{solute}}}{V_{\\text{solution}}\\,(\\text{L})}', 'M = \\frac{n_{\\text{溶质}}}{V_{\\text{溶液}}\\,(\\text{L})}'), when: T('La concentración más usada en el laboratorio.', 'The most common concentration in the lab.', '实验室最常用的浓度表示方法。') },
  { id: 'dilution', subject: 'chemistry', topic: SOL, name: T('Dilución', 'Dilution', '稀释'), tex: 'C_1 V_1 = C_2 V_2', when: T('Al añadir disolvente: los moles de soluto no cambian.', 'When adding solvent: moles of solute stay the same.', '加入溶剂时，溶质的物质的量不变。') },
  { id: 'molality', subject: 'chemistry', topic: SOL, name: T('Molalidad y fracción molar', 'Molality and mole fraction', '质量摩尔浓度与摩尔分数'), tex: T('m = \\frac{n_{\\text{soluto}}}{\\text{kg disolvente}} \\qquad x_i = \\frac{n_i}{n_T}', 'm = \\frac{n_{\\text{solute}}}{\\text{kg solvent}} \\qquad x_i = \\frac{n_i}{n_T}', 'm = \\frac{n_{\\text{溶质}}}{m_{\\text{溶剂}}\\,(\\text{kg})} \\qquad x_i = \\frac{n_i}{n_T}'), when: T('Concentraciones que no dependen de la temperatura (propiedades coligativas).', 'Concentrations that don\'t depend on temperature (colligative properties).', '不随温度变化的浓度，常用于依数性计算。') },
  { id: 'colligative', subject: 'chemistry', topic: SOL, name: T('Propiedades coligativas', 'Colligative properties', '依数性'), tex: T('\\Delta T_e = i K_e m \\qquad \\Delta T_c = i K_c m \\qquad \\pi = i M R T', '\\Delta T_b = i K_b m \\qquad \\Delta T_f = i K_f m \\qquad \\pi = i M R T'), when: T('Cómo un soluto sube el punto de ebullición, baja el de congelación y crea presión osmótica.', 'How a solute raises boiling point, lowers freezing point and creates osmotic pressure.', '溶质如何引起沸点升高、凝固点降低和渗透压。') },
  { id: 'hess', subject: 'chemistry', topic: TCH, name: T('Entalpía de reacción (Hess)', 'Reaction enthalpy (Hess)', '反应焓（盖斯定律）'), tex: T('\\Delta H^\\circ_r = \\sum n\\,\\Delta H^\\circ_f(\\text{prod.}) - \\sum n\\,\\Delta H^\\circ_f(\\text{reac.})', '\\Delta H^\\circ_r = \\sum n\\,\\Delta H^\\circ_f(\\text{products}) - \\sum n\\,\\Delta H^\\circ_f(\\text{reactants})', '\\Delta H^\\circ_r = \\sum n\\,\\Delta H^\\circ_f(\\text{生成物}) - \\sum n\\,\\Delta H^\\circ_f(\\text{反应物})'), when: T('Calor de una reacción a partir de las entalpías de formación tabuladas.', 'Heat of reaction from tabulated formation enthalpies.', '由表中的生成焓计算反应热。') },
  { id: 'gibbs', subject: 'chemistry', topic: TCH, name: T('Energía de Gibbs', 'Gibbs free energy', '吉布斯自由能'), tex: '\\Delta G = \\Delta H - T\\,\\Delta S \\qquad \\Delta G^\\circ = -RT\\ln K', when: T('Si ΔG < 0 la reacción es espontánea; relaciona termodinámica y equilibrio.', 'If ΔG < 0 the reaction is spontaneous; links thermodynamics and equilibrium.', '当 ΔG < 0 时反应可自发进行，联系热力学与化学平衡。') },
  { id: 'kc', subject: 'chemistry', topic: TCH, name: T('Constante de equilibrio', 'Equilibrium constant', '平衡常数'), tex: 'aA + bB \\rightleftharpoons cC + dD \\qquad K_c = \\frac{[C]^c[D]^d}{[A]^a[B]^b}', when: T('Cuánto avanza una reacción reversible; sólidos y líquidos puros no aparecen.', 'How far a reversible reaction goes; pure solids and liquids are left out.', '衡量可逆反应的程度，表达式中不计纯固体和纯液体。') },
  { id: 'kp', subject: 'chemistry', topic: TCH, name: T('Kp y Kc', 'Kp and Kc', 'Kp 与 Kc'), tex: 'K_p = K_c\\,(RT)^{\\Delta n}', when: T('Para equilibrios entre gases (Δn: moles de gas de productos menos reactivos).', 'For gas equilibria (Δn: moles of gaseous products minus reactants).', '用于气体平衡。Δn 为气态生成物与气态反应物的化学计量数之差。') },
  { id: 'ph', subject: 'chemistry', topic: AB, name: T('pH y pOH', 'pH and pOH', 'pH 与 pOH'), tex: '\\text{pH} = -\\log[\\text{H}_3\\text{O}^+] \\qquad \\text{pH} + \\text{pOH} = 14', when: T('Acidez de una disolución acuosa a 25 °C.', 'Acidity of an aqueous solution at 25 °C.', '25 °C 时水溶液的酸碱性。') },
  { id: 'ka', subject: 'chemistry', topic: AB, name: T('Ácido débil', 'Weak acid', '弱酸'), tex: 'K_a = \\frac{[\\text{H}_3\\text{O}^+][\\text{A}^-]}{[\\text{HA}]} \\qquad [\\text{H}_3\\text{O}^+] \\approx \\sqrt{K_a C}', when: T('Ácidos que se disocian poco; la aproximación vale si la ionización es menor del 5 %.', 'Acids that barely dissociate; the approximation holds if ionization is under 5 %.', '用于少量电离的酸。电离程度低于 5% 时可使用近似式。') },
  { id: 'kw', subject: 'chemistry', topic: AB, name: T('Producto iónico del agua', 'Water ion product', '水的离子积'), tex: 'K_w = [\\text{H}_3\\text{O}^+][\\text{OH}^-] = 1{,}0\\times10^{-14} \\qquad K_a K_b = K_w', when: T('Relaciona [H₃O⁺] con [OH⁻] y la fuerza de un ácido con la de su base conjugada.', 'Links [H₃O⁺] with [OH⁻], and an acid\'s strength with its conjugate base\'s.', '联系 [H₃O⁺] 与 [OH⁻]，以及酸与其共轭碱的强度。') },
  { id: 'henderson', subject: 'chemistry', topic: AB, name: T('Disolución reguladora', 'Buffer (Henderson–Hasselbalch)', '缓冲溶液（亨德森–哈塞尔巴尔赫方程）'), tex: '\\text{pH} = \\text{p}K_a + \\log\\frac{[\\text{A}^-]}{[\\text{HA}]}', when: T('pH de una mezcla de ácido débil y su base conjugada (tampón).', 'pH of a weak acid mixed with its conjugate base (buffer).', '求弱酸与其共轭碱混合形成的缓冲溶液的 pH。') },
  { id: 'nernst', subject: 'chemistry', topic: ECH, name: T('Ecuación de Nernst', 'Nernst equation', '能斯特方程'), tex: T('E = E^\\circ - \\frac{RT}{nF}\\ln Q \\qquad E^\\circ_{\\text{pila}} = E^\\circ_{\\text{cát}} - E^\\circ_{\\text{án}}', 'E = E^\\circ - \\frac{RT}{nF}\\ln Q \\qquad E^\\circ_{\\text{cell}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}}', 'E = E^\\circ - \\frac{RT}{nF}\\ln Q \\qquad E^\\circ_{\\text{电池}} = E^\\circ_{\\text{正极}} - E^\\circ_{\\text{负极}}'), when: T('Potencial de una pila fuera de las condiciones estándar.', 'Cell potential away from standard conditions.', '计算非标准状态下的电池电动势。') },
  { id: 'electrolysis', subject: 'chemistry', topic: ECH, name: T('Leyes de Faraday (electrólisis)', 'Faraday\'s laws (electrolysis)', '法拉第电解定律'), tex: 'm = \\frac{M\\,I\\,t}{n F}', when: T('Masa depositada al pasar una corriente I durante un tiempo t.', 'Mass deposited when a current I flows for a time t.', '计算电流 I 通过时间 t 后析出的物质质量。') },
  { id: 'rate', subject: 'chemistry', topic: ECH, name: T('Velocidad de reacción', 'Rate law', '速率方程'), tex: T('v = k[A]^m[B]^n', '\\text{rate} = k[A]^m[B]^n', 'v = k[A]^m[B]^n'), when: T('Cómo depende la velocidad de las concentraciones (los órdenes se miden, no salen de la ecuación).', 'How the rate depends on concentrations (orders are measured, not read from the equation).', '反应速率与浓度的关系。反应级数由实验测定，不能直接从总反应式读出。') },
  { id: 'arrhenius', subject: 'chemistry', topic: ECH, name: T('Ecuación de Arrhenius', 'Arrhenius equation', '阿伦尼乌斯方程'), tex: 'k = A\\,e^{-E_a/RT} \\qquad \\ln\\frac{k_2}{k_1} = \\frac{E_a}{R}\\left(\\frac{1}{T_1} - \\frac{1}{T_2}\\right)', when: T('Cómo acelera una reacción al subir la temperatura.', 'How a reaction speeds up as temperature rises.', '描述温度升高时反应速率的变化。') }
]

export const CONSTANTS: Constant[] = [
  { id: 'c', symbol: 'c', name: T('Velocidad de la luz en el vacío', 'Speed of light in vacuum', '真空光速'), value: '2{,}997\\,924\\,58\\times10^{8}', unit: 'm/s', exact: true },
  { id: 'G', symbol: 'G', name: T('Constante de gravitación', 'Gravitational constant', '万有引力常数'), value: '6{,}674\\,30\\times10^{-11}', unit: 'N·m²/kg²' },
  { id: 'g', symbol: 'g', name: T('Gravedad estándar', 'Standard gravity', '标准重力加速度'), value: '9{,}806\\,65', unit: 'm/s²', exact: true },
  { id: 'h', symbol: 'h', name: T('Constante de Planck', 'Planck constant', '普朗克常数'), value: '6{,}626\\,070\\,15\\times10^{-34}', unit: 'J·s', exact: true },
  { id: 'e', symbol: 'e', name: T('Carga elemental', 'Elementary charge', '元电荷'), value: '1{,}602\\,176\\,634\\times10^{-19}', unit: 'C', exact: true },
  { id: 'NA', symbol: 'N_A', name: T('Número de Avogadro', 'Avogadro constant', '阿伏伽德罗常数'), value: '6{,}022\\,140\\,76\\times10^{23}', unit: 'mol⁻¹', exact: true },
  { id: 'kB', symbol: 'k_B', name: T('Constante de Boltzmann', 'Boltzmann constant', '玻尔兹曼常数'), value: '1{,}380\\,649\\times10^{-23}', unit: 'J/K', exact: true },
  { id: 'R', symbol: 'R', name: T('Constante de los gases', 'Gas constant', '气体常数'), value: '8{,}314\\,462\\,618', unit: 'J/(mol·K)' },
  { id: 'Ratm', symbol: 'R', name: T('Constante de los gases (L·atm)', 'Gas constant (L·atm)', '气体常数（L·atm）'), value: '0{,}082\\,057\\,366', unit: 'L·atm/(mol·K)' },
  { id: 'F', symbol: 'F', name: T('Constante de Faraday', 'Faraday constant', '法拉第常数'), value: '96\\,485{,}332\\,12', unit: 'C/mol' },
  { id: 'me', symbol: 'm_e', name: T('Masa del electrón', 'Electron mass', '电子质量'), value: '9{,}109\\,383\\,70\\times10^{-31}', unit: 'kg' },
  { id: 'mp', symbol: 'm_p', name: T('Masa del protón', 'Proton mass', '质子质量'), value: '1{,}672\\,621\\,92\\times10^{-27}', unit: 'kg' },
  { id: 'u', symbol: 'u', name: T('Unidad de masa atómica', 'Atomic mass unit', '原子质量单位'), value: '1{,}660\\,539\\,07\\times10^{-27}', unit: 'kg' },
  { id: 'eps0', symbol: '\\varepsilon_0', name: T('Permitividad del vacío', 'Vacuum permittivity', '真空介电常数'), value: '8{,}854\\,187\\,81\\times10^{-12}', unit: 'F/m' },
  { id: 'mu0', symbol: '\\mu_0', name: T('Permeabilidad del vacío', 'Vacuum permeability', '真空磁导率'), value: '1{,}256\\,637\\,06\\times10^{-6}', unit: 'N/A²' },
  { id: 'k', symbol: 'k', name: T('Constante de Coulomb', 'Coulomb constant', '库仑常数'), value: '8{,}987\\,551\\,79\\times10^{9}', unit: 'N·m²/C²' },
  { id: 'sigma', symbol: '\\sigma', name: T('Constante de Stefan-Boltzmann', 'Stefan–Boltzmann constant', '斯特藩–玻尔兹曼常数'), value: '5{,}670\\,374\\,419\\times10^{-8}', unit: 'W/(m²·K⁴)', exact: true },
  { id: 'Vm', symbol: 'V_m', name: T('Volumen molar (0 °C, 1 atm)', 'Molar volume (0 °C, 1 atm)', '摩尔体积（0 °C，1 atm）'), value: '22{,}413\\,969', unit: 'L/mol' },
  { id: 'atm', symbol: '\\text{atm}', name: T('Atmósfera estándar', 'Standard atmosphere', '标准大气压'), value: '101\\,325', unit: 'Pa', exact: true },
  { id: 'Kw', symbol: 'K_w', name: T('Producto iónico del agua (25 °C)', 'Water ion product (25 °C)', '水的离子积（25 °C）'), value: '1{,}0\\times10^{-14}', unit: '' },
  { id: 'RH', symbol: 'R_\\infty', name: T('Constante de Rydberg', 'Rydberg constant', '里德伯常数'), value: '1{,}097\\,373\\,157\\times10^{7}', unit: 'm⁻¹' }
]
