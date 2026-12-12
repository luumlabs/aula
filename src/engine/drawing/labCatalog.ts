// The same descriptions drive the tutor's short tool calls and the controls of a reopened course.
import type { Experiment } from '@shared/schema/lab'

type Text = (es: string, en: string, zh: string) => string
const scene = (asset: string, title: string, caption: string) => ({ asset, title, caption })
const knob = (name: string, unit: string, min: number, max: number, step: number, initial: number) => ({ name, unit, min, max, step, initial })

export function labCatalog(id: Experiment, t: Text) {
  switch (id) {
    case 'solar': return {
      title: t('De la luz a la electricidad', 'From sunlight to electricity', '从阳光到电能'),
      scenes: [
        scene('sun', t('Sol', 'Sun', '太阳'), t('Emite la luz que llega a las células solares.', 'It emits the light that reaches the solar cells.', '发出照射到太阳能电池的光。')),
        scene('panel', t('Panel solar', 'Solar panel', '太阳能板'), t('Recibe más luz directa cuando su cara apunta al Sol.', 'It receives the most direct light when it faces the Sun.', '正对太阳时接收的直射光最多。')),
        scene('bulb', t('Bombilla', 'Bulb', '灯泡'), t('En este circuito ideal, su brillo sigue la potencia que recibe.', 'In this ideal circuit its brightness follows the power it receives.', '在这个理想电路中，亮度取决于接收的功率。'))
      ],
      hint: t('Arrastra el sol por el arco. Mueve el punto rojo para girar el panel.', 'Drag the sun along the arc. Drag the red dot to tilt the panel.', '沿弧线拖动太阳，拖动红点使面板倾斜。'),
      knobs: [knob(t('Sol', 'Sun', '太阳'), '°', -90, 90, 1, -42), knob(t('Panel', 'Panel', '面板'), '°', -60, 60, 1, 0), knob(t('Luz bloqueada', 'Light blocked', '遮光率'), '%', 0, 100, 1, 10)],
      output: t('Brillo', 'Brightness', '亮度'), unit: '%',
      note: t('Los ángulos se miden desde la vertical. Solo contamos luz directa. Brillo ideal = luz disponible × máx(0, cos(ángulo entre la luz y la normal del panel)).', 'Angles start at vertical. Direct light only. Ideal brightness = available light × max(0, cos(angle between sunlight and the panel normal)).', '角度从竖直方向算起，只计算直射光。理想亮度 = 可用光照 × max(0, cos(光线与面板法线的夹角))。'),
      goal: t('Consigue al menos un 95 % de brillo.', 'Reach at least 95% brightness.', '让亮度达到 95% 以上。')
    }
    case 'balance': return {
      title: t('La palanca en equilibrio', 'Balancing a lever', '杠杆平衡'),
      scenes: [
        scene('block', t('Masa', 'Mass', '质量'), t('A igual distancia, duplicarla duplica el momento de la fuerza.', 'At a fixed distance, doubling this doubles the torque.', '距离不变时，它加倍会使力矩加倍。')),
        scene('ball', t('Brazo', 'Lever arm', '力臂'), t('Alejar la carga del eje aumenta su efecto de giro.', 'Moving a load farther from the pivot increases its turning effect.', '离支点越远，转动作用越大。'))
      ],
      hint: t('Arrastra la pesa roja hasta equilibrar la barra.', 'Drag the red weight to balance the beam.', '拖动红色砝码使杠杆平衡。'),
      knobs: [knob(t('Distancia', 'Distance', '距离'), 'm', 0.5, 3, 0.1, 2.5), knob(t('Masa derecha', 'Right mass', '右侧质量'), 'kg', 2, 6, 1, 4)],
      output: t('Momento neto', 'Net torque', '净力矩'), unit: 'N·m',
      note: t('A la izquierda hay 3 kg a 2 m. Momento neto en horizontal = 9,81 × (masa derecha × distancia − 6). Positivo si baja la derecha. La inclinación solo indica el sentido.', 'The left side holds 3 kg at 2 m. Horizontal torque = 9.81 × (right mass × distance − 6). Positive means right down. Tilt shows direction only.', '左边 3 kg，距离 2 m。水平时净力矩 = 9.81 × (右侧质量 × 距离 − 6)。正值表示右侧下沉。倾斜仅表示方向。'),
      goal: t('Ajusta el momento a cero.', 'Set the net torque to zero.', '使净力矩为零。')
    }
    case 'dilution': return {
      title: t('El color de una disolución', 'The colour of a solution', '溶液的颜色'),
      scenes: [
        scene('flask', t('Soluto', 'Solute', '溶质'), t('Es la sustancia disuelta. Su masa se mide aquí en gramos.', 'The dissolved substance. Here its mass is measured in grams.', '溶解的物质。这里用克表示质量。')),
        scene('beaker', t('Volumen', 'Volume', '体积'), t('Es el espacio ocupado por la mezcla final.', 'The space occupied by the final mixture.', '混合后的溶液占据的空间。')),
        scene('drop', t('Concentración', 'Concentration', '浓度'), t('Indica cuántos gramos de soluto contiene cada litro de disolución.', 'It tells you how many grams of solute each litre of solution contains.', '每升溶液中溶质的克数。'))
      ],
      hint: t('Arrastra la superficie del líquido. Observa el color al cambiar el volumen.', 'Drag the liquid surface. Watch the colour as the volume changes.', '拖动液面，观察体积改变时的颜色。'),
      knobs: [knob(t('Volumen final', 'Final volume', '总体积'), 'mL', 100, 1000, 10, 400), knob(t('Soluto', 'Solute', '溶质'), 'g', 0, 20, 1, 8)],
      output: t('Concentración', 'Concentration', '浓度'), unit: 'g/L',
      note: t('Concentración = masa ÷ volumen en litros. El color es ilustrativo. Suponemos que todo el soluto se disuelve.', 'Concentration = mass ÷ volume in litres. Colour is illustrative. All of the solute is assumed to dissolve.', '浓度 = 质量 ÷ 体积（升）。颜色仅作示意，假设溶质完全溶解。'),
      goal: t('Prepara una mezcla de 10 g/L.', 'Make a 10 g/L mixture.', '配出 10 g/L 的溶液。')
    }
    case 'wave': return {
      title: t('La forma del sonido', 'The shape of sound', '声音的形状'),
      scenes: [
        scene('speaker', t('Frecuencia', 'Frequency', '频率'), t('Cuenta cuántos ciclos ocurren por segundo. Al subirla, el tono es más agudo.', 'Cycles per second. Raising this makes the pitch higher.', '每秒的周期数，越大音调越高。')),
        scene('wave', t('Amplitud', 'Amplitude', '振幅'), t('Mide la desviación máxima respecto al centro. Cambiarla no altera el tono.', 'The maximum displacement from the centre. Changing it does not change pitch.', '偏离中心的最大值，改变它不会改变音调。'))
      ],
      hint: t('Arrastra la primera cresta a los lados y hacia arriba o abajo.', 'Drag the first crest sideways and up or down.', '左右、上下拖动第一个波峰。'),
      knobs: [knob(t('Frecuencia', 'Frequency', '频率'), 'Hz', 85, 680, 1, 170), knob(t('Amplitud', 'Amplitude', '振幅'), '%', 10, 100, 1, 70)],
      output: t('Longitud de onda', 'Wavelength', '波长'), unit: 'm',
      note: t('Representamos la presión a lo largo de 4 m de aire. Con velocidad fija de 340 m/s, longitud de onda = 340 ÷ frecuencia.', 'Pressure along 4 m of air. At a fixed speed of 340 m/s, wavelength = 340 ÷ frequency.', '图示 4 米空气中的声压。声速固定为 340 m/s 时，波长 = 340 ÷ 频率。'),
      goal: t('Consigue una longitud de onda de 1 m.', 'Make the wavelength 1 m.', '让波长为 1 m。')
    }
    case 'area': return {
      title: t('Un jardín rectangular', 'A rectangular garden', '长方形花园'),
      scenes: [
        scene('seed', t('Base', 'Width', '宽'), t('Es la distancia horizontal entre los bordes.', 'The horizontal distance between edges.', '左右边之间的水平距离。')),
        scene('sprout', t('Altura', 'Height', '高'), t('Es la distancia perpendicular a la base.', 'The distance perpendicular to the base.', '与底边垂直的距离。')),
        scene('tree', t('Área', 'Area', '面积'), t('Cuenta cuántos cuadrados de un metro de lado caben dentro.', 'Count how many one-metre squares fit inside.', '里面有多少个边长为一米的正方形。'))
      ],
      hint: t('Arrastra la esquina del jardín y cuenta los cuadrados.', 'Drag the garden corner and count the squares.', '拖动花园的角，数一数有多少方格。'),
      knobs: [knob(t('Base', 'Width', '宽'), 'm', 1, 12, 1, 7), knob(t('Altura', 'Height', '高'), 'm', 1, 6, 1, 4)],
      output: t('Área', 'Area', '面积'), unit: 'm²',
      note: t('Área = base × altura. Cada celda mide 1 m por 1 m.', 'Area = width × height. Each cell is 1 m by 1 m.', '面积 = 宽 × 高。每格为 1 m × 1 m。'),
      goal: t('Busca dos formas de obtener 24 m².', 'Find two ways to make 24 m².', '找出两种得到 24 m² 的方法。')
    }
    case 'growth': return {
      title: t('El crecimiento compuesto', 'Compound growth', '复合增长'),
      scenes: [
        scene('seed', t('Inicio', 'Start', '初值'), t('Partimos de 100 unidades.', 'We start with 100 units.', '从 100 个单位开始。')),
        scene('sprout', t('Tasa', 'Rate', '增长率'), t('El mismo porcentaje se aplica al nuevo total en cada periodo.', 'Each period applies the same percentage to the new total.', '每期都对新的总量应用相同的增长率。')),
        scene('tree', t('Total', 'Total', '总量'), t('Incluye la cantidad inicial y todo lo acumulado.', 'It includes the starting amount and all the growth so far.', '它包括初始数量和所有累积的增长。'))
      ],
      hint: t('Desliza el punto para recorrer los periodos. Prueba otra tasa.', 'Drag the dot through time. Try another growth rate.', '拖动圆点改变期数，尝试不同的增长率。'),
      knobs: [knob(t('Periodos', 'Periods', '期数'), '', 0, 20, 1, 7), knob(t('Tasa por periodo', 'Rate per period', '每期增长率'), '%', 0, 20, 1, 6)],
      output: t('Total', 'Total', '总量'), unit: '',
      note: t('Total = 100 × (1 + tasa ÷ 100)ⁿ, donde n es el número de periodos. Suponemos una tasa fija.', 'Total = 100 × (1 + rate ÷ 100)ⁿ, where n is the number of periods. The rate stays constant.', '总量 = 100 × (1 + 增长率 ÷ 100)ⁿ，n 是期数。假设增长率固定。'),
      goal: t('Duplica la cantidad inicial.', 'Double the starting amount.', '让初始数量翻倍。')
    }
    case 'curve': return {
      hint: t('Arrastra el punto sobre la curva para observar el resultado.', 'Drag the point along the curve to see the result.', '沿曲线拖动圆点，观察结果。'),
      note: t('Valores calculados en 81 posiciones del intervalo.', 'Values calculated at 81 positions in the interval.', '区间中 81 个位置的计算值。'),
      goal: t('Busca el mayor valor de la muestra.', 'Find the largest sampled value.', '找出采样点中的最大值。')
    }
    case 'choices': return {
      hint: t('Elige una opción y compara su efecto con otra decisión.', 'Make a choice and compare its effect with a different decision.', '选择一个选项，与另一个决定的结果进行比较。'),
      note: t('Escenario hipotético para debatir. Los resultados son posibilidades, no predicciones.', 'A hypothetical scenario for discussion. Outcomes are possibilities, not predictions.', '用于讨论的假设情景。结果只是一种可能性，并非预测。')
    }
  }
}
