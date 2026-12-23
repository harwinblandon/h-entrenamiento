import { estimateCardio } from './cardio'
import type { Experience, Explanation, Goal, JobActivity, Profile } from './types'

export interface NutritionResult {
  hidden: boolean
  bmr: number
  bmrMethod: 'Mifflin-St Jeor' | 'Katch-McArdle'
  activityFactor: number
  /** Gasto promedio diario atribuido al cardio, kcal. */
  cardioKcalPerDay: number
  tdee: number
  tdeeRange: [number, number]
  targetKcal: number
  adjustmentPct: number
  /** Ritmo objetivo de cambio de peso, % del peso corporal por semana. */
  weeklyRatePct: [number, number]
  /** Cambio esperado según el ajuste calórico, kg por semana. */
  expectedWeeklyKg: number
  proteinG: number
  proteinPerKg: number
  proteinRangePerKg: [number, number]
  fatG: number
  fatPerKg: number
  carbsG: number
  /** Comidas sugeridas al día para repartir la proteína. */
  meals: number
  mealsNote: string
  explanations: Explanation[]
  warnings: string[]
}

const JOB_FACTOR: Record<JobActivity, number> = { sedentary: 1.25, moderate: 1.4, active: 1.6 }

function stepsFactor(steps: number): number {
  if (steps < 5000) return 1.25
  if (steps < 7500) return 1.35
  if (steps < 10000) return 1.45
  return 1.55
}

/** Factor de actividad: el mayor entre trabajo y pasos, más ~0.03 por día de entrenamiento. */
export function activityFactor(p: Pick<Profile, 'job' | 'dailySteps' | 'daysPerWeek'>): number {
  const base = Math.max(JOB_FACTOR[p.job], p.dailySteps ? stepsFactor(p.dailySteps) : 0)
  return Math.round((base + p.daysPerWeek * 0.03) * 100) / 100
}

export function bmrMifflin(sex: Profile['sex'], weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161)
}

export function bmrKatch(weightKg: number, bodyFatPct: number): number {
  return 370 + 21.6 * weightKg * (1 - bodyFatPct / 100)
}

const SURPLUS: Record<Experience, number> = { beginner: 0.1, intermediate: 0.075, advanced: 0.05 }
const GAIN_RATE: Record<Experience, [number, number]> = {
  beginner: [0.25, 0.5],
  intermediate: [0.15, 0.35],
  advanced: [0.1, 0.25],
}

const KCAL_PER_KG = 7700
const round10 = (n: number) => Math.round(n / 10) * 10

