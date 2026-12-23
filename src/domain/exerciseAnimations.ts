// Muñequitos animados propios para los ejercicios sin ilustración (sobre todo bandas y casa).
// Cada animación son dos posiciones (inicio y final del movimiento); la app las interpola.
// Coordenadas en un lienzo de 120 × 100 con el piso en y = 92. Los ángulos van en grados:
// 0 apunta hacia abajo, 90 hacia adelante (derecha), 180 hacia arriba y −90 hacia atrás.

export type Point = [number, number]

/** Brazo o pierna: por ángulos de cada segmento o con la mano/el pie fijo en un punto. */
export type Limb = { a: number; f: number; foot?: number } | { to: Point; bend: 1 | -1; foot?: number }

/** Vista de lado: la persona mira a la derecha. Las extremidades «2» son las del lado lejano. */
export interface SidePose {
  hip: Point
  torso: number
  head?: number
  arm: Limb
  arm2?: Limb
  leg: Limb
  leg2?: Limb
}

/** Vista de frente, simétrica: los ángulos son del lado derecho y se reflejan en el izquierdo. */
export interface FrontPose {
  hip: Point
  arm: { a: number; f: number }
  /** Por ángulos (de pie) o por puntos relativos a la cadera (sentado, muslos hacia quien mira). */
  leg: { a: number; f: number } | { knee: Point; ankle: Point }
}

/** Vista desde arriba: mano derecha relativa al centro de los hombros (y negativa = adelante). */
export interface TopPose {
  hand: Point
}

export type Joint =
  | 'hand' | 'hand2' | 'toe' | 'ankle' | 'knee' | 'hip'
  | 'handL' | 'handR' | 'ankleL' | 'ankleR' | 'kneeL' | 'kneeR'

export type Prop =
  | { kind: 'chair'; x: number; y: number; w: number; back?: 'left' }
  | { kind: 'door'; x: number }
  | { kind: 'pad'; at: Point }
  | { kind: 'loop'; joint: Joint }

/** Banda elástica: de un anclaje fijo o de una articulación a otra. */
export interface Band {
  from: Point | Joint
  to: Joint
}

interface Common {
  props?: Prop[]
  bands?: Band[]
  dumbbell?: boolean
}

export type ExerciseAnimation =
  | (Common & { view: 'side'; a: SidePose; b: SidePose })
  | (Common & { view: 'front'; a: FrontPose; b: FrontPose })
  | (Common & { view: 'top'; a: TopPose; b: TopPose })

const hang = { a: 0, f: 0 }

