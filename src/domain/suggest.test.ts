import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { frequentFoodKeys, parseFoodDb, recipePortion, recipeToFood, recipeWeight, type FoodDbJson } from './food'
import { foodRole, STAPLES, suggestCombos } from './suggest'
import type { Recipe, RecipeItem } from './types'

const json = JSON.parse(readFileSync(new URL('../../public/data/foods.json', import.meta.url), 'utf-8')) as FoodDbJson
const fdb = parseFoodDb(json)
const food = (k: string) => fdb.byKey.get(k)!
const staples = [...STAPLES.protein, ...STAPLES.carb, ...STAPLES.fat].map(food)

const item = (k: string, grams: number): RecipeItem => ({
  foodKey: k,
  name: food(k).name,
  state: 'raw',
  grams,
  per100: food(k).raw!,
})

const recipe: Recipe = {
  id: 'r1',
  profileId: 'p',
  kind: 'recipe',
  name: 'Pollo con arroz',
  items: [item('pechuga', 600), item('arroz_blanco', 300), item('aceite', 20)],
  portions: 4,
  cookedG: 1500,
  createdAt: '',
  updatedAt: '',
}

describe('recetas propias', () => {
  it('reparte los macros por porción y por 100 g del plato cocido', () => {
    const portion = recipePortion(recipe)
    expect(portion.p).toBeCloseTo((600 * 22.5 + 300 * 7.1) / 100 / 4, 1)
    const f = recipeToFood(recipe)
    expect(f.units[0]).toMatchObject({ label: 'Porción', grams: 375, count: true })
    // 375 g del plato cocido = una porción.
    expect((f.cooked!.kcal * 375) / 100).toBeCloseTo(portion.kcal, 0)
  })

  it('sin peso cocido, usa la suma de los ingredientes', () => {
    expect(recipeWeight({ ...recipe, cookedG: undefined })).toBe(920)
  })
})

describe('frecuentes', () => {
  it('ordena por cuántas veces se registró y descarta lo antiguo', () => {
    const log = (k: string, date: string) => ({ foodKey: k, date, createdAt: `${date}T08:00:00Z` })
    const keys = frequentFoodKeys(
      [log('huevo', '2026-12-10'), log('huevo', '2026-12-11'), log('arepa_blanca', '2026-12-12'), log('pechuga', '2026-01-01')],
      '2026-12-16',
    )
    expect(keys).toEqual(['huevo', 'arepa_blanca'])
  })
})

describe('sugerencias', () => {
  it('clasifica los alimentos por el origen de sus calorías', () => {
    expect(foodRole(food('pechuga'))).toBe('protein')
    expect(foodRole(food('huevo'))).toBe('protein')
    expect(foodRole(food('arroz_blanco'))).toBe('carb')
    expect(foodRole(food('aguacate'))).toBe('fat')
    expect(foodRole(recipeToFood(recipe))).toBe('mixed')
  })

  it('arma combinaciones que se acercan al objetivo, con la proteína primero', () => {
    const target = { kcal: 650, p: 45, f: 15, c: 80, fib: 0 }
    const combos = suggestCombos(target, staples)
    expect(combos.length).toBe(3)
    for (const s of combos) {
      expect(s.items[0].role).toBe('protein')
      expect(s.total.p).toBeGreaterThan(target.p * 0.8)
      expect(Math.abs(s.total.kcal - target.kcal)).toBeLessThan(target.kcal * 0.2)
    }
    // Bases distintas en cada sugerencia.
    expect(new Set(combos.map((s) => s.items[0].food.key)).size).toBe(3)
  })

  it('cuenta los huevos por unidades y respeta la medida que la persona usa', () => {
    const combos = suggestCombos({ kcal: 400, p: 25, f: 15, c: 40, fib: 0 }, [food('huevo'), food('arepa_blanca')], {
      preferredUnit: new Map([['huevo', 'Huevo AA']]),
    })
    const egg = combos[0].items.find((i) => i.food.key === 'huevo')!
    expect(egg.measure?.label).toBe('Huevo AA')
    expect(Number.isInteger(egg.measure!.count)).toBe(true)
  })

  it('prefiere lo que la persona ya come y sugiere su receta', () => {
    const mine = recipeToFood(recipe)
    const combos = suggestCombos({ kcal: 700, p: 50, f: 18, c: 80, fib: 0 }, [mine, ...staples], { familiar: new Set([mine.key]) })
    expect(combos.some((s) => s.items.some((i) => i.food.key === mine.key))).toBe(true)
  })

  it('si la proteína ya está cubierta, sugiere solo carbohidratos y grasa', () => {
    const combos = suggestCombos({ kcal: 300, p: 3, f: 5, c: 60, fib: 0 }, staples)
    expect(combos.length).toBeGreaterThan(0)
    expect(combos[0].items.every((i) => i.role !== 'protein')).toBe(true)
  })

  it('no sugiere nada si casi no quedan calorías', () => {
    expect(suggestCombos({ kcal: 50, p: 5, f: 1, c: 5, fib: 0 }, staples)).toEqual([])
  })
})

describe('dulces', () => {
  it('no se sugieren aunque se coman seguido, pero el banano sí', () => {
    expect(foodRole(food('torta'))).toBeUndefined()
    expect(foodRole(food('panela'))).toBeUndefined()
    expect(foodRole(food('banano'))).toBe('carb')
  })
})
