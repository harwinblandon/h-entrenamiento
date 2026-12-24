import { describe, expect, it } from 'vitest'
import { normalizeDecimal, parseDecimal } from './decimal'

describe('decimales con coma o punto', () => {
  it('cambia la coma del teclado del iPhone por punto', () => {
    expect(normalizeDecimal('72,5')).toBe('72.5')
    expect(normalizeDecimal('72.5')).toBe('72.5')
    expect(normalizeDecimal('72,')).toBe('72.')
  })
  it('deja un solo separador y quita lo que no es número', () => {
    expect(normalizeDecimal('1,2,3')).toBe('1.23')
    expect(normalizeDecimal(' 80 kg')).toBe('80')
    expect(normalizeDecimal('-5')).toBe('5')
  })
  it('convierte a número', () => {
    expect(parseDecimal('72,5')).toBe(72.5)
    expect(parseDecimal('')).toBeUndefined()
    expect(parseDecimal(',')).toBeUndefined()
    expect(parseDecimal('0,5')).toBe(0.5)
  })
})