export const EXERCISE_ANIMATIONS: Record<string, ExerciseAnimation> = {
  single_leg_rdl: {
    view: 'side',
    dumbbell: true,
    a: { hip: [48, 51.2], torso: 180, arm: hang, leg: { to: [48, 92], bend: -1, foot: 90 }, leg2: { a: 5, f: -35, foot: 60 } },
    b: { hip: [44, 53], torso: 92, arm: hang, leg: { to: [48, 92], bend: -1, foot: 90 }, leg2: { a: -82, f: -85, foot: 0 } },
  },
  nordic_curl: {
    view: 'side',
    props: [{ kind: 'pad', at: [30, 85] }],
    a: { hip: [52, 69], torso: 180, arm: { a: 40, f: 170 }, leg: { a: 0, f: -90, foot: -100 } },
    b: { hip: [68.1, 76.5], torso: 130, arm: { a: 60, f: 50 }, leg: { a: -50, f: -90, foot: -100 } },
  },
  pike_push_up: {
    view: 'side',
    a: { hip: [38, 54], torso: 60, arm: { to: [64, 92], bend: 1 }, leg: { to: [24, 92], bend: -1, foot: 80 } },
    b: { hip: [46, 58], torso: 42, arm: { to: [64, 92], bend: 1 }, leg: { to: [24, 92], bend: -1, foot: 80 } },
  },
  prone_y_raise: {
    view: 'side',
    a: { hip: [46, 88], torso: 90, head: 90, arm: { a: 92, f: 92 }, leg: { a: -90, f: -90, foot: -20 } },
    b: { hip: [46, 88], torso: 92, head: 104, arm: { a: 125, f: 125 }, leg: { a: -90, f: -90, foot: -20 } },
  },
  band_row: {
    view: 'side',
    bands: [{ from: 'toe', to: 'hand' }],
    a: { hip: [40, 86], torso: 150, arm: { to: [76, 77], bend: 1 }, leg: { a: 90, f: 90, foot: 180 } },
    b: { hip: [40, 86], torso: 185, arm: { to: [48, 70], bend: 1 }, leg: { a: 90, f: 90, foot: 180 } },
  },
  // De rodillas: con la banda en lo alto de la puerta es la forma habitual y cabe en el cuadro.
  band_pulldown: {
    view: 'front',
    bands: [
      { from: [60, 3], to: 'handL' },
      { from: [60, 3], to: 'handR' },
    ],
    a: { hip: [60, 71], arm: { a: 150, f: 160 }, leg: { knee: [6, 21], ankle: [6, 21.5] } },
    b: { hip: [60, 71], arm: { a: 40, f: 170 }, leg: { knee: [6, 21], ankle: [6, 21.5] } },
  },
  band_chest_press: {
    view: 'side',
    props: [{ kind: 'door', x: 16 }],
    bands: [{ from: [16, 28], to: 'hand' }],
    a: { hip: [48, 51], torso: 180, arm: { to: [58, 33], bend: 1 }, leg: { a: 14, f: -4, foot: 90 }, leg2: { a: -16, f: -16, foot: 90 } },
    b: { hip: [48, 51], torso: 180, arm: { to: [74, 25], bend: 1 }, leg: { a: 14, f: -4, foot: 90 }, leg2: { a: -16, f: -16, foot: 90 } },
  },
  band_shoulder_press: {
    view: 'front',
    props: [{ kind: 'chair', x: 44, y: 66, w: 32 }],
    bands: [
      { from: 'ankleL', to: 'handL' },
      { from: 'ankleR', to: 'handR' },
    ],
    a: { hip: [60, 64], arm: { a: 85, f: 178 }, leg: { knee: [7, 7], ankle: [8, 28] } },
    b: { hip: [60, 64], arm: { a: 160, f: 175 }, leg: { knee: [7, 7], ankle: [8, 28] } },
  },
  band_lateral_raise: {
    view: 'front',
    bands: [
      { from: 'ankleL', to: 'handL' },
      { from: 'ankleR', to: 'handR' },
    ],
    a: { hip: [60, 51], arm: { a: 10, f: 8 }, leg: { a: 4, f: 0 } },
    b: { hip: [60, 51], arm: { a: 86, f: 88 }, leg: { a: 4, f: 0 } },
  },
  band_pull_apart: {
    view: 'top',
    bands: [{ from: 'handL', to: 'handR' }],
    a: { hand: [3, -24] },
    b: { hand: [37, -3] },
  },
  band_pallof: {
    view: 'top',
    props: [{ kind: 'door', x: 6 }],
    bands: [{ from: [6, 46], to: 'handR' }],
    a: { hand: [1, -9] },
    b: { hand: [1, -26] },
  },
  band_curl: {
    view: 'side',
    bands: [{ from: [52, 91], to: 'hand' }],
    a: { hip: [50, 51], torso: 180, arm: { a: 2, f: 2 }, leg: { a: 0, f: 0, foot: 90 } },
    b: { hip: [50, 51], torso: 180, arm: { a: 8, f: 150 }, leg: { a: 0, f: 0, foot: 90 } },
  },
  band_triceps: {
    view: 'side',
    props: [{ kind: 'door', x: 92 }],
    bands: [{ from: [92, 10], to: 'hand' }],
    a: { hip: [50, 51], torso: 174, arm: { a: 5, f: 140 }, leg: { a: 0, f: 0, foot: 90 } },
    b: { hip: [50, 51], torso: 174, arm: { a: 5, f: 3 }, leg: { a: 0, f: 0, foot: 90 } },
  },
  band_leg_press: {
    view: 'side',
    bands: [{ from: 'hand', to: 'toe' }],
    a: { hip: [52, 88], torso: -90, head: -90, arm: { to: [40, 76], bend: 1 }, leg: { a: 200, f: 120, foot: 210 }, leg2: { to: [70, 90], bend: -1, foot: 90 } },
    b: { hip: [52, 88], torso: -90, head: -90, arm: { to: [40, 76], bend: 1 }, leg: { a: 128, f: 128, foot: 215 }, leg2: { to: [70, 90], bend: -1, foot: 90 } },
  },
  band_knee_extension: {
    view: 'side',
    props: [{ kind: 'chair', x: 28, y: 72, w: 28, back: 'left' }],
    bands: [{ from: [54, 89], to: 'ankle' }],
    a: { hip: [40, 70], torso: 172, arm: { to: [54, 68], bend: 1 }, leg: { a: 90, f: 2, foot: 90 }, leg2: { a: 90, f: 2, foot: 90 } },
    b: { hip: [40, 70], torso: 172, arm: { to: [54, 68], bend: 1 }, leg: { a: 90, f: 82, foot: 170 }, leg2: { a: 90, f: 2, foot: 90 } },
  },
  band_leg_curl: {
    view: 'side',
    props: [{ kind: 'door', x: 6 }],
    bands: [{ from: [6, 88], to: 'ankle' }],
    a: { hip: [60, 88], torso: 90, head: 95, arm: { to: [100, 90], bend: 1 }, leg: { a: -90, f: -90, foot: -30 }, leg2: { a: -90, f: -90, foot: -30 } },
    b: { hip: [60, 88], torso: 90, head: 95, arm: { to: [100, 90], bend: 1 }, leg: { a: -90, f: -182, foot: -120 }, leg2: { a: -90, f: -90, foot: -30 } },
  },
  band_hinge: {
    view: 'side',
    bands: [{ from: [52, 91], to: 'hand' }],
    a: { hip: [48, 51.2], torso: 180, arm: hang, leg: { to: [48, 92], bend: -1, foot: 90 } },
    b: { hip: [40, 55], torso: 100, arm: hang, leg: { to: [48, 92], bend: -1, foot: 90 } },
  },
  band_glute_bridge: {
    view: 'side',
    props: [{ kind: 'loop', joint: 'knee' }],
    a: { hip: [53, 88], torso: -90, head: -90, arm: { a: 90, f: 90 }, leg: { to: [72, 90], bend: -1, foot: 90 } },
    b: { hip: [48.5, 72], torso: -58, head: -95, arm: { a: 90, f: 90 }, leg: { to: [72, 90], bend: -1, foot: 90 } },
  },
  band_hip_abduction: {
    view: 'front',
    props: [{ kind: 'chair', x: 44, y: 66, w: 32 }],
    bands: [{ from: 'kneeL', to: 'kneeR' }],
    a: { hip: [60, 64], arm: { a: 20, f: 10 }, leg: { knee: [7, 7], ankle: [7, 28] } },
    b: { hip: [60, 64], arm: { a: 20, f: 10 }, leg: { knee: [16, 7], ankle: [11, 28] } },
  },
}
