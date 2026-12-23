import { useEffect, useState } from 'react'
import type { Band, ExerciseAnimation as Anim, FrontPose, Joint, Limb, Point, Prop, SidePose, TopPose } from '../../domain/exerciseAnimations'

const FLOOR = 92
const TORSO = 28
const NECK = 8.5
const HEAD_R = 5.5
const ARM: [number, number] = [14, 13]
const LEG: [number, number] = [21, 20]
const FOOT = 6
/** Duración de una repetición: subir, sostener un instante y bajar más despacio. */
const CYCLE_MS = 3400

const rad = (d: number) => (d * Math.PI) / 180
const dir = (deg: number): Point => [Math.sin(rad(deg)), Math.cos(rad(deg))]
const add = (p: Point, v: Point, k = 1): Point => [p[0] + v[0] * k, p[1] + v[1] * k]

/** Dos segmentos que llegan a un punto (codo o rodilla) con el pliegue hacia el lado indicado. */
function ik(start: Point, target: Point, [l1, l2]: [number, number], bend: number): [Point, Point] {
  const dx = target[0] - start[0]
  const dy = target[1] - start[1]
  const dist = Math.hypot(dx, dy) || 0.001
  const d = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, dist))
  const ux = dx / dist
  const uy = dy / dist
  const alpha = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * bend
  const mid: Point = [start[0] + l1 * (ux * Math.cos(alpha) - uy * Math.sin(alpha)), start[1] + l1 * (ux * Math.sin(alpha) + uy * Math.cos(alpha))]
  const end: Point = [start[0] + ux * d, start[1] + uy * d]
  return [mid, end]
}

function limb(start: Point, l: Limb, lengths: [number, number]): Point[] {
  const [mid, end] = 'to' in l ? ik(start, l.to, lengths, l.bend) : [add(start, dir(l.a), lengths[0]), add(add(start, dir(l.a), lengths[0]), dir(l.f), lengths[1])]
  return l.foot === undefined ? [start, mid, end] : [start, mid, end, add(end, dir(l.foot), FOOT)]
}

/** Interpolación de dos posiciones con la misma forma (números, puntos y objetos anidados). */
function lerp<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * t) as T
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => lerp(x, b[i], t)) as T
  if (a && b && typeof a === 'object') {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(a)) out[k] = k === 'bend' ? (a as Record<string, unknown>)[k] : lerp((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], t)
    return out as T
  }
  return a
}

interface Figure {
  /** Trazos del lado lejano (más tenues) y del cercano. */
  far: Point[][]
  near: Point[][]
  head: Point
  joints: Partial<Record<Joint, Point>>
  /** Partes del cuerpo, para dibujar el personaje con volumen. */
  body: Body
}

interface Body {
  view: Anim['view']
  /** Cadera y base del cuello. */
  torso: [Point, Point]
  /** Hacia dónde apunta la coronilla (grados, como el resto). */
  headDir: number
  arms: { pts: Point[]; far: boolean }[]
  legs: { pts: Point[]; far: boolean }[]
}

function sideFigure(p: SidePose): Figure {
  const shoulder = add(p.hip, dir(p.torso), TORSO)
  const head = add(shoulder, dir(p.head ?? p.torso), NECK)
  const arm = limb(shoulder, p.arm, ARM)
  const arm2 = limb(shoulder, p.arm2 ?? p.arm, ARM)
  const leg = limb(p.hip, p.leg, LEG)
  const leg2 = limb(p.hip, p.leg2 ?? p.leg, LEG)
  return {
    far: [arm2, leg2],
    near: [[p.hip, shoulder], leg, arm],
    head,
    joints: { hand: arm[2], hand2: arm2[2], knee: leg[1], ankle: leg[2], toe: leg[3] ?? leg[2], hip: p.hip },
    body: {
      view: 'side',
      torso: [p.hip, shoulder],
      headDir: p.head ?? p.torso,
      arms: [
        { pts: arm2, far: true },
        { pts: arm, far: false },
      ],
      legs: [
        { pts: leg2, far: true },
        { pts: leg, far: false },
      ],
    },
  }
}

