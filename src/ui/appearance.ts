export interface FontOption {
  id: string
  label: string
  description: string
  family: string
}

/** Tipografías sin remates, de trazo redondeado; se cargan en index.html. */
export const FONT_OPTIONS: FontOption[] = [
  { id: 'outfit', label: 'Outfit', description: 'Geométrica y limpia', family: "'Outfit', 'Segoe UI', system-ui, sans-serif" },
  { id: 'sora', label: 'Sora', description: 'Moderna, un poco más ancha', family: "'Sora', 'Segoe UI', system-ui, sans-serif" },
  { id: 'lexend', label: 'Lexend', description: 'Muy legible, pensada para leer con facilidad', family: "'Lexend', 'Segoe UI', system-ui, sans-serif" },
  { id: 'nunito', label: 'Nunito', description: 'Terminaciones redondeadas, más suave', family: "'Nunito', 'Segoe UI', system-ui, sans-serif" },
]

const KEY = 'app.font'

export function storedFont(): string {
  try {
    return localStorage.getItem(KEY) ?? FONT_OPTIONS[0].id
  } catch {
    return FONT_OPTIONS[0].id
  }
}

export function applyFont(id: string) {
  const font = FONT_OPTIONS.find((f) => f.id === id) ?? FONT_OPTIONS[0]
  document.documentElement.style.setProperty('--font-display', font.family)
  document.documentElement.style.setProperty('--font-body', font.family)
  try {
    localStorage.setItem(KEY, font.id)
  } catch {
    // Sin almacenamiento: la elección dura solo esta sesión.
  }
}

// --- Tema ---------------------------------------------------------------------------------------------

export type Theme = 'system' | 'dark' | 'light'
export const THEME_OPTIONS: { id: Theme; label: string }[] = [
  { id: 'system', label: 'Como el celular' },
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Oscuro' },
]

const THEME_KEY = 'app.theme'
const media = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : undefined

export function storedTheme(): Theme {
  try {
    const t = localStorage.getItem(THEME_KEY)
    return t === 'dark' || t === 'light' ? t : 'system'
  } catch {
    return 'system'
  }
}

function resolve(theme: Theme): 'dark' | 'light' {
  return theme === 'system' ? (media?.matches ? 'light' : 'dark') : theme
}

function paint(theme: Theme) {
  const t = resolve(theme)
  document.documentElement.dataset.theme = t
  // Color de la barra del navegador y del sistema.
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'light' ? '#f6f4ef' : '#0b0b0c')
}

export function applyTheme(theme: Theme) {
  paint(theme)
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // Sin almacenamiento: la elección dura solo esta sesión.
  }
}

/** Aplica el tema guardado y sigue los cambios del sistema cuando se eligió «Como el celular». */
export function initTheme() {
  paint(storedTheme())
  media?.addEventListener('change', () => storedTheme() === 'system' && paint('system'))
}
