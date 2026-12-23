import { describe, expect, it } from 'vitest'
import { demoProfile } from './demo'
import { getExercise } from './exercises'
import { computeNutrition } from './nutrition'
import { generatePlan } from './planGenerator'
import { sessionRir } from './progression'
import type { Profile } from './types'

/** Mujer de 55 años con artritis y algo de sobrepeso que empieza a entrenar en casa con bandas y caminadora. */
function profile(over: Partial<Profile> = {}): Profile {
  return {
    ...demoProfile(),
    sex: 'female',
    age: 55,
    heightCm: 160,
    weightKg: 78,
    experience: 'beginner',
    daysPerWeek: 3,
    sessionMinutes: 40,
    equipment: ['bands', 'bodyweight', 'household'],
    job: 'moderate',
    goal: 'cut',
    priorityMuscles: [],
    cardio: { modalities: ['walk'], daysPerWeek: 4, minutes: 20 },
    lifeStage: 'menopause',
    arthritis: true,
    ...over,
  }
}

describe('artritis', () => {
  const plan = generatePlan(profile())
  const exercises = plan.sessions.flatMap((s) => s.exercises.map((e) => getExercise(e.exerciseId)))

  it('arma un plan en casa con bandas, sin ejercicios exigentes ni de alta fatiga', () => {
    expect(exercises.some((e) => e.equipment === 'bands')).toBe(true)
    expect(exercises.every((e) => e.difficulty !== 3 && e.fatigue !== 3)).toBe(true)
    expect(exercises.every((e) => e.pattern !== 'lunge')).toBe(true)
  })

  it('nunca se acerca al fallo: RIR 2 o más todas las semanas', () => {
    expect(plan.rirFloor).toBe(2)
    for (let week = 1; week <= plan.weeks; week++) {
      for (const e of exercises) expect(sessionRir(plan, week, e)[0]).toBeGreaterThanOrEqual(2)
    }
  })

  it('explica el plan para artritis con sus fuentes', () => {
    const a = plan.explanations.find((x) => x.title === 'Artritis o artrosis')!
    expect(a.sourceIds).toContain('rauschosthoff2018eular')
  })

  it('propone un déficit moderado y proteína alcanzable', () => {
    const n = computeNutrition(profile())
    expect(n.adjustmentPct).toBe(-0.15)
    expect(n.proteinPerKg).toBe(1.6)
    expect(n.proteinG).toBe(125)
    expect(n.explanations.map((x) => x.title)).toEqual(expect.arrayContaining(['Peso y articulaciones', 'Alimentación con artritis']))
  })

  it('no cambia el plan de quien no tiene artritis', () => {
    const p = generatePlan(profile({ arthritis: false, age: 30 }))
    expect(p.rirFloor).toBeUndefined()
    expect(computeNutrition(profile({ arthritis: false, age: 30 })).proteinPerKg).toBe(2.2)
  })
})

describe('azúcar', () => {
  it('explica la calidad de los carbohidratos y sugiere revisar la glucosa', () => {
    const titles = computeNutrition(profile()).explanations.map((x) => x.title)
    expect(titles).toEqual(expect.arrayContaining(['Azúcar y calidad de los carbohidratos', 'Revisar la glucosa']))
  })
})