function frontFigure(p: FrontPose): Figure {
  const neck: Point = [p.hip[0], p.hip[1] - TORSO]
  const head: Point = [neck[0], neck[1] - NECK]
  const joints: Figure['joints'] = { hip: p.hip }
  const near: Point[][] = [[p.hip, neck]]
  const body: Body = { view: 'front', torso: [p.hip, neck], headDir: 180, arms: [], legs: [] }
  for (const s of [-1, 1] as const) {
    const m = (v: Point): Point => [v[0] * s, v[1]]
    const shoulder: Point = [neck[0] + 9 * s, neck[1]]
    const elbow = add(shoulder, m(dir(p.arm.a)), ARM[0])
    const hand = add(elbow, m(dir(p.arm.f)), ARM[1])
    const hip: Point = [p.hip[0] + 5 * s, p.hip[1]]
    let knee: Point
    let ankle: Point
    if ('knee' in p.leg) {
      knee = [p.hip[0] + p.leg.knee[0] * s, p.hip[1] + p.leg.knee[1]]
      ankle = [p.hip[0] + p.leg.ankle[0] * s, p.hip[1] + p.leg.ankle[1]]
    } else {
      knee = add(hip, m(dir(p.leg.a)), LEG[0])
      ankle = add(knee, m(dir(p.leg.f)), LEG[1])
    }
    const toe: Point = [ankle[0] + 3.5 * s, ankle[1]]
    near.push([shoulder, elbow, hand], [hip, knee, ankle, toe])
    body.arms.push({ pts: [shoulder, elbow, hand], far: false })
    body.legs.push({ pts: [hip, knee, ankle, toe], far: false })
    const side = s < 0 ? 'L' : 'R'
    joints[`hand${side}`] = hand
    joints[`knee${side}`] = knee
    joints[`ankle${side}`] = ankle
  }
  near.push([[p.hip[0] - 9, neck[1]], [p.hip[0] + 9, neck[1]]], [[p.hip[0] - 5, p.hip[1]], [p.hip[0] + 5, p.hip[1]]])
  return { far: [], near, head, joints, body }
}

const TOP_CENTER: Point = [60, 60]

function topFigure(p: TopPose): Figure {
  const near: Point[][] = [[[TOP_CENTER[0] - 11, TOP_CENTER[1]], [TOP_CENTER[0] + 11, TOP_CENTER[1]]]]
  const joints: Figure['joints'] = {}
  const body: Body = { view: 'top', torso: [TOP_CENTER, TOP_CENTER], headDir: 180, arms: [], legs: [] }
  for (const s of [-1, 1] as const) {
    const shoulder: Point = [TOP_CENTER[0] + 11 * s, TOP_CENTER[1]]
    const target: Point = [TOP_CENTER[0] + p.hand[0] * s, TOP_CENTER[1] + p.hand[1]]
    const [elbow, hand] = ik(shoulder, target, ARM, s)
    near.push([shoulder, elbow, hand])
    body.arms.push({ pts: [shoulder, elbow, hand], far: false })
    joints[s < 0 ? 'handL' : 'handR'] = hand
  }
  return { far: [], near, head: TOP_CENTER, joints, body }
}

function figure(anim: Anim, t: number): Figure {
  if (anim.view === 'side') return sideFigure(lerp(anim.a, anim.b, t))
  if (anim.view === 'front') return frontFigure(lerp(anim.a, anim.b, t))
  return topFigure(lerp(anim.a, anim.b, t))
}

