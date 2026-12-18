import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

declare global {
  interface Window { dangulea?: { setTheme?: (value: Theme) => void } }
}

const current = (): Theme =>
  typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'

// Auswahl Hell/Dunkel. Gesetzt und gespeichert wird in public/theme.js; hier nur die Bedienung.
export default function ThemeSelect({ id }: { id: string }) {
  const [theme, setTheme] = useState<Theme>('dark')

  useEffect(() => {
    const sync = () => setTheme(current())
    sync()
    window.addEventListener('dangulea-theme-change', sync)
    return () => window.removeEventListener('dangulea-theme-change', sync)
  }, [])

  const change = (value: Theme) => {
    if (window.dangulea?.setTheme) window.dangulea.setTheme(value)
    else {
      document.documentElement.dataset.theme = value
      setTheme(value)
    }
  }

  return (
    <div className="theme-control">
      <label htmlFor={id}>Darstellung</label>
      <select id={id} value={theme} title="Darstellung: Hell oder Dunkel" onChange={e => change(e.target.value as Theme)}>
        <option value="light">Hell</option>
        <option value="dark">Dunkel</option>
      </select>
    </div>
  )
}
