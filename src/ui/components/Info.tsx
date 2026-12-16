import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Botón «i» discreto: la explicación no ocupa la pantalla y aparece en una hoja inferior solo
 * cuando se pide. Se cierra al tocar fuera, con «Entendido» o con Escape.
 */
export function Info({ title, children, label }: { title?: string; children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <>
      <button
        type="button"
        className={label ? 'info-link' : 'info-btn'}
        aria-label={label ? undefined : `Más información${title ? `: ${title}` : ''}`}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
      >
        {label ?? 'i'}
      </button>
      {open &&
        createPortal(
          <div className="info-backdrop" onClick={() => setOpen(false)}>
            <div className="info-sheet" role="dialog" aria-modal="true" aria-label={title ?? 'Información'} onClick={(e) => e.stopPropagation()}>
              {title && <h3 style={{ margin: 0 }}>{title}</h3>}
              <div className="info-body">{children}</div>
              <button type="button" className="btn small" style={{ alignSelf: 'flex-end' }} onClick={() => setOpen(false)}>
                Entendido
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
