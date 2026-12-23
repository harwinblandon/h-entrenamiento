import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { db } from '../../db/db'
import {
  checkLabel,
  cookedPer100Raw,
  customToFood,
  dayFeedback,
  defaultState,
  entryMacros,
  FAT_MEASURES,
  FAT_SOURCES,
  fetchOpenFoodFacts,
  fmtNum,
  frequentFoodKeys,
  loadFoodDb,
  makeAddedFat,
  MEALS,
  PALM_PROTEIN_G,
  per100For,
  recipePortion,
  recipeToFood,
  recipeWeight,
  scale,
  searchFoods,
  sharedToFood,
  STREET_GROUP,
  toRecipeItem,
  totals,
  type DayTargets,
  type FatMeasure,
  type Food,
  type FoodDb,
} from '../../domain/food'
import { todayISO } from '../../domain/schedule'
import { mealsLeft, STAPLES, suggestCombos, type SuggestItem } from '../../domain/suggest'
import type { CustomFood, FoodLabel, FoodLog, FoodState, Macros, MealSlot, Profile, Recipe, RecipeItem, SharedFood, SharedFoodVersion } from '../../domain/types'
import { BarcodeScanner } from '../components/BarcodeScanner'
import { Info } from '../components/Info'
import { MacroRings } from '../components/MacroRings'
import { useSync } from '../sync'

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`)
  d.setDate(d.getDate() + days)
  return todayISO(d)
}

function dateLabel(iso: string): string {
  const today = todayISO()
  if (iso === today) return 'Hoy'
  if (iso === addDays(today, -1)) return 'Ayer'
  return new Date(`${iso}T12:00:00`).toLocaleDateString('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  })
}

const r0 = (n: number) => Math.round(n)

/** «150 g crudo», «1 palma (100 g) cocido», «2 × 3 galletas (60 g)». El estado solo si el alimento tiene ambos. */
function amountText(e: FoodLog, food?: Food): string {
  const amount = e.measure
    ? `${e.measure.count === 1 ? '' : `${fmtNum(e.measure.count)} × `}${e.measure.label.charAt(0).toLowerCase()}${e.measure.label.slice(1)} (${r0(e.grams)} g)`
    : `${fmtNum(e.grams)} g`
  const both = food ? food.raw && food.cooked && !food.recipe : false
  return both ? `${amount} ${e.state === 'raw' ? 'crudo' : 'cocido'}` : amount
}

function useFoodDb() {
  const [state, setState] = useState<{ db?: FoodDb; error?: string }>({})
  useEffect(() => {
    let alive = true
    loadFoodDb().then(
      (db) => alive && setState({ db }),
      () =>
        alive &&
        setState({
          error: 'No se pudo cargar la base de alimentos. Revisa la conexión e intenta de nuevo.',
        }),
    )
    return () => {
      alive = false
    }
  }, [])
  return state
}

/** Alimento equivalente a un registro cuyo alimento ya no está en la base (p. ej. un producto borrado). */
function foodFromEntry(e: FoodLog): Food {
  return {
    key: e.foodKey,
    name: e.name,
    aliases: [],
    group: '',
    [e.state]: e.per100,
    units: [],
    fatPrompt: !!e.addedFat,
    source: 'custom',
  }
}

function MacroLine({ m }: { m: Macros }) {
  return (
    <span className="muted" style={{ fontSize: '0.8rem' }}>
      P {r0(m.p)} · G {r0(m.f)} · C {r0(m.c)}
    </span>
  )
}

// --- Editor de un registro ---------------------------------------------------------------------------

interface Draft {
  food: Food
  entry?: FoodLog
  /** Cantidad propuesta (p. ej. por una sugerencia). */
  preset?: Pick<FoodLog, 'state' | 'grams' | 'measure'>
}

type Amount = Pick<FoodLog, 'state' | 'grams' | 'measure' | 'addedFat'>

function EntryEditor({
  draft,
  db: foodDb,
  last,
  meal,
  hands,
  profile,
  onSave,
  onCancel,
  product,
  ingredient,
}: {
  product?: { target: ProductTarget; edit: () => void }
  draft: Draft
  db: FoodDb
  last?: Amount
  meal: MealSlot
  hands: boolean
  profile?: Profile
  onSave: (e: Omit<FoodLog, 'id' | 'profileId' | 'date' | 'createdAt'>) => void
  onCancel: () => void
  /** Ingrediente de una receta: el aceite se agrega como ingrediente aparte, no se pregunta aquí. */
  ingredient?: boolean
}) {
  const { food, entry, preset } = draft
  // Una cantidad sugerida manda sobre la última vez, pero la grasa de cocción se toma de la última vez.
  const prev: Amount | undefined = entry ?? (preset ? { ...preset, addedFat: last?.addedFat } : last)
  const allUnits = food.units
  // Sin báscula, con un producto empacado o con algo que se cuenta (huevos, tajadas…), se empieza por la primera
  // medida (la porción de la etiqueta). Si ya se registró antes, se repite la misma forma.
  const packaged = food.source === 'custom' || food.source === 'shared'
  const initialUnit = prev
    ? prev.measure
      ? allUnits.findIndex((u) => u.label === prev.measure!.label)
      : -1
    : (hands || packaged || allUnits[0]?.count) && allUnits.length
      ? 0
      : -1
  const prevState = prev?.state && (prev.state === 'raw' ? food.raw : food.cooked) ? prev.state : undefined
  const [state, setState] = useState<FoodState>(allUnits[initialUnit]?.state ?? prevState ?? defaultState(food))
  const [unitIdx, setUnitIdx] = useState(initialUnit)
  const [count, setCount] = useState(prev?.measure?.count ?? 1)
  // Si la medida anterior ya no existe (p. ej. cambió su nombre), se conservan sus gramos.
  const [gramsText, setGramsText] = useState(prev && initialUnit < 0 ? String(prev.grams) : '')

  const prevFat = prev ? prev.addedFat : undefined
  const [fatUsed, setFatUsed] = useState<boolean | undefined>(entry || last ? !!prevFat : undefined)
  const [fatSource, setFatSource] = useState(prevFat?.foodKey ?? 'aceite')
  const [fatMeasure, setFatMeasure] = useState<FatMeasure>(prevFat?.input?.measure ?? 'tbsp')
  const [fatAmount, setFatAmount] = useState(String(prevFat?.input?.amount ?? 1))
  const [portions, setPortions] = useState(String(prevFat?.input?.portions ?? 1))
  const [fatOpen, setFatOpen] = useState(!ingredient && (food.fatPrompt || !!prevFat))

  const unit = unitIdx >= 0 ? allUnits[unitIdx] : undefined
  const grams = unit ? unit.grams * count : Number(gramsText.replace(',', '.')) || 0
  const per100 = per100For(food, state)
  const addedFat = fatUsed && !ingredient
    ? makeAddedFat(foodDb, fatSource, fatMeasure, Number(fatAmount.replace(',', '.')) || 0, Math.max(1, Math.round(Number(portions) || 1)))
    : undefined
  const preview = entryMacros({ per100, grams, addedFat })
  const fatMissing = !ingredient && food.fatPrompt && fatUsed === undefined
  const yieldG = cookedPer100Raw(food)

  function pickUnit(i: number) {
    setUnitIdx(i)
    const u = allUnits[i]
    if (u.state) setState(u.state)
  }

  function save() {
    onSave({
      meal: entry?.meal ?? meal,
      foodKey: food.key,
      name: food.name,
      state,
      grams: Math.round(grams * 10) / 10,
      measure: unit ? { label: unit.label, count } : undefined,
      per100,
      addedFat,
    })
  }

  const visibleUnits = hands
    ? allUnits.map((u, i) => ({ u, i }))
    : allUnits.map((u, i) => ({ u, i })).filter(({ u }) => !u.state || u.state === state)

  const notes = [
    unit?.hand && unit.label === 'Palma' && 'Palma: el tamaño y grosor de tu palma, sin dedos (~100 g cocido). Varía con el tamaño de la mano.',
    unit?.hand && unit.label === 'Puño' && 'Puño: el volumen de tu puño cerrado (~1 taza). Varía con el tamaño de la mano.',
    unit?.hand && unit.label === 'Pulgar' && 'Pulgar: el tamaño de tu pulgar completo (~1 cucharada). Varía con el tamaño de la mano.',
    yieldG && 'Pesa siempre del mismo modo, idealmente en crudo: el peso cocido cambia según el agua que gane o pierda.',
    food.recipe && 'Valor estimado con una receta típica (incluye su aceite). Puede variar mucho según cómo se prepare.',
    food.source === 'myrecipe' && 'Incluye el aceite de la receta. Si pesaste la olla al final, también puedes registrar los gramos servidos.',
    ingredient && 'Pésalo en crudo. El aceite o la mantequilla de la receta agrégalos como un ingrediente más.',
    food.source === 'usda' && 'Alimento de la base del USDA (en inglés): úsalo si no está en la lista colombiana.',
  ].filter((x): x is string => !!x)

  return (
    <div className="card stack-sm food-editor">
      <div className="spread">
        <strong>
          {food.name}
          {notes.length > 0 && (
            <Info title={food.name}>
              {notes.map((n) => (
                <p key={n}>{n}</p>
              ))}
            </Info>
          )}
        </strong>
        {food.source === 'usda' && <span className="badge">USDA · en inglés</span>}
        {food.source === 'recipe' && <span className="badge">Preparación estimada</span>}
        {food.source === 'myrecipe' && <span className="badge accent">Tu receta</span>}
      </div>

      {product?.target.kind === 'shared' && profile && <ProductInfo item={product.target.item} profile={profile} onEdit={product.edit} />}
      {product?.target.kind === 'custom' && (
        <button type="button" className="btn small" style={{ alignSelf: 'flex-start' }} onClick={product.edit}>
          Corregir datos del producto
        </button>
      )}

      {food.raw && food.cooked && !food.recipe && (
        <div className="row">
          <span className="muted" style={{ fontSize: '0.85rem' }}>
            Pesado en
          </span>
          <div className="chips">
            {(['raw', 'cooked'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`chip${state === s ? ' on' : ''}`}
                onClick={() => {
                  setState(s)
                  if (unit?.state && unit.state !== s) setUnitIdx(-1)
                }}
              >
                {s === 'raw' ? 'Crudo' : 'Cocido'}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="row" style={{ alignItems: 'flex-end' }}>
        {(!hands || unitIdx < 0) && (
          <label className="field" style={{ width: 130 }}>
            Gramos
            <input
              type="number"
              inputMode="decimal"
              value={unit ? '' : gramsText}
              placeholder={unit ? `${fmtNum(Math.round(grams))} g` : ''}
              onChange={(e) => {
                setUnitIdx(-1)
                setGramsText(e.target.value)
              }}
              autoFocus={!hands}
            />
          </label>
        )}
        {unit && (
          <label className="field" style={{ width: 110 }}>
            Cantidad
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {fmtNum(n)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {visibleUnits.length > 0 && (
        <div className="chips">
          {visibleUnits.map(({ u, i }) => (
            <button
              key={i}
              type="button"
              className={`chip${unitIdx === i ? ' on' : ''}`}
              onClick={() => pickUnit(i)}
              title={`${u.grams} g`}
            >
              {u.hand ? '✋ ' : ''}
              {u.label}
              {u.state && food.raw && food.cooked && !food.recipe ? ` (${u.state === 'raw' ? 'crudo' : 'cocido'})` : ''}
            </button>
          ))}
          {hands && unitIdx >= 0 && (
            <button type="button" className="chip" onClick={() => setUnitIdx(-1)}>
              En gramos
            </button>
          )}
        </div>
      )}
      {yieldG && grams > 0 && !unit?.count && (
        <p className="muted" style={{ fontSize: '0.8rem', margin: 0 }}>
          {state === 'raw'
            ? `${fmtNum(Math.round(grams))} g crudos ≈ ${Math.round((grams * yieldG) / 100)} g cocidos.`
            : `${fmtNum(Math.round(grams))} g cocidos ≈ ${Math.round((grams * 100) / yieldG)} g crudos.`}
        </p>
      )}

      {ingredient ? null : fatOpen ? (
        <div className="stack-sm fat-box">
          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>
            ¿Se usó aceite, mantequilla o grasa?
            <Info title="Grasa de cocción">
              <p>Es lo que más se olvida registrar: 1 cucharada de aceite son ~120 kcal.</p>
              <p>
                Si cocinaste para varias personas, pon cuántas porciones salieron: 1 cucharada de aceite en un arroz para 5 porciones le deja
                a tu plato 1/5.
              </p>
            </Info>
          </span>
          <div className="chips">
            <button type="button" className={`chip${fatUsed === false ? ' on' : ''}`} onClick={() => setFatUsed(false)}>
              No, sin grasa
            </button>
            <button type="button" className={`chip${fatUsed ? ' on' : ''}`} onClick={() => setFatUsed(true)}>
              Sí
            </button>
          </div>
          {fatUsed && (
            <>
              <div className="row" style={{ alignItems: 'flex-end' }}>
                <label className="field" style={{ flex: '1 1 160px' }}>
                  Grasa
                  <select value={fatSource} onChange={(e) => setFatSource(e.target.value)}>
                    {FAT_SOURCES.map((k) => (
                      <option key={k} value={k}>
                        {foodDb.byKey.get(k)?.name ?? k}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field" style={{ width: 80 }}>
                  Cantidad
                  <input type="number" inputMode="decimal" value={fatAmount} onChange={(e) => setFatAmount(e.target.value)} />
                </label>
                <label className="field" style={{ width: 140 }}>
                  Medida
                  <select value={fatMeasure} onChange={(e) => setFatMeasure(e.target.value as FatMeasure)}>
                    {FAT_MEASURES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field" style={{ width: 110 }}>
                  Porciones
                  <input type="number" inputMode="numeric" min={1} value={portions} onChange={(e) => setPortions(e.target.value)} />
                </label>
              </div>
              {addedFat && (
                <p className="muted" style={{ fontSize: '0.8rem', margin: 0 }}>
                  A tu porción: {fmtNum(addedFat.grams)} g ({r0(scale(addedFat.per100, addedFat.grams).kcal)} kcal).
                </p>
              )}
            </>
          )}
        </div>
      ) : (
        <button type="button" className="btn small" style={{ alignSelf: 'flex-start' }} onClick={() => setFatOpen(true)}>
          + Aceite o grasa de cocción
        </button>
      )}

      <div className="spread">
        <span>
          <strong>{r0(preview.kcal)} kcal</strong> <MacroLine m={preview} />
        </span>
        <div className="row">
          <button type="button" className="btn small" onClick={onCancel}>
            Cancelar
          </button>
          <button type="button" className="btn small primary" disabled={grams <= 0 || fatMissing} onClick={save}>
            {entry ? 'Guardar' : ingredient ? 'Agregar a la receta' : 'Agregar'}
          </button>
        </div>
      </div>
    </div>
  )
}

// --- Producto con tabla nutricional (crear o corregir) ---------------------------------------------

export type ProductTarget = { kind: 'shared'; item: SharedFood } | { kind: 'custom'; item: CustomFood }

const str = (n: number | undefined) => (n === undefined ? '' : String(Math.round(n * 10) / 10))

export function ProductForm({
  profile,
  initial,
  origin,
  note,
  editing,
  onSaved,
  onCancel,
}: {
  profile: Profile
  initial?: Partial<FoodLabel>
  origin?: 'off'
  note?: string
  editing?: ProductTarget
  onSaved: (f: Food) => void
  onCancel: () => void
}) {
  const { engine, status } = useSync()
  const start = editing?.item ?? initial
  const [name, setName] = useState(start?.name ?? '')
  const [brand, setBrand] = useState(start?.brand ?? '')
  const [basis, setBasis] = useState<'100' | 'portion'>(start?.per100 ? '100' : 'portion')
  const [portionG, setPortionG] = useState(str(start?.portion?.grams))
  const [portionLabel, setPortionLabel] = useState(start?.portion?.label ?? '')
  const m = start?.per100
  const [v, setV] = useState({ kcal: str(m?.kcal), p: str(m?.p), f: str(m?.f), c: str(m?.c), fib: str(m?.fib) })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const num = (x: string) => Number(x.replace(',', '.')) || 0
  const base = basis === '100' ? 100 : num(portionG)
  const valid = name.trim() !== '' && base > 0 && v.kcal !== ''
  const k = base > 0 ? 100 / base : 0
  const per100: Macros = { kcal: num(v.kcal) * k, p: num(v.p) * k, f: num(v.f) * k, c: num(v.c) * k, fib: num(v.fib) * k }
  const warnings = valid ? checkLabel(per100) : []
  const shared = editing ? editing.kind === 'shared' : !!engine?.canShare() && status.state !== 'signed-out'

  async function save() {
    setSaving(true)
    setError(undefined)
    const r1 = (x: number) => Math.round(x * 10) / 10
    const label: FoodLabel = {
      name: name.trim(),
      brand: brand.trim() || undefined,
      barcode: start?.barcode,
      per100: { kcal: Math.round(per100.kcal), p: r1(per100.p), f: r1(per100.f), c: r1(per100.c), fib: r1(per100.fib) },
      portion: num(portionG) > 0 ? { label: portionLabel.trim() || 'Porción', grams: num(portionG) } : undefined,
    }
    try {
      if (shared && engine) {
        const item = await engine.saveSharedFood(label, {
          id: editing?.item.id,
          source: origin === 'off' ? 'off' : 'label',
          byName: profile.name,
        })
        onSaved(sharedToFood(item))
      } else {
        const item: CustomFood = {
          ...(editing?.kind === 'custom' ? editing.item : { id: crypto.randomUUID(), createdAt: new Date().toISOString() }),
          ...label,
          profileId: profile.id,
        }
        await db.customFoods.put(item)
        onSaved(customToFood(item))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setSaving(false)
    }
  }

  const field = (key: keyof typeof v, label: string) => (
    <label className="field">
      {label}
      <input type="number" inputMode="decimal" value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })} />
    </label>
  )

  return (
    <div className="card stack-sm food-editor">
      <div className="spread">
        <strong>
          {editing ? 'Corregir producto' : 'Nuevo producto'}
          <Info title="Productos con etiqueta">
            <p>
              {editing
                ? 'Compara con la etiqueta y corrige lo que esté mal. La versión anterior queda guardada por si hay que volver a ella.'
                : 'Copia la tabla nutricional del empaque (sirve para marcas de tienda como D1 o Ara).'}
            </p>
            <p>
              {shared
                ? 'Queda en la lista común del grupo: todos lo encontrarán al buscar o escanear. Después solo el administrador puede corregirlo.'
                : 'Queda guardado solo para ti (inicia sesión para compartirlo con el grupo).'}
            </p>
          </Info>
        </strong>
        {start?.barcode && <span className="badge">Código {start.barcode}</span>}
      </div>
      {note && <div className="alert info">{note}</div>}
      {shared && !editing && (
        <p className="muted" style={{ fontSize: '0.8rem', margin: 0 }}>
          Se compartirá con el grupo: revisa bien la etiqueta.
        </p>
      )}
      <div className="grid-tight">
        <label className="field">
          Nombre
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Queso campesino" />
        </label>
        <label className="field">
          Marca o tienda (opcional)
          <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="D1" />
        </label>
      </div>
      <div className="row">
        <span className="muted" style={{ fontSize: '0.85rem' }}>
          Los valores de la etiqueta son
        </span>
        <div className="chips">
          <button type="button" className={`chip${basis === 'portion' ? ' on' : ''}`} onClick={() => setBasis('portion')}>
            Por porción
          </button>
          <button type="button" className={`chip${basis === '100' ? ' on' : ''}`} onClick={() => setBasis('100')}>
            Por 100 g o 100 ml
          </button>
        </div>
      </div>
      <div className="grid-tight">
        <label className="field">
          Tamaño de porción (g o ml){basis === '100' && ' — opcional'}
          <input type="number" inputMode="decimal" value={portionG} onChange={(e) => setPortionG(e.target.value)} />
        </label>
        <label className="field">
          Nombre de la porción (opcional)
          <input value={portionLabel} onChange={(e) => setPortionLabel(e.target.value)} placeholder="2 galletas, 1 tajada…" />
        </label>
      </div>
      <div className="grid-tight">
        {field('kcal', 'Calorías (kcal)')}
        {field('p', 'Proteína (g)')}
        {field('f', 'Grasa total (g)')}
        {field('c', 'Carbohidratos (g)')}
        {field('fib', 'Fibra (g, opcional)')}
      </div>
      {warnings.map((w) => (
        <div key={w} className="alert warn">
          {w}
        </div>
      ))}
      {error && <div className="alert danger">{error}</div>}
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn small" onClick={onCancel}>
          Cancelar
        </button>
        <button type="button" className="btn small primary" disabled={!valid || saving} onClick={save}>
          {warnings.length ? 'Guardar de todos modos' : editing ? 'Guardar corrección' : 'Guardar producto'}
        </button>
      </div>
    </div>
  )
}

/**
 * Quién agregó y corrigió un producto del grupo. El administrador corrige, restaura versiones y
 * elimina; el resto puede reportar un error para que lo revise.
 */
function ProductInfo({ item, profile, onEdit }: { item: SharedFood; profile: Profile; onEdit: () => void }) {
  const { engine, status } = useSync()
  const admin = !!status.isAdmin
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)
  const fmt = (ms: number) => new Date(ms).toLocaleDateString('es', { day: 'numeric', month: 'short' })

  async function restore(ver: SharedFoodVersion) {
    if (!engine || !confirm(`¿Volver a la versión de ${ver.byName} del ${fmt(ver.at)}?`)) return
    setBusy(true)
    const { byName: _b, at: _a, ...label } = ver
    try {
      await engine.saveSharedFood(label, { id: item.id, source: item.source, byName: profile.name })
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
  }

  async function report() {
    if (!engine) return
    setBusy(true)
    try {
      await engine.reportSharedFood(item, message.trim(), profile.name)
      setSent(true)
      setReporting(false)
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
  }

  return (
    <div className="stack-sm" style={{ fontSize: '0.8rem' }}>
      <span className="muted">
        Producto del grupo{item.source === 'off' ? ' (datos de Open Food Facts)' : ''} · agregado por {item.createdByName}
        {item.versions.length > 0 && ` · corregido por ${item.updatedByName} el ${fmt(item.updatedAt)}`}
      </span>
      {admin ? (
        <div className="row">
          <button type="button" className="btn small" onClick={onEdit}>
            Corregir datos
          </button>
          {item.versions.length > 0 && (
            <button type="button" className="btn small" onClick={() => setOpen(!open)}>
              Versiones anteriores ({item.versions.length})
            </button>
          )}
          <button
            type="button"
            className="btn small danger"
            onClick={() => confirm('¿Eliminar este producto de la lista común?') && engine?.deleteSharedFood(item.id)}
          >
            Eliminar de la lista
          </button>
        </div>
      ) : sent ? (
        <span className="badge accent" style={{ alignSelf: 'flex-start' }}>
          Reporte enviado: el administrador lo revisará
        </span>
      ) : reporting ? (
        <div className="stack-sm fat-box">
          <label className="field">
            ¿Qué está mal?
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ej.: la etiqueta dice 120 kcal por porción de 30 g, no 140."
            />
          </label>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn small" onClick={() => setReporting(false)}>
              Cancelar
            </button>
            <button type="button" className="btn small primary" disabled={busy || message.trim().length < 5} onClick={report}>
              Enviar reporte
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn small" style={{ alignSelf: 'flex-start' }} onClick={() => setReporting(true)}>
          Reportar un error
        </button>
      )}
      {admin &&
        open &&
        item.versions.map((ver) => (
          <div key={ver.at} className="spread fat-box">
            <span>
              {fmt(ver.at)} · {ver.byName}: {ver.name}
              {ver.brand ? ` (${ver.brand})` : ''} — {Math.round(ver.per100.kcal)} kcal, P {ver.per100.p} · G {ver.per100.f} · C {ver.per100.c} por 100 g
            </span>
            <button type="button" className="btn small" disabled={busy} onClick={() => restore(ver)}>
              Restaurar
            </button>
          </div>
        ))}
    </div>
  )
}

// --- Buscador ----------------------------------------------------------------------------------------

function FoodPicker({
  foods,
  frequent,
  recipes = [],
  savedMeals = [],
  onPick,
  onPickMeal,
  onCreate,
  onScan,
  onCancel,
  placeholder = 'Buscar: arroz, pechuga, arepa, lomo de cerdo…',
}: {
  foods: Food[]
  frequent: Food[]
  recipes?: Food[]
  savedMeals?: Recipe[]
  onPick: (f: Food) => void
  onPickMeal?: (r: Recipe) => void
  onCreate?: (name: string) => void
  onScan?: () => void
  onCancel: () => void
  placeholder?: string
}) {
  const [q, setQ] = useState('')
  const results = useMemo(() => searchFoods(foods, q), [foods, q])
  const street = useMemo(
    () => (onPickMeal ? foods.filter((f) => f.group === STREET_GROUP).sort((a, b) => a.name.localeCompare(b.name)) : []),
    [foods, onPickMeal],
  )
  const section = (title: string) => (
    <span className="muted" style={{ fontSize: '0.8rem' }}>
      {title}
    </span>
  )
  return (
    <div className="card stack-sm food-editor">
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input autoFocus placeholder={placeholder} value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="btn small" onClick={onCancel}>
          Cerrar
        </button>
      </div>
      {onScan && (
        <button type="button" className="btn small primary" style={{ alignSelf: 'flex-start' }} onClick={onScan}>
          Escanear código de barras
        </button>
      )}
      {q.trim().length < 2 ? (
        <>
          {savedMeals.length > 0 && onPickMeal && (
            <>
              {section('Comidas guardadas (se agregan completas)')}
              <div className="chips">
                {savedMeals.map((r) => (
                  <button key={r.id} type="button" className="chip" onClick={() => onPickMeal(r)}>
                    {r.name} · {r0(totals(r.items).kcal)} kcal
                  </button>
                ))}
              </div>
            </>
          )}
          {recipes.length > 0 && (
            <>
              {section('Mis recetas')}
              <div className="chips">
                {recipes.map((f) => (
                  <button key={f.key} type="button" className="chip" onClick={() => onPick(f)}>
                    {f.name}
                  </button>
                ))}
              </div>
            </>
          )}
          {frequent.length > 0 && (
            <>
              {section('Lo que más registras')}
              <div className="chips">
                {frequent.map((f) => (
                  <button key={f.key} type="button" className="chip" onClick={() => onPick(f)}>
                    {f.name}
                  </button>
                ))}
              </div>
            </>
          )}
          {street.length > 0 && (
            <details className="table-toggle">
              <summary>Comida de calle (empanadas, buñuelos, chuzos…)</summary>
              <div className="chips" style={{ marginTop: '0.4rem' }}>
                {street.map((f) => (
                  <button key={f.key} type="button" className="chip" onClick={() => onPick(f)}>
                    {f.name}
                  </button>
                ))}
              </div>
            </details>
          )}
        </>
      ) : (
        <div className="food-results">
          {results.map((f) => {
            const m = f.raw ?? f.cooked!
            const portion = f.source === 'myrecipe' ? f.units[0] : undefined
            return (
              <button key={f.key} type="button" className="food-result" onClick={() => onPick(f)}>
                <span>
                  {f.name}
                  <span className="muted" style={{ fontSize: '0.75rem' }}>
                    {' '}
                    · {f.source === 'usda' ? 'USDA' : f.group}
                  </span>
                </span>
                <span className="muted" style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                  {portion
                    ? `${r0(scale(m, portion.grams).kcal)} kcal · P ${r0(scale(m, portion.grams).p)} g por porción`
                    : `${r0(m.kcal)} kcal/100 g${f.raw && f.cooked && !f.recipe ? ' crudo' : ''}`}
                </span>
              </button>
            )
          })}
          {results.length === 0 && (
            <p className="muted">Sin resultados. Prueba con otra palabra{onCreate ? ' o agrégalo con su etiqueta' : ''}.</p>
          )}
        </div>
      )}
      {onCreate && (
        <button type="button" className="btn small" style={{ alignSelf: 'flex-start' }} onClick={() => onCreate(q.trim())}>
          + Producto con tabla nutricional (marca, tienda…)
        </button>
      )}
    </div>
  )
}

// --- Recetas propias y comidas guardadas ---------------------------------------------------------------

/** «150 g crudo», «2 × huevo AA (112 g)»… para un ingrediente. */
function itemText(i: RecipeItem, byKey: Map<string, Food>): string {
  return amountText({ ...i, id: '', profileId: '', date: '', createdAt: '', meal: 'lunch' }, byKey.get(i.foodKey))
}

function RecipeBuilder({
  initial,
  kind,
  profile,
  foodDb,
  foods,
  frequent,
  byKey,
  hands,
  onDone,
}: {
  initial?: Recipe
  kind: Recipe['kind']
  profile: Profile
  foodDb: FoodDb
  foods: Food[]
  frequent: Food[]
  byKey: Map<string, Food>
  hands: boolean
  onDone: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [items, setItems] = useState<RecipeItem[]>(initial?.items ?? [])
  const [portions, setPortions] = useState(String(initial?.portions ?? 4))
  const [cookedG, setCookedG] = useState(initial?.cookedG ? String(initial.cookedG) : '')
  const [sub, setSub] = useState<{ step: 'search' } | { step: 'edit'; food: Food; index?: number }>()
  const isRecipe = kind === 'recipe'
  const nPortions = Math.max(1, Math.round(Number(portions) || 1))
  const cooked = Number(cookedG.replace(',', '.')) || undefined
  const total = totals(items)
  const per = recipePortion({ items, portions: isRecipe ? nPortions : 1 })
  const weight = recipeWeight({ items, cookedG: cooked })
  const proteinPct = total.kcal > 0 ? Math.round(((total.p * 4) / total.kcal) * 100) : 0
  // Una receta no puede contenerse a sí misma.
  const pickable = initial ? foods.filter((f) => f.key !== `myrecipe:${initial.id}`) : foods

  async function save() {
    const now = new Date().toISOString()
    await db.recipes.put({
      id: initial?.id ?? crypto.randomUUID(),
      profileId: profile.id,
      kind,
      name: name.trim(),
      items,
      portions: isRecipe ? nPortions : undefined,
      cookedG: isRecipe ? cooked : undefined,
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
    })
    onDone()
  }

  return (
    <div className="card stack-sm">
      <div className="spread">
        <h2 style={{ margin: 0 }}>
          {initial ? 'Editar' : 'Nueva'} {isRecipe ? 'receta' : 'comida guardada'}
          <Info title={isRecipe ? 'Recetas' : 'Comidas guardadas'}>
            {isRecipe ? (
              <>
                <p>Para lo que cocinas en cantidad (seco de pollo, lentejas, sudado…).</p>
                <p>
                  <strong>Pesa cada ingrediente en crudo</strong> antes de cocinar e incluye el aceite como un ingrediente más.
                </p>
                <p>
                  Después la registras por porciones. Si pesas la olla al final (llena menos vacía), también puedes registrar los gramos
                  servidos.
                </p>
              </>
            ) : (
              <p>Un grupo de alimentos que comes seguido (tu desayuno de siempre, el algo del gimnasio…). Se agrega completo con un toque.</p>
            )}
          </Info>
        </h2>
        <button type="button" className="btn small" onClick={onDone}>
          Cerrar
        </button>
      </div>
      <label className="field">
        Nombre
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={isRecipe ? 'Pollo sudado con papa' : 'Desayuno de siempre'} />
      </label>

      <div className="stack-sm">
        <strong style={{ fontSize: '0.9rem' }}>{isRecipe ? 'Ingredientes (en crudo)' : 'Alimentos'}</strong>
        {items.length === 0 && <span className="muted" style={{ fontSize: '0.85rem' }}>Aún no hay nada.</span>}
        {items.map((it, i) => {
          if (sub?.step === 'edit' && sub.index === i) return null
          const em = entryMacros(it)
          return (
            <div key={i} className="food-entry">
              <button
                type="button"
                className="food-entry-main"
                onClick={() => setSub({ step: 'edit', food: byKey.get(it.foodKey) ?? foodFromEntry({ ...it, id: '', profileId: '', date: '', createdAt: '', meal: 'lunch' }), index: i })}
              >
                <span>
                  {it.name}
                  <span className="muted" style={{ fontSize: '0.8rem' }}>
                    {' '}
                    · {itemText(it, byKey)}
                  </span>
                </span>
                <span style={{ whiteSpace: 'nowrap' }}>
                  {r0(em.kcal)} kcal <MacroLine m={em} />
                </span>
              </button>
              <button type="button" className="btn small danger" aria-label={`Quitar ${it.name}`} onClick={() => setItems(items.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
          )
        })}
        {sub?.step === 'search' && (
          <FoodPicker
            foods={pickable}
            frequent={frequent}
            placeholder={isRecipe ? 'Ingrediente: pechuga, arroz, aceite…' : 'Buscar alimento…'}
            onPick={(food) => setSub({ step: 'edit', food })}
            onCancel={() => setSub(undefined)}
          />
        )}
        {sub?.step === 'edit' && (
          <EntryEditor
            key={`${sub.food.key}-${sub.index ?? 'new'}`}
            draft={{ food: sub.food }}
            last={sub.index !== undefined ? items[sub.index] : undefined}
            db={foodDb}
            meal="lunch"
            hands={hands && !isRecipe}
            ingredient={isRecipe}
            onSave={(data) => {
              const item = toRecipeItem(data)
              setItems(sub.index !== undefined ? items.map((x, j) => (j === sub.index ? item : x)) : [...items, item])
              setSub(undefined)
            }}
            onCancel={() => setSub(undefined)}
          />
        )}
        {!sub && (
          <button type="button" className="btn small" style={{ alignSelf: 'flex-start' }} onClick={() => setSub({ step: 'search' })}>
            + {isRecipe ? 'Ingrediente' : 'Alimento'}
          </button>
        )}
      </div>

      {isRecipe && (
        <div className="grid-tight">
          <label className="field">
            Porciones que salen
            <input type="number" inputMode="numeric" min={1} value={portions} onChange={(e) => setPortions(e.target.value)} />
          </label>
          <label className="field">
            Peso final cocido (g, opcional)
            <input
              type="number"
              inputMode="decimal"
              value={cookedG}
              placeholder={items.length ? `Sin pesar: ${r0(weight)} g crudos` : ''}
              onChange={(e) => setCookedG(e.target.value)}
            />
            <span className="hint">Olla llena menos olla vacía.</span>
          </label>
        </div>
      )}

      {items.length > 0 && (
        <div className="fat-box stack-sm">
          <div className="spread">
            <strong>{isRecipe ? 'Cada porción' : 'Total'}</strong>
            <span>
              <strong>{r0(per.kcal)} kcal</strong> <MacroLine m={per} />
            </span>
          </div>
          {isRecipe && (
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              Receta completa: {r0(total.kcal)} kcal · P {r0(total.p)} g{cooked ? ` · porción de ~${r0(cooked / nPortions)} g cocidos` : ''}
            </span>
          )}
          <span className="muted" style={{ fontSize: '0.8rem' }}>
            Proteína: {proteinPct} % de las calorías{proteinPct < 30 ? ' · baja para una comida principal' : ''}
          </span>
        </div>
      )}

      <div className="row" style={{ justifyContent: 'flex-end' }}>
        {initial && (
          <button
            type="button"
            className="btn small danger"
            onClick={async () => {
              if (!confirm(`¿Eliminar «${initial.name}»? Lo que ya registraste no cambia.`)) return
              await db.recipes.delete(initial.id)
              onDone()
            }}
          >
            Eliminar
          </button>
        )}
        <button type="button" className="btn small primary" disabled={!name.trim() || items.length === 0 || !!sub} onClick={save}>
          Guardar
        </button>
      </div>
    </div>
  )
}

// --- Sugerencias ---------------------------------------------------------------------------------------

function suggestAmount(i: SuggestItem): string {
  if (i.measure) return `${fmtNum(i.measure.count)} × ${i.measure.label.charAt(0).toLowerCase()}${i.measure.label.slice(1)}`
  const both = i.food.raw && i.food.cooked && !i.food.recipe
  const st = both ? (i.state === 'raw' ? ' en crudo' : ' cocido') : ''
  return `${i.grams} g${st}${i.cookedG ? ` (≈ ${i.cookedG} g cocido)` : ''}`
}

function Suggestions({
  remaining,
  left,
  candidates,
  familiar,
  preferredUnit,
  nextMeal,
  onPick,
}: {
  remaining: Macros
  left: number
  candidates: Food[]
  familiar: Set<string>
  preferredUnit: Map<string, string>
  nextMeal: MealSlot
  onPick: (meal: MealSlot, item: SuggestItem) => void
}) {
  const [open, setOpen] = useState(false)
  const [scope, setScope] = useState<'next' | 'all'>('next')
  const [meal, setMeal] = useState<MealSlot>(nextMeal)
  const n = scope === 'next' ? left : 1
  const target: Macros = { kcal: remaining.kcal / n, p: remaining.p / n, f: remaining.f / n, c: remaining.c / n, fib: 0 }
  const combos = useMemo(
    () => (open ? suggestCombos(target, candidates, { familiar, preferredUnit }) : []),
    [open, target.kcal, target.p, target.f, target.c, candidates, familiar, preferredUnit],
  )

  if (!open) {
    return (
      <button type="button" className="btn" onClick={() => setOpen(true)}>
        ¿Qué como para llegar a mis macros?
      </button>
    )
  }
  return (
    <div className="card stack-sm">
      <div className="spread">
        <h2 style={{ margin: 0 }}>
          Sugerencias
          <Info title="Cómo se arman">
            <p>La proteína va primero: cada opción cubre la proteína de la comida y luego completa carbohidratos y grasa.</p>
            <p>Se usan sobre todo los alimentos que ya registras y tus recetas.</p>
            <p>Las cantidades son en crudo cuando aplica: pesar en crudo es lo más preciso. Toca un alimento para registrarlo.</p>
            <p>Súmale uno o dos puños de verduras: casi no cambian los números y dan fibra y saciedad.</p>
          </Info>
        </h2>
        <button type="button" className="btn small" onClick={() => setOpen(false)}>
          Cerrar
        </button>
      </div>
      <div className="chips">
        <button type="button" className={`chip${scope === 'next' ? ' on' : ''}`} onClick={() => setScope('next')}>
          Próxima comida{left > 1 ? ` (1 de ${left})` : ''}
        </button>
        <button type="button" className={`chip${scope === 'all' ? ' on' : ''}`} onClick={() => setScope('all')}>
          Todo lo que falta hoy
        </button>
      </div>
      <p className="muted" style={{ fontSize: '0.85rem', margin: 0 }}>
        Objetivo: ~{r0(target.kcal)} kcal · <strong>P {r0(target.p)} g</strong> · G {r0(target.f)} g · C {r0(target.c)} g
      </p>
      <label className="field" style={{ maxWidth: 220 }}>
        Registrar en
        <select value={meal} onChange={(e) => setMeal(e.target.value as MealSlot)}>
          {MEALS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      {combos.length === 0 && (
        <p className="muted" style={{ margin: 0 }}>
          {target.kcal < 80 ? 'Ya casi llegas a tus calorías del día: no hace falta otra comida.' : 'No hay sugerencias con los alimentos disponibles.'}
        </p>
      )}
      {combos.map((s, k) => (
        <div key={k} className="fat-box stack-sm">
          <div className="spread">
            <strong style={{ fontSize: '0.9rem' }}>Opción {k + 1}</strong>
            <span style={{ fontSize: '0.85rem' }}>
              {r0(s.total.kcal)} kcal <MacroLine m={s.total} />
            </span>
          </div>
          {s.items.map((i) => (
            <button key={i.food.key} type="button" className="food-result" onClick={() => onPick(meal, i)}>
              <span>
                {i.food.name}
                {familiar.has(i.food.key) && (
                  <span className="muted" style={{ fontSize: '0.75rem' }}>
                    {' '}
                    · lo comes seguido
                  </span>
                )}
              </span>
              <span className="muted" style={{ fontSize: '0.8rem', textAlign: 'right' }}>
                {suggestAmount(i)}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

// --- Diario --------------------------------------------------------------------------------------------

type Panel = { meal: MealSlot } & (
  | { step: 'search' }
  | { step: 'scan' }
  | { step: 'lookup'; code: string }
  | { step: 'product'; initial?: Partial<FoodLabel>; origin?: 'off'; note?: string; editing?: ProductTarget; back?: Draft }
  | { step: 'edit'; draft: Draft }
)

export function FoodDiary({ profile, targets, meals }: { profile: Profile; targets: DayTargets; meals: number }) {
  const { db: foodDb, error } = useFoodDb()
  const [date, setDate] = useState(todayISO())
  const [panel, setPanel] = useState<Panel>()
  const [builder, setBuilder] = useState<{ kind: Recipe['kind']; initial?: Recipe }>()
  const hands = profile.foodMode === 'hands'

  const entries = useLiveQuery(() => db.foodLogs.where('[profileId+date]').equals([profile.id, date]).toArray(), [profile.id, date])
  const history = useLiveQuery(() => db.foodLogs.where('profileId').equals(profile.id).toArray(), [profile.id])
  const customs = useLiveQuery(() => db.customFoods.where('profileId').equals(profile.id).toArray(), [profile.id])
  const shared = useLiveQuery(() => db.sharedFoods.toArray(), [])
  const recipes = useLiveQuery(() => db.recipes.where('profileId').equals(profile.id).toArray(), [profile.id])
  const ownRecipes = useMemo(() => (recipes ?? []).filter((r) => r.kind === 'recipe').sort((a, b) => a.name.localeCompare(b.name)), [recipes])
  const savedMeals = useMemo(() => (recipes ?? []).filter((r) => r.kind === 'meal').sort((a, b) => a.name.localeCompare(b.name)), [recipes])
  const recipeFoods = useMemo(() => ownRecipes.map(recipeToFood), [ownRecipes])

  const sharedById = useMemo(() => new Map((shared ?? []).map((x) => [x.id, x])), [shared])
  const allFoods = useMemo(
    () => [...recipeFoods, ...(shared ?? []).map(sharedToFood), ...(customs ?? []).map(customToFood), ...(foodDb?.foods ?? [])],
    [recipeFoods, shared, customs, foodDb],
  )
  const byKey = useMemo(() => new Map(allFoods.map((f) => [f.key, f])), [allFoods])
  const groups = useMemo(() => new Map(allFoods.map((f) => [f.key, f.group])), [allFoods])

  const sortedHistory = useMemo(() => [...(history ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [history])
  // Lo que más se registra (últimos 60 días); si aún hay poco historial, se completa con lo reciente.
  const frequent = useMemo(() => {
    const keys = frequentFoodKeys(sortedHistory, todayISO())
    for (const e of sortedHistory) {
      if (keys.length >= 16) break
      if (!keys.includes(e.foodKey)) keys.push(e.foodKey)
    }
    return keys.map((k) => byKey.get(k)).filter((f): f is Food => !!f && f.source !== 'myrecipe')
  }, [sortedHistory, byKey])
  const familiar = useMemo(() => new Set([...frequent.map((f) => f.key), ...recipeFoods.map((f) => f.key)]), [frequent, recipeFoods])
  // La medida con que la persona registra cada alimento (p. ej. «Huevo AA»), para sugerir igual.
  const preferredUnit = useMemo(() => {
    const m = new Map<string, string>()
    for (const e of sortedHistory) if (e.measure && !m.has(e.foodKey)) m.set(e.foodKey, e.measure.label)
    return m
  }, [sortedHistory])
  const candidates = useMemo(
    () => [
      ...recipeFoods,
      ...frequent,
      ...[...STAPLES.protein, ...STAPLES.carb, ...STAPLES.fat].map((k) => byKey.get(k)).filter((f): f is Food => !!f),
    ],
    [recipeFoods, frequent, byKey],
  )

  // Desde el Panel («+ Registrar comida»): abre el buscador en la siguiente comida del día.
  const [params, setParams] = useSearchParams()
  const wantsLog = params.get('registrar') === '1'
  const ready = !!foodDb && !!entries
  useEffect(() => {
    if (!wantsLog || !ready) return
    setParams({}, { replace: true })
    const used = MEALS.map((m, i) => (entries!.some((e) => e.meal === m.id) ? i : -1)).filter((i) => i >= 0)
    const meal = MEALS[Math.min(MEALS.length - 1, (used.at(-1) ?? -1) + 1)].id
    setDate(todayISO())
    setPanel({ meal, step: 'search' })
    setTimeout(() => document.getElementById(`meal-${meal}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }, [wantsLog, ready, entries, setParams])

  if (error) return <div className="alert warn">{error}</div>
  if (!foodDb || !entries) return <div className="card empty">Cargando alimentos…</div>

  const day = totals(entries)
  const complete = date < todayISO()
  const feedback = dayFeedback(day, targets, entries, groups, complete)

  async function saveEntry(data: Omit<FoodLog, 'id' | 'profileId' | 'date' | 'createdAt'>, existing?: FoodLog) {
    await db.foodLogs.put({
      ...data,
      id: existing?.id ?? crypto.randomUUID(),
      profileId: profile.id,
      date: existing?.date ?? date,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    })
    setPanel(undefined)
  }

  /** Código escaneado: primero lo conocido (grupo o propio), luego Open Food Facts, si no la etiqueta. */
  async function handleCode(meal: MealSlot, code: string) {
    const known = allFoods.find((f) => f.barcode === code)
    if (known) return setPanel({ meal, step: 'edit', draft: { food: known } })
    setPanel({ meal, step: 'lookup', code })
    try {
      const found = await fetchOpenFoodFacts(code)
      setPanel(
        !found
          ? { meal, step: 'product', initial: { barcode: code }, note: 'Este código aún no está en ninguna base. Copia la tabla nutricional del empaque.' }
          : found.complete
            ? {
                meal,
                step: 'product',
                initial: found.label,
                origin: 'off',
                note: 'Encontrado en Open Food Facts. Compáralo con la etiqueta antes de guardar: a veces los datos son de otra presentación o de otro país.',
              }
            : {
                meal,
                step: 'product',
                initial: found.label,
                note:
                  'El producto está en Open Food Facts, pero sin tabla nutricional. Copia los valores del empaque; ' +
                  'si entraste con tu cuenta, queda en la lista común y nadie más del grupo tendrá que hacerlo.',
              },
      )
    } catch {
      setPanel({ meal, step: 'product', initial: { barcode: code }, note: 'No se pudo consultar Open Food Facts (¿sin conexión?). Puedes copiar la etiqueta del empaque.' })
    }
  }

  /** Agrega de una vez todos los alimentos de una comida guardada. */
  async function addSavedMeal(meal: MealSlot, r: Recipe) {
    const now = Date.now()
    await db.foodLogs.bulkPut(
      r.items.map((it, i) => ({
        ...it,
        id: crypto.randomUUID(),
        profileId: profile.id,
        date,
        meal,
        createdAt: new Date(now + i).toISOString(),
      })),
    )
    setPanel(undefined)
  }

  async function saveMealAs(items: FoodLog[], label: string) {
    const name = prompt('Nombre de la comida (p. ej. «Desayuno de siempre»):', label)?.trim()
    if (!name) return
    const now = new Date().toISOString()
    await db.recipes.put({
      id: crypto.randomUUID(),
      profileId: profile.id,
      kind: 'meal',
      name,
      items: items.map(toRecipeItem),
      createdAt: now,
      updatedAt: now,
    })
    alert(`«${name}» quedó guardada: la encuentras al tocar «+ Agregar» en cualquier comida.`)
  }

  async function copyPreviousDay() {
    const prev = await db.foodLogs
      .where('[profileId+date]')
      .equals([profile.id, addDays(date, -1)])
      .toArray()
    if (prev.length === 0) {
      alert('El día anterior no tiene registros.')
      return
    }
    const now = new Date().toISOString()
    await db.foodLogs.bulkPut(
      prev.map((e) => ({
        ...e,
        id: crypto.randomUUID(),
        date,
        createdAt: now,
      })),
    )
  }

  const palmsPerMeal = Math.max(1, Math.round((targets.proteinG / meals / PALM_PROTEIN_G) * 2) / 2)
  const fistsPerMeal = Math.max(0.5, Math.round((targets.carbsG / meals / 42) * 2) / 2)
  const thumbsPerMeal = Math.max(0.5, Math.round(((targets.fatG * 0.5) / meals / 14) * 2) / 2)

  const isToday = date === todayISO()
  const remaining: Macros = { kcal: targets.kcal - day.kcal, p: targets.proteinG - day.p, f: targets.fatG - day.f, c: targets.carbsG - day.c, fib: 0 }
  const usedSlots = MEALS.filter((m) => entries.some((e) => e.meal === m.id))
  const lastUsed = MEALS.findIndex((m) => m.id === usedSlots[usedSlots.length - 1]?.id)
  const nextMeal = MEALS[Math.min(MEALS.length - 1, lastUsed + 1)].id
  const startLog = () => {
    setPanel({ meal: nextMeal, step: 'search' })
    setTimeout(() => document.getElementById(`meal-${nextMeal}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  if (builder) {
    return (
      <RecipeBuilder
        key={builder.initial?.id ?? builder.kind}
        initial={builder.initial}
        kind={builder.kind}
        profile={profile}
        foodDb={foodDb}
        foods={allFoods}
        frequent={frequent}
        byKey={byKey}
        hands={hands}
        onDone={() => setBuilder(undefined)}
      />
    )
  }

  return (
    <div className="stack">
      <div className="spread">
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <button type="button" className="btn small" aria-label="Día anterior" onClick={() => setDate(addDays(date, -1))}>
            ‹
          </button>
          <strong
            style={{
              minWidth: 120,
              textAlign: 'center',
              textTransform: 'capitalize',
            }}
          >
            {dateLabel(date)}
          </strong>
          <button
            type="button"
            className="btn small"
            aria-label="Día siguiente"
            disabled={date >= todayISO()}
            onClick={() => setDate(addDays(date, 1))}
          >
            ›
          </button>
        </div>
        <div className="chips" role="group" aria-label="Modo de registro">
          <button
            type="button"
            className={`chip${!hands ? ' on' : ''}`}
            onClick={() =>
              db.profiles.update(profile.id, {
                foodMode: 'precise',
                updatedAt: new Date().toISOString(),
              })
            }
          >
            Con báscula
          </button>
          <button
            type="button"
            className={`chip${hands ? ' on' : ''}`}
            onClick={() =>
              db.profiles.update(profile.id, {
                foodMode: 'hands',
                updatedAt: new Date().toISOString(),
              })
            }
          >
            Sin báscula
          </button>
          <Info title="Cómo registrar">
            <p>
              <strong>Con báscula:</strong> pesa en crudo siempre que puedas. Es lo más preciso, porque el peso cocido cambia según el agua que
              gane o pierda.
            </p>
            <p>
              <strong>Sin báscula:</strong> usa tu mano como medida (palma, puño, pulgar). Es menos exacto, pero suficiente para orientarte.
            </p>
          </Info>
        </div>
      </div>

      <div className="card stack-sm">
        <MacroRings eaten={day} targets={targets} />
        <span className="muted" style={{ fontSize: '0.8rem' }}>
          Proteína por comida: ~{r0(targets.proteinG / meals)} g · Fibra: {r0(day.fib)} g
          <Info title="Proteína y fibra">
            <p>
              La proteína es la prioridad: repartirla en tus {meals} comidas (~{r0(targets.proteinG / meals)} g cada una) ayuda a ganar o
              conservar músculo.
            </p>
            <p>Fibra: meta orientativa de 25–35 g al día.</p>
          </Info>
        </span>
      </div>

      {hands && (
        <p className="muted" style={{ fontSize: '0.85rem', margin: 0 }}>
          Cada comida: {fmtNum(palmsPerMeal)} palma{palmsPerMeal === 1 ? '' : 's'} · {fmtNum(fistsPerMeal)} puño
          {fistsPerMeal === 1 ? '' : 's'} de carbohidrato · 1–2 de verduras · {fmtNum(thumbsPerMeal)} pulgar
          {thumbsPerMeal === 1 ? '' : 'es'} de grasa
          <Info title="Tu plato sin báscula">
            <p>
              En cada una de tus {meals} comidas: {fmtNum(palmsPerMeal)} palma{palmsPerMeal === 1 ? '' : 's'} de proteína (carne, pollo,
              pescado, huevos), {fmtNum(fistsPerMeal)} puño{fistsPerMeal === 1 ? '' : 's'} de arroz, papa, plátano o granos, 1–2 puños de
              verduras y {fmtNum(thumbsPerMeal)} pulgar{thumbsPerMeal === 1 ? '' : 'es'} de grasa (aceite, aguacate, queso).
            </p>
            <p>Ajusta según cómo cambie tu peso.</p>
          </Info>
        </p>
      )}

      {feedback.some((f) => f.tone !== 'ok') && (
        <div className="stack-sm">
          {feedback.filter((f) => f.tone !== 'ok').map((f) => (
            <div key={f.text} className={`alert ${f.tone === 'ok' ? 'info' : f.tone === 'warn' ? 'warn' : 'info'}`}>
              {f.tone === 'ok' ? '✓ ' : ''}
              {f.text}
            </div>
          ))}
        </div>
      )}

      {isToday && remaining.kcal > 150 && (
        <Suggestions
          remaining={remaining}
          left={mealsLeft(meals, usedSlots.length)}
          candidates={candidates}
          familiar={familiar}
          preferredUnit={preferredUnit}
          nextMeal={nextMeal}
          onPick={(meal, i) => {
            setPanel({ meal, step: 'edit', draft: { food: i.food, preset: { state: i.state, grams: i.grams, measure: i.measure } } })
            setTimeout(() => document.getElementById(`meal-${meal}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
          }}
        />
      )}

      {MEALS.map((m) => {
        const items = entries.filter((e) => e.meal === m.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        const mt = totals(items)
        const open = panel?.meal === m.id
        return (
          <div key={m.id} id={`meal-${m.id}`} className="card stack-sm">
            <div className="spread">
              <h2 style={{ margin: 0 }}>{m.label}</h2>
              <span className="muted" style={{ fontSize: '0.85rem' }}>
                {items.length > 0 ? `${r0(mt.kcal)} kcal · P ${r0(mt.p)} g` : ''}
              </span>
            </div>
            {items.map((e) => {
              const em = entryMacros(e)
              const editing = panel?.step === 'edit' && panel.draft.entry?.id === e.id
              if (editing) return null
              return (
                <div key={e.id} className="food-entry">
                  <button
                    type="button"
                    className="food-entry-main"
                    onClick={() =>
                      setPanel({
                        meal: m.id,
                        step: 'edit',
                        draft: {
                          food: byKey.get(e.foodKey) ?? foodFromEntry(e),
                          entry: e,
                        },
                      })
                    }
                  >
                    <span>
                      {e.name}
                      <span className="muted" style={{ fontSize: '0.8rem' }}>
                        {' '}
                        ·{' '}
                        {amountText(e, byKey.get(e.foodKey))}
                        {e.addedFat ? ` + ${e.addedFat.name.split(' (')[0].toLowerCase()}: ${e.addedFat.note}` : ''}
                      </span>
                    </span>
                    <span style={{ whiteSpace: 'nowrap' }}>
                      {r0(em.kcal)} kcal <MacroLine m={em} />
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn small danger"
                    aria-label={`Eliminar ${e.name}`}
                    onClick={() => db.foodLogs.delete(e.id)}
                  >
                    ✕
                  </button>
                </div>
              )
            })}
            {open && panel.step === 'search' && (
              <FoodPicker
                foods={allFoods}
                frequent={frequent}
                recipes={recipeFoods}
                savedMeals={savedMeals}
                onPickMeal={(r) => void addSavedMeal(m.id, r)}
                onPick={(food) => setPanel({ meal: m.id, step: 'edit', draft: { food } })}
                onCreate={(name) => setPanel({ meal: m.id, step: 'product', initial: { name } })}
                onScan={() => setPanel({ meal: m.id, step: 'scan' })}
                onCancel={() => setPanel(undefined)}
              />
            )}
            {open && panel.step === 'scan' && (
              <div className="card food-editor">
                <BarcodeScanner onCode={(code) => void handleCode(m.id, code)} onCancel={() => setPanel({ meal: m.id, step: 'search' })} />
              </div>
            )}
            {open && panel.step === 'lookup' && <div className="card food-editor muted">Buscando el código {panel.code}…</div>}
            {open && panel.step === 'product' && (
              <ProductForm
                profile={profile}
                initial={panel.initial}
                origin={panel.origin}
                note={panel.note}
                editing={panel.editing}
                onSaved={(food) => setPanel({ meal: m.id, step: 'edit', draft: { food, entry: panel.back?.entry } })}
                onCancel={() => setPanel(panel.back ? { meal: m.id, step: 'edit', draft: panel.back } : { meal: m.id, step: 'search' })}
              />
            )}
            {open && panel.step === 'edit' && (
              <EntryEditor
                key={panel.draft.entry?.id ?? panel.draft.food.key}
                draft={panel.draft}
                db={foodDb}
                last={sortedHistory.find((e) => e.foodKey === panel.draft.food.key)}
                meal={m.id}
                hands={hands}
                profile={profile}
                onSave={(data) => saveEntry(data, panel.draft.entry)}
                onCancel={() => setPanel(undefined)}
                product={(() => {
                  const [kind, id] = panel.draft.food.key.split(':')
                  const editing: ProductTarget | undefined =
                    kind === 'shared' && sharedById.get(id)
                      ? { kind: 'shared', item: sharedById.get(id)! }
                      : kind === 'custom' && customs?.find((c) => c.id === id)
                        ? { kind: 'custom', item: customs.find((c) => c.id === id)! }
                        : undefined
                  if (!editing) return undefined
                  return {
                    target: editing,
                    edit: () => setPanel({ meal: m.id, step: 'product', editing, back: panel.draft }),
                  }
                })()}
              />
            )}
            {!open && (
              <div className="row">
                <button type="button" className="btn small" onClick={() => setPanel({ meal: m.id, step: 'search' })}>
                  + Agregar
                </button>
                {items.length >= 2 && (
                  <button type="button" className="btn small" onClick={() => void saveMealAs(items, m.label)}>
                    Guardar esta comida
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}

      {!panel && (
        <button type="button" className="btn primary fab" onClick={startLog}>
          + Registrar comida
        </button>
      )}

      <div className="row">
        <button type="button" className="btn small" onClick={copyPreviousDay}>
          Copiar lo del día anterior
        </button>
      </div>

      <div className="card stack-sm">
        <h2 style={{ margin: 0 }}>
          Mis recetas y comidas
          <Info title="Recetas y comidas guardadas">
            <p>Lo que comes seguido, listo para registrarlo con un toque desde «+ Agregar». Se sincroniza con tu cuenta.</p>
          </Info>
        </h2>
        {[...ownRecipes, ...savedMeals].map((r) => {
          const per = r.kind === 'recipe' ? recipePortion(r) : totals(r.items)
          return (
            <button key={r.id} type="button" className="food-result" onClick={() => setBuilder({ kind: r.kind, initial: r })}>
              <span>
                {r.name}
                <span className="muted" style={{ fontSize: '0.75rem' }}>
                  {' '}
                  · {r.kind === 'recipe' ? `receta, ${r.portions ?? 1} porciones` : `comida, ${r.items.length} alimentos`}
                </span>
              </span>
              <span className="muted" style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                {r0(per.kcal)} kcal · P {r0(per.p)} g{r.kind === 'recipe' ? ' /porción' : ''}
              </span>
            </button>
          )
        })}
        <div className="row">
          <button type="button" className="btn small" onClick={() => setBuilder({ kind: 'recipe' })}>
            + Nueva receta
          </button>
          <button type="button" className="btn small" onClick={() => setBuilder({ kind: 'meal' })}>
            + Nueva comida guardada
          </button>
        </div>
      </div>
      <Info label="Fuente de los datos" title="Fuente de los datos">
        <p>
          Valores de USDA FoodData Central (dominio público) con nombres y cortes colombianos; las preparaciones y algunas frutas son
          estimaciones.
        </p>
        <p>Los registros guardan los valores del momento, así que no cambian si la base se actualiza.</p>
      </Info>
    </div>
  )
}
