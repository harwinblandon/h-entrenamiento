/**
 * Texto de un campo decimal tal como se escribe. En iPhone y Android con región Colombia el teclado
 * solo trae coma: se acepta y se cambia por punto, y se descarta cualquier otro carácter.
 */
export function normalizeDecimal(text: string): string {
  const s = text.replace(/,/g, '.').replace(/[^\d.]/g, '')
  const dot = s.indexOf('.')
  return dot < 0 ? s : s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, '')
}

/** Valor numérico del texto, o undefined si está vacío o incompleto (p. ej. solo «.»). */
export function parseDecimal(text: string): number | undefined {
  const s = normalizeDecimal(text)
  if (s === '' || s === '.') return undefined
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
}
