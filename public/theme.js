/* Darstellung Hell/Dunkel – nur im Browser gespeichert, keine Übermittlung.
   Läuft blockierend im <head>, damit beim ersten Zeichnen schon die richtige Farbe gilt. */
(() => {
  const key = 'dangulea.theme'
  const root = document.documentElement
  const valid = value => value === 'light' || value === 'dark'
  let preference = null
  let media = null
  try { const saved = localStorage.getItem(key); if (valid(saved)) preference = saved } catch { /* Speicher gesperrt */ }
  try { media = window.matchMedia('(prefers-color-scheme: dark)') } catch { /* nicht verfügbar */ }

  function apply() {
    const theme = preference ?? (media ? (media.matches ? 'dark' : 'light') : 'dark')
    root.dataset.theme = theme
    window.dispatchEvent(new CustomEvent('dangulea-theme-change', { detail: theme }))
  }

  window.dangulea = Object.assign(window.dangulea || {}, {
    setTheme(value) {
      if (!valid(value)) return
      preference = value
      try { localStorage.setItem(key, value) } catch { /* Speicher gesperrt */ }
      apply()
    },
  })

  apply()
  media?.addEventListener('change', () => { if (!preference) apply() })
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      preference = valid(event.newValue) ? event.newValue : null
      apply()
    }
  })
})()