export function computeNutrition(profile: Profile, currentWeightKg = profile.weightKg, goal: Goal = profile.goal): NutritionResult {
  const w = currentWeightKg
  const useKatch = profile.bodyFatPct !== undefined && profile.bodyFatPct > 3 && profile.bodyFatPct < 60
  const bmr = useKatch ? bmrKatch(w, profile.bodyFatPct!) : bmrMifflin(profile.sex, w, profile.heightCm, profile.age)
  const factor = activityFactor(profile)
  const cardio = estimateCardio(profile.cardio, w)
  const tdee = bmr * factor + cardio.kcalPerDay

  const warnings: string[] = []
  const special = profile.lifeStage === 'pregnancy' || profile.lifeStage === 'postpartum' || profile.safety.pregnancyPostpartum
  let effectiveGoal = goal
  if (special && goal !== 'maintain') {
    effectiveGoal = 'maintain'
    warnings.push('En embarazo o posparto no se proponen déficits ni superávits: las necesidades energéticas deben definirse con un profesional de la salud.')
  }

  // Mayores de 50 que empiezan y personas con artritis: déficit más suave y proteína según PROT-AGE.
  const gentle = !!profile.arthritis || (profile.age >= 50 && profile.experience === 'beginner')

  let adjustmentPct: number
  let weeklyRatePct: [number, number]
  if (effectiveGoal === 'gain') {
    adjustmentPct = SURPLUS[profile.experience]
    weeklyRatePct = GAIN_RATE[profile.experience]
  } else if (effectiveGoal === 'cut') {
    adjustmentPct = profile.experience === 'advanced' || gentle ? -0.15 : -0.2
    weeklyRatePct = profile.experience === 'advanced' || gentle ? [-0.7, -0.4] : [-1.0, -0.5]
  } else {
    adjustmentPct = 0
    weeklyRatePct = [-0.1, 0.1]
  }
  const targetKcal = round10(tdee * (1 + adjustmentPct))

  const proteinRangePerKg: [number, number] = gentle ? [1.2, 2.0] : effectiveGoal === 'cut' ? [2.0, 2.4] : [1.6, 2.2]
  const proteinPerKg = gentle ? 1.6 : effectiveGoal === 'cut' ? 2.2 : 1.8
  const proteinG = Math.round(w * proteinPerKg)

  let fatPerKg = effectiveGoal === 'cut' ? 0.7 : 0.8
  let fatG = Math.round(w * fatPerKg)
  const minFat = Math.round((targetKcal * 0.2) / 9)
  if (fatG < minFat) {
    fatG = minFat
    fatPerKg = Math.round((fatG / w) * 100) / 100
  }
  const carbsG = Math.max(0, Math.round((targetKcal - proteinG * 4 - fatG * 9) / 4))
  if (carbsG < 2 * w) {
    warnings.push('Los carbohidratos quedan bajos para sostener el entrenamiento; vigila el rendimiento y la energía.')
  }

  const meals = proteinG > 160 ? 5 : proteinG > 120 ? 4 : 3
  const expectedWeeklyKg = Math.round(((targetKcal - tdee) * 7 / KCAL_PER_KG) * 100) / 100

  const explanations: Explanation[] = [
    {
      title: 'Gasto energético estimado',
      text:
        `Metabolismo basal con ${useKatch ? 'Katch-McArdle (usa tu % de grasa)' : 'Mifflin-St Jeor'}: ${Math.round(bmr)} kcal. ` +
        `Factor de actividad ${factor} (trabajo, pasos y ${profile.daysPerWeek} días de entrenamiento). ` +
        (cardio.kcalPerDay > 0
          ? `Cardio: ~${cardio.kcalPerSession} kcal por sesión × ${profile.cardio.daysPerWeek} días = ~${cardio.kcalPerDay} kcal/día de promedio. `
          : '') +
        'Es una aproximación con un error individual de ±10 % o más: la evolución real del peso dirá cuál es tu gasto.',
      confidence: 'moderada',
      sourceIds: cardio.kcalPerDay > 0 ? ['mifflin1990', 'ainsworth2011met'] : ['mifflin1990'],
    },
    {
      title: 'Calorías objetivo',
      text:
        effectiveGoal === 'gain'
          ? `Superávit del ${Math.round(adjustmentPct * 100)} % para tu nivel. Ritmo buscado: ${weeklyRatePct[0]}–${weeklyRatePct[1]} % del peso por semana. Un superávit moderado limita la ganancia de grasa.`
          : effectiveGoal === 'cut'
            ? `Déficit del ${Math.round(-adjustmentPct * 100)} %. Ritmo buscado: ${-weeklyRatePct[1]}–${-weeklyRatePct[0]} % del peso por semana, para conservar masa muscular.`
            : 'Calorías de mantenimiento. Útil para recomposición o para consolidar antes de otra fase.',
      confidence: 'moderada',
      sourceIds: effectiveGoal === 'cut' ? ['helms2014contestprep'] : ['iraki2019offseason'],
    },
    {
      title: 'Proteína',
      text:
        `${proteinPerKg} g/kg (rango ${proteinRangePerKg[0]}–${proteinRangePerKg[1]}). ` +
        `Repártela en ${meals} comidas de ~${Math.round(proteinG / meals)} g.`,
      confidence: effectiveGoal === 'cut' && !gentle ? 'moderada' : 'alta',
      sourceIds: gentle
        ? ['bauer2013protage', 'morton2018protein']
        : effectiveGoal === 'cut'
          ? ['helms2014contestprep', 'morton2018protein']
          : ['morton2018protein'],
    },
    {
      title: 'Grasas y carbohidratos',
      text:
        `Grasas ${fatPerKg} g/kg (mínimo ~20 % de las calorías). Los carbohidratos completan el resto; ` +
        'conviene concentrarlos alrededor del entrenamiento cuando sea práctico.',
      confidence: 'baja',
      sourceIds: ['iraki2019offseason'],
    },
  ]

  explanations.push({
    title: 'Azúcar y calidad de los carbohidratos',
    text:
      'Los carbohidratos no son el problema en sí: con las mismas calorías se baja de peso igual con más o con menos carbohidratos. ' +
      'Lo que perjudica es el azúcar libre (azúcar, panela, miel, dulces, tortas, gaseosas y jugos): aporta calorías que no llenan, ' +
      'facilita comer de más y su exceso se asocia a más peso, caries y, en bebidas azucaradas, a más riesgo de diabetes tipo 2. ' +
      `La OMS recomienda que sea menos del 10 % de las calorías (~${Math.round((targetKcal * 0.1) / 4)} g de azúcar al día para ti) y, mejor, menos del 5 %. ` +
      'Prefiere carbohidratos con fibra: fruta entera (el banano está bien; su azúcar viene con fibra), leguminosas, avena, papa, ' +
      'arroz y arepa en porciones medidas.',
    confidence: 'alta',
    sourceIds: ['who2015sugars', 'temorenga2013sugars', 'reynolds2019carbquality', 'gardner2018dietfits'],
  })
  if (gentle && profile.age >= 35 && w / (profile.heightCm / 100) ** 2 >= 25) {
    explanations.push({
      title: 'Revisar la glucosa',
      text:
        'Entre los 35 y 70 años con sobrepeso se recomienda medir la glucosa (glucemia en ayunas o hemoglobina glicosilada) ' +
        'cada 3 años. Si hay prediabetes, bajar de peso, moverse y reducir el azúcar la previenen o retrasan.',
      confidence: 'alta',
      sourceIds: ['uspstf2021diabetes'],
    })
  }
  if (gentle) {
    explanations.splice(3, 0, {
      title: 'Proteína después de los 50 o con artritis',
      text:
        'Con la edad el músculo responde menos a la proteína, así que hace falta más que el mínimo: 1,2–1,6 g/kg al día junto al ' +
        'entrenamiento de fuerza, repartida en las comidas (~25–35 g en cada una). Más de 2 g/kg no aporta beneficio adicional ' +
        'y cuesta cumplirlo. Con enfermedad renal, la cantidad la define el médico.',
      confidence: 'alta',
      sourceIds: ['bauer2013protage'],
    })
  }
  if (profile.arthritis) {
    explanations.push(
      {
        title: 'Peso y articulaciones',
        text:
          effectiveGoal === 'cut'
            ? 'Con sobrepeso, bajar al menos 5 % del peso reduce el dolor de rodilla y cadera, y con ~10 % el beneficio es mayor. ' +
              'Se busca hacerlo despacio (déficit moderado) para conservar músculo, siempre junto con el ejercicio.'
            : 'Si hay sobrepeso, bajar al menos 5 % del peso reduce el dolor de rodilla y cadera; elige el objetivo «Definición» para un déficit moderado.',
        confidence: 'alta',
        sourceIds: ['kolasinski2020oa', 'messier2013idea'],
      },
      {
        title: 'Alimentación con artritis',
        text:
          'No hay una dieta que cure la artritis. Lo que más respaldo tiene es un patrón tipo mediterráneo: verduras, frutas, ' +
          'leguminosas, pescado (sardinas, atún, trucha o salmón 2 veces por semana), aceite de oliva y frutos secos, con pocos ' +
          'ultraprocesados y poco alcohol. Si toma corticoides, asegura calcio (lácteos, sardinas) y vitamina D, y pregunta a su ' +
          'médico si necesita suplementarlos; si toma metotrexato, el alcohol debe consultarse con su reumatólogo.',
        confidence: 'moderada',
        sourceIds: ['gwinnutt2023eular', 'humphrey2023gioc'],
      },
    )
  }

  return {
    hidden: profile.safety.eatingDisorderHistory,
    bmr: Math.round(bmr),
    bmrMethod: useKatch ? 'Katch-McArdle' : 'Mifflin-St Jeor',
    activityFactor: factor,
    cardioKcalPerDay: cardio.kcalPerDay,
    tdee: round10(tdee),
    tdeeRange: [round10(tdee * 0.9), round10(tdee * 1.1)],
    targetKcal,
    adjustmentPct,
    weeklyRatePct,
    expectedWeeklyKg,
    proteinG,
    proteinPerKg,
    proteinRangePerKg,
    fatG,
    fatPerKg,
    carbsG,
    meals,
    mealsNote: `${meals} comidas con ~${Math.round(proteinG / meals)} g de proteína cada una`,
    explanations,
    warnings,
  }
}
