import { describe, expect, it } from 'vitest'
import { EXERCISE_ANIMATIONS } from './exerciseAnimations'
import { EXERCISE_IMAGES } from './exerciseImages'
import { EXERCISES } from './exercises'

describe('ayudas visuales de los ejercicios', () => {
  it('todo ejercicio de casa (peso corporal, bandas, mancuernas, TRX) tiene ilustración o muñequito', () => {
    const home = EXERCISES.filter((e) => ['bodyweight', 'bands', 'dumbbell', 'trx'].includes(e.equipment))
    const missing = home.filter((e) => !EXERCISE_IMAGES[e.id] && !EXERCISE_ANIMATIONS[e.id]).map((e) => e.id)
    expect(missing).toEqual([])
  })

  it('cada animación corresponde a un ejercicio y sus dos posiciones tienen la misma forma', () => {
    const ids = new Set(EXERCISES.map((e) => e.id))
    const shape = (x: unknown): unknown =>
      Array.isArray(x) ? x.map(shape) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x
    for (const [id, anim] of Object.entries(EXERCISE_ANIMATIONS)) {
      expect(ids.has(id), id).toBe(true)
      expect(shape(anim.a), id).toEqual(shape(anim.b))
    }
  })
})
