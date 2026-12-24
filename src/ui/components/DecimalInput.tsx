import { useEffect, useState, type InputHTMLAttributes } from 'react'
import { normalizeDecimal, parseDecimal } from '../../domain/decimal'

type Base = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'inputMode'>

/**
 * Campo para números con decimales. Es de texto (no «number») porque en iPhone el campo numérico
 * rechaza la coma del teclado y queda vacío; aquí la coma se convierte en punto al escribirla.
 */
export function DecimalInput({ value, onChange, ...rest }: Base & { value: string; onChange: (text: string) => void }) {
  return <input {...rest} type="text" inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(normalizeDecimal(e.target.value))} />
}

/**
 * Igual, para un valor numérico: conserva lo que se va escribiendo («72.») mientras no esté completo
 * y, al salir del campo, lo lleva al rango permitido.
 */
export function DecimalNumberInput({
  value,
  onChange,
  min,
  max,
  ...rest
}: Omit<Base, 'min' | 'max'> & { value: number | undefined; onChange: (v: number | undefined) => void; min?: number; max?: number }) {
  const [text, setText] = useState(value === undefined ? '' : String(value))
  useEffect(() => {
    if (parseDecimal(text) !== value) setText(value === undefined ? '' : String(value))
    // Solo cuando el valor cambia desde fuera; el texto propio ya está al día.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <DecimalInput
      {...rest}
      value={text}
      onChange={(t) => {
        setText(t)
        onChange(parseDecimal(t))
      }}
      onBlur={() => {
        const n = parseDecimal(text)
        if (n === undefined) return
        const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n))
        if (clamped !== n) {
          setText(String(clamped))
          onChange(clamped)
        }
      }}
    />
  )
}
