import { add, cookedPer100Raw, defaultState, isSweet, per100For, scale, ZERO, type Food } from './food'
import type { FoodState, Macros } from './types'

/**
 * Sugerencias de combinaciones para la próxima comida. La proteína va primero: se elige una fuente
 * de proteína (o una receta propia) para cubrir la proteína de la comida, luego un carbohidrato para
 * acercar los carbohidratos y, si falta grasa, una grasa. Las cantidades se dan en crudo cuando el
 * alimento tiene ese valor, porque pesar en crudo es lo más preciso.
 */

export type Role = 'protein' | 'carb' | 'fat' | 'mixed'

/** Básicos colombianos que se ofrecen aunque la persona aún no los haya registrado. */
export const STAPLES: Record<Exclude<Role, 'mixed'>, string[]> = {
  protein: ['pechuga', 'huevo', 'muslo_sin_piel', 'cuadrada', 'lomo_cerdo', 'tilapia', 'atun_agua', 'molida_res_90', 'yogur_griego', 'clara'],
  carb: ['arroz_blanco', 'papa', 'platano_maduro', 'arepa_blanca', 'avena', 'pasta', 'frijol_rojo', 'yuca', 'banano'],
  fat: ['aguacate', 'aceite_oliva', 'almendras'],
}

/** Grupos de los que no se sugieren carbohidratos aunque la persona los coma seguido (dulces, paquetes). */
const CARB_GROUPS_OK = new Set(['Cereales', 'Tubérculos', 'Leguminosas', 'Frutas', 'Preparaciones', 'Panadería', 'Mis recetas', 'Verduras'])

/** Papel del alimento según de dónde vienen sus calorías. */
export function foodRole(f: Food): Role | undefined {
  // Los dulces no se sugieren aunque la persona los coma seguido.
  if (f.source === 'usda' || f.group === 'Verduras' || f.group === 'Bebidas' || isSweet(f.key, f.group)) return undefined
  const m = per100For(f, defaultState(f))
  if (m.kcal < 20) return undefined
  const p = (m.p * 4) / m.kcal
  const c = (m.c * 4) / m.kcal
  const fat = (m.f * 9) / m.kcal
  if (p >= 0.33) return 'protein'
  if (fat >= 0.65) return 'fat'
  if (c >= 0.6) return CARB_GROUPS_OK.has(f.group) ? 'carb' : undefined
  if (p >= 0.18) return 'mixed'
  return undefined
}

export interface SuggestItem {
  food: Food
  role: Role
  state: FoodState
  grams: number
  /** Si se cuenta por piezas (huevos, porciones de una receta…). */
  measure?: { label: string; count: number }
  /** Gramos cocidos equivalentes, si se indica en crudo y el alimento cambia de peso al cocinarse. */
  cookedG?: number
  macros: Macros
}

export interface Suggestion {
  items: SuggestItem[]
  total: Macros
  score: number
}