const path = (pts: Point[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')

function PropShape({ prop, fig }: { prop: Prop; fig: Figure }) {
  switch (prop.kind) {
    case 'chair': {
      const { x, y, w } = prop
      const back = prop.back === 'left' ? `M${x} ${y} L${x} ${y - 26}` : ''
      return <path className="anim-prop" d={`M${x} ${y} L${x + w} ${y} M${x + 2} ${y} L${x + 2} ${FLOOR} M${x + w - 2} ${y} L${x + w - 2} ${FLOOR} ${back}`} />
    }
    case 'door':
      return <path className="anim-prop dashed" d={`M${prop.x} 4 L${prop.x} ${FLOOR}`} />
    case 'pad':
      return <rect className="anim-prop" x={prop.at[0] - 4} y={prop.at[1] - 2} width={8} height={4} rx={1.5} />
    case 'loop': {
      const j = fig.joints[prop.joint]
      return j ? <ellipse className="anim-band" cx={j[0]} cy={j[1]} rx={3} ry={4.5} /> : null
    }
  }
}

function bandEnd(e: Band['from'], fig: Figure): Point | undefined {
  return Array.isArray(e) ? e : fig.joints[e]
}

/** Repetición en bucle: pausa abajo, fase de esfuerzo, pausa arriba y regreso más lento. */
function phase(ms: number): number {
  const x = (ms % CYCLE_MS) / CYCLE_MS
  const ease = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * u)
  if (x < 0.12) return 0
  if (x < 0.42) return ease((x - 0.12) / 0.3)
  if (x < 0.55) return 1
  return 1 - ease((x - 0.55) / 0.45)
}

// --- Personaje con volumen -----------------------------------------------------------------------------

const OUTLINE = 1.6
const mix = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const onCircle = (c: Point, r: number, deg: number): Point => add(c, dir(deg), r)

function Seg({ a, b, w, cls }: { a: Point; b: Point; w: number; cls: string }) {
  return <line className={cls} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeWidth={w} />
}

/** Contorno primero y relleno después, para que las piezas de una extremidad no muestren costuras. */
function CharArm({ pts, far }: { pts: Point[]; far: boolean }) {
  const [s, e, h] = pts
  return (
    <g className={far ? 'char-far' : undefined}>
      <path className="char-line" d={path(pts)} strokeWidth={5.6 + OUTLINE} />
      <circle className="char-line-fill" cx={h[0]} cy={h[1]} r={2.7 + OUTLINE / 2} />
      <Seg a={s} b={e} w={5.6} cls="char-skin" />
      <Seg a={e} b={h} w={5} cls="char-skin" />
      <Seg a={s} b={mix(s, e, 0.5)} w={6.8} cls="char-shirt" />
      <circle className="char-skin-fill" cx={h[0]} cy={h[1]} r={2.7} />
    </g>
  )
}

function CharLeg({ pts, far }: { pts: Point[]; far: boolean }) {
  const [hip, knee, ankle, toe] = pts
  return (
    <g className={far ? 'char-far' : undefined}>
      <path className="char-line" d={path([hip, knee, ankle])} strokeWidth={7 + OUTLINE} />
      {toe && <Seg a={ankle} b={toe} w={4.6 + OUTLINE} cls="char-line" />}
      <Seg a={hip} b={knee} w={7} cls="char-skin" />
      <Seg a={knee} b={ankle} w={6} cls="char-skin" />
      <Seg a={hip} b={mix(hip, knee, 0.55)} w={8.4} cls="char-shorts" />
      {toe && <Seg a={ankle} b={toe} w={4.6} cls="char-shoe" />}
    </g>
  )
}

function CharHead({ c, up, view }: { c: Point; up: number; view: Anim['view'] }) {
  const r = 6.3
  if (view === 'top') {
    return <circle className="char-hair-fill char-outlined" cx={c[0]} cy={c[1]} r={r + 0.4} />
  }
  // Pelo: casquete desde la frente hasta la nuca (de lado) o sobre la coronilla (de frente).
  const [from, to] = view === 'side' ? [up - 35, up + 110] : [up - 70, up + 70]
  const p1 = onCircle(c, r, from)
  const p2 = onCircle(c, r, to)
  const face = up - 90
  return (
    <g>
      <circle className="char-skin-fill char-outlined" cx={c[0]} cy={c[1]} r={r} />
      <path className="char-hair-fill" d={`M${p1[0]} ${p1[1]} A${r} ${r} 0 0 0 ${p2[0]} ${p2[1]} Z`} />
      {view === 'side' ? (
        <circle className="char-eye" cx={add(add(c, dir(face), 2.8), dir(up), 0.8)[0]} cy={add(add(c, dir(face), 2.8), dir(up), 0.8)[1]} r={0.9} />
      ) : (
        <>
          <circle className="char-eye" cx={c[0] - 2.1} cy={c[1] + 0.6} r={0.85} />
          <circle className="char-eye" cx={c[0] + 2.1} cy={c[1] + 0.6} r={0.85} />
        </>
      )}
    </g>
  )
}

function CharTorso({ body }: { body: Body }) {
  const [hip, neck] = body.torso
  if (body.view === 'top') {
    return <ellipse className="char-shirt-fill char-outlined" cx={hip[0]} cy={hip[1]} rx={13.5} ry={6.5} />
  }
  const w = body.view === 'side' ? 12 : 17
  // De frente, la camiseta empieza sobre la pantaloneta para que no asome por debajo.
  const base: Point = body.view === 'side' ? hip : [hip[0], hip[1] - 4]
  const neckTop = add(neck, dir(body.headDir), 4)
  return (
    <g>
      <Seg a={neck} b={neckTop} w={4.6 + OUTLINE} cls="char-line" />
      <Seg a={neck} b={neckTop} w={4.6} cls="char-skin" />
      <Seg a={base} b={neck} w={w + OUTLINE} cls="char-line" />
      <Seg a={base} b={neck} w={w} cls="char-shirt" />
      {body.view === 'side' ? (
        <Seg a={hip} b={mix(hip, neck, 0.16)} w={w + 0.6} cls="char-shorts" />
      ) : (
        <rect className="char-shorts-fill char-outlined" x={hip[0] - 10} y={hip[1] - 5} width={20} height={10} rx={3} />
      )}
    </g>
  )
}

function Character({ fig }: { fig: Figure }) {
  const b = fig.body
  const farLegs = b.legs.filter((l) => l.far)
  const farArms = b.arms.filter((a) => a.far)
  const legs = b.legs.filter((l) => !l.far)
  const arms = b.arms.filter((a) => !a.far)
  return (
    <g>
      {farLegs.map((l, i) => <CharLeg key={`fl${i}`} {...l} />)}
      {farArms.map((a, i) => <CharArm key={`fa${i}`} {...a} />)}
      {b.view === 'front' && legs.map((l, i) => <CharLeg key={`l${i}`} {...l} />)}
      <CharTorso body={b} />
      {b.view === 'side' && legs.map((l, i) => <CharLeg key={`l${i}`} {...l} />)}
      {b.view === 'top' && <CharHead c={fig.head} up={b.headDir} view={b.view} />}
      {arms.map((a, i) => <CharArm key={`a${i}`} {...a} />)}
      {b.view !== 'top' && <CharHead c={fig.head} up={b.headDir} view={b.view} />}
    </g>
  )
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export type FigureStyle = 'stick' | 'character'

export function Stickman({ anim, t, label, style = 'stick' }: { anim: Anim; t: number; label: string; style?: FigureStyle }) {
  const fig = figure(anim, t)
  return (
    <svg className="anim" viewBox="0 0 120 100" role="img" aria-label={label}>
      {anim.view !== 'top' ? (
        <path className="anim-floor" d={`M2 ${FLOOR + 1.5} L118 ${FLOOR + 1.5}`} />
      ) : (
        <text className="anim-note" x={60} y={96} textAnchor="middle">
          Vista desde arriba
        </text>
      )}
      {anim.props?.filter((p) => p.kind !== 'loop').map((p, i) => <PropShape key={i} prop={p} fig={fig} />)}
      {anim.bands?.map((b, i) => {
        const from = bandEnd(b.from, fig)
        const to = fig.joints[b.to]
        return from && to ? <path key={i} className="anim-band" d={path([from, to])} /> : null
      })}
      {anim.bands?.filter((b) => Array.isArray(b.from)).map((b, i) => <circle key={`a${i}`} className="anim-anchor" cx={(b.from as Point)[0]} cy={(b.from as Point)[1]} r={1.8} />)}
      {style === 'character' ? (
        <Character fig={fig} />
      ) : (
        <>
          {fig.far.map((pts, i) => <path key={`f${i}`} className="anim-body far" d={path(pts)} />)}
          {fig.near.map((pts, i) => <path key={`n${i}`} className="anim-body" d={path(pts)} />)}
          <circle className="anim-head" cx={fig.head[0]} cy={fig.head[1]} r={anim.view === 'top' ? 6.5 : HEAD_R} />
        </>
      )}
      {anim.dumbbell &&
        (['hand', 'hand2'] as const).map((j) => {
          const h = fig.joints[j]
          return h ? <path key={j} className={style === 'character' ? 'char-weight' : 'anim-weight'} d={`M${h[0] - 3.5} ${h[1] + 1} L${h[0] + 3.5} ${h[1] + 1}`} /> : null
        })}
      {anim.props?.filter((p) => p.kind === 'loop').map((p, i) => <PropShape key={`l${i}`} prop={p} fig={fig} />)}
    </svg>
  )
}

/** Muñequito que repite el movimiento. Con «reducir movimiento» del sistema muestra inicio y final. */
export function ExerciseAnimation({ anim, name, style = 'character' }: { anim: Anim; name: string; style?: FigureStyle }) {
  const [t, setT] = useState(0)
  const reduced = prefersReducedMotion()
  useEffect(() => {
    if (reduced) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      setT(phase(now - start))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduced])

  if (reduced) {
    return (
      <div className="illustration-frames">
        <div>
          <Stickman anim={anim} t={0} style={style} label={`${name}: inicio`} />
          <span>Inicio</span>
        </div>
        <span className="illustration-arrow" aria-hidden="true">
          ⇄
        </span>
        <div>
          <Stickman anim={anim} t={1} style={style} label={`${name}: final`} />
          <span>Final</span>
        </div>
      </div>
    )
  }
  return <Stickman anim={anim} t={t} style={style} label={`${name}: animación del movimiento`} />
}
