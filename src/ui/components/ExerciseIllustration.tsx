import { useState } from 'react'
import { EXERCISE_ANIMATIONS } from '../../domain/exerciseAnimations'
import { EXERCISE_IMAGES } from '../../domain/exerciseImages'
import { ExerciseAnimation } from './ExerciseAnimation'

const src = (name: string, frame: 1 | 2) => `${import.meta.env.BASE_URL}exercises/${name}-${frame}.webp`

/**
 * Cómo se hace el ejercicio, en movimiento: las dos posiciones de la ilustración se alternan en bucle
 * o, si no hay ilustración, un muñequito animado propio. Oculto hasta que se pide, para no ocupar
 * espacio ni descargar imágenes que no se van a ver.
 */
export function ExerciseIllustration({
  exerciseId,
  exerciseName,
  compact = false,
}: {
  exerciseId: string
  exerciseName: string
  /** Enlace discreto en lugar de botón (p. ej. en las tablas del plan). */
  compact?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [steps, setSteps] = useState(false)
  const image = EXERCISE_IMAGES[exerciseId]
  const anim = EXERCISE_ANIMATIONS[exerciseId]
  if (!image && !anim) return null

  return (
    <div className="illustration">
      <button type="button" className={compact ? 'link-btn' : 'btn small'} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Ocultar' : 'Ver cómo se hace'}
      </button>
      {open && (
        <figure className="illustration-figure">
          {image && !steps && (
            <div className="illustration-loop" role="img" aria-label={`${exerciseName}: movimiento entre la posición estirada y la contraída`}>
              <img src={src(image.name, 1)} alt="" />
              <img src={src(image.name, 2)} alt="" />
            </div>
          )}
          {image && steps && (
            <div className="illustration-frames">
              <div>
                <img src={src(image.name, 1)} alt={`${exerciseName}: posición estirada`} loading="lazy" />
                <span>Estirado</span>
              </div>
              <span className="illustration-arrow" aria-hidden="true">
                ⇄
              </span>
              <div>
                <img src={src(image.name, 2)} alt={`${exerciseName}: posición contraída`} loading="lazy" />
                <span>Contraído</span>
              </div>
            </div>
          )}
          {!image && anim && <ExerciseAnimation anim={anim} name={exerciseName} />}
          <figcaption>
            {image && (
              <button type="button" className="link-btn" onClick={() => setSteps(!steps)}>
                {steps ? 'Ver en movimiento' : 'Ver por pasos'}
              </button>
            )}
            {image ? (
              <>
                {' · '}
                {image.approx && 'Patrón similar · '}
                Ilustración: Everkinetic, CC BY-SA 4.0
              </>
            ) : (
              'Muévete despacio y con control'
            )}
          </figcaption>
        </figure>
      )}
    </div>
  )
}