export interface SuggestOptions {
  /** Alimentos que la persona ya come: se prefieren. */
  familiar?: Set<string>
  /** Medida contable preferida por alimento (p. ej. «Huevo AA»), según lo que ya registró. */
  preferredUnit?: Map<string, string>
  limit?: number
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

/** Cantidad práctica: piezas enteras si se cuenta, si no gramos redondeados. */
function makeItem(food: Food, role: Role, wantedG: number, minG: number, maxG: number, opts: SuggestOptions): SuggestItem | undefined {
  const state = defaultState(food)
  const per100 = per100For(food, state)
  if (!(wantedG > 0)) return undefined
  const counted = food.units.filter((u) => u.count && !u.hand && (!u.state || u.state === state))
  const unit = counted.find((u) => u.label === opts.preferredUnit?.get(food.key)) ?? counted[0]
  let grams: number
  let measure: SuggestItem['measure']
  if (unit) {
    // Porciones de receta admiten medias; huevos, tajadas o arepas van enteros.
    const step = food.source === 'myrecipe' ? 0.5 : 1
    const max = Math.min(6, Math.max(step, Math.floor(maxG / unit.grams / step) * step))
    const count = clamp(Math.round(wantedG / unit.grams / step) * step, step, max)
    grams = count * unit.grams
    measure = { label: unit.label, count }
  } else {
    const step = role === 'fat' ? 5 : 10
    grams = clamp(Math.round(wantedG / step) * step, minG, maxG)
  }
  const yieldG = state === 'raw' ? cookedPer100Raw(food) : undefined
  return {
    food,
    role,
    state,
    grams,
    measure,
    cookedG: yieldG && !measure ? Math.round((grams * yieldG) / 100 / 5) * 5 : undefined,
    macros: scale(per100, grams),
  }
}

const sub = (a: Macros, b: Macros): Macros => ({ kcal: a.kcal - b.kcal, p: a.p - b.p, f: a.f - b.f, c: a.c - b.c, fib: a.fib - b.fib })

/** Qué tan lejos queda la combinación del objetivo; quedarse corto de proteína pesa más. */
export function fitScore(total: Macros, target: Macros): number {
  const rel = (a: number, b: number, floor: number) => (a - b) / Math.max(b, floor)
  const ep = rel(total.p, target.p, 15)
  const ec = rel(total.c, target.c, 25)
  const ef = rel(total.f, target.f, 10)
  const ek = rel(total.kcal, target.kcal, 150)
  return 3 * ep * ep * (ep < 0 ? 1.5 : 1) + ec * ec + 0.7 * ef * ef + 2 * ek * ek
}

/** Combinaciones que acercan una comida a `target` (macros que le tocan a esa comida). */
export function suggestCombos(target: Macros, candidates: Food[], opts: SuggestOptions = {}): Suggestion[] {
  const t: Macros = { kcal: Math.max(0, target.kcal), p: Math.max(0, target.p), f: Math.max(0, target.f), c: Math.max(0, target.c), fib: 0 }
  if (t.kcal < 80) return []
  const familiar = opts.familiar ?? new Set<string>()
  const seen = new Set<string>()
  const byRole: Record<Role, Food[]> = { protein: [], carb: [], fat: [], mixed: [] }
  for (const f of candidates) {
    if (seen.has(f.key)) continue
    seen.add(f.key)
    const role = foodRole(f)
    if (role) byRole[role].push(f)
  }
  // Lo conocido primero, para que en empates gane lo que la persona ya come.
  for (const list of Object.values(byRole)) list.sort((a, b) => Number(familiar.has(b.key)) - Number(familiar.has(a.key)))
  const lean = byRole.protein.filter((f) => {
    const m = per100For(f, defaultState(f))
    return (m.p * 4) / m.kcal >= 0.6
  })

  const bases: (Food | undefined)[] = t.p >= 10 ? [...byRole.protein, ...byRole.mixed] : [undefined]
  const out: Suggestion[] = []
  for (const [bi, base] of bases.entries()) {
    const items: SuggestItem[] = []
    if (base) {
      const role = foodRole(base)!
      const m = per100For(base, defaultState(base))
      const byKcal = (t.kcal * (role === 'mixed' ? 0.85 : 0.7)) / (m.kcal / 100)
      const byProtein = (t.p * (role === 'mixed' ? 1.1 : 0.95)) / (m.p / 100)
      const it = makeItem(base, role, Math.min(byKcal, byProtein), role === 'mixed' ? 80 : 40, role === 'mixed' ? 600 : base.group === 'Lácteos' ? 300 : 350, opts)
      if (!it) continue
      items.push(it)
      // Si con la base no alcanza la proteína (p. ej. una receta mixta), se completa con una proteína magra.
      const left = sub(t, it.macros)
      const topUp = left.p > 10 ? lean.find((f) => f.key !== base.key) : undefined
      if (topUp) {
        const tm = per100For(topUp, defaultState(topUp))
        const extra = makeItem(topUp, 'protein', left.p / (tm.p / 100), 30, 300, opts)
        if (extra) items.push(extra)
      }
    }
    const afterProtein = sub(t, items.reduce((s, i) => add(s, i.macros), ZERO))
    const carbs: (Food | undefined)[] = afterProtein.c > 12 && afterProtein.kcal > 60 ? byRole.carb.filter((f) => f.key !== base?.key) : [undefined]
    for (const carb of carbs.length ? carbs : [undefined]) {
      const combo = [...items]
      if (carb) {
        const cm = per100For(carb, defaultState(carb))
        const wanted = Math.min(afterProtein.c / (cm.c / 100), afterProtein.kcal / (cm.kcal / 100))
        const it = makeItem(carb, 'carb', wanted, 30, carb.group === 'Frutas' ? 250 : 450, opts)
        if (it) combo.push(it)
      }
      const left = sub(t, combo.reduce((s, i) => add(s, i.macros), ZERO))
      // La grasa conocida si la hay; si no, se alterna para no sugerir siempre lo mismo.
      const fatPick = familiar.has(byRole.fat[0]?.key) ? byRole.fat[0] : byRole.fat[bi % Math.max(1, byRole.fat.length)]
      const fat = left.f > 7 && left.kcal > 50 ? fatPick : undefined
      if (fat) {
        const fm = per100For(fat, defaultState(fat))
        const it = makeItem(fat, 'fat', Math.min(left.f / (fm.f / 100), left.kcal / (fm.kcal / 100)), 5, 120, opts)
        if (it) combo.push(it)
      }
      if (combo.length === 0) continue
      const total = combo.reduce((s, i) => add(s, i.macros), ZERO)
      const known = combo.filter((i) => familiar.has(i.food.key)).length
      out.push({ items: combo, total, score: fitScore(total, t) - 0.06 * known })
    }
  }

  // Las mejores, sin repetir la misma base de proteína ni el mismo carbohidrato.
  out.sort((a, b) => a.score - b.score)
  const picked: Suggestion[] = []
  const usedBase = new Set<string>()
  const usedCarb = new Set<string>()
  for (const s of out) {
    const baseKey = s.items.find((i) => i.role === 'protein' || i.role === 'mixed')?.food.key ?? '-'
    const carbKey = s.items.find((i) => i.role === 'carb')?.food.key
    if (usedBase.has(baseKey) || (carbKey && usedCarb.has(carbKey))) continue
    usedBase.add(baseKey)
    if (carbKey) usedCarb.add(carbKey)
    picked.push(s)
    if (picked.length >= (opts.limit ?? 3)) break
  }
  return picked
}

/** Cuántas comidas quedan hoy: las del plan menos las que ya tienen algo registrado (mínimo una). */
export function mealsLeft(planned: number, mealsWithEntries: number): number {
  return Math.max(1, planned - mealsWithEntries)
}
