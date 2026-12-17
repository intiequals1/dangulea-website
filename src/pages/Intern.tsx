import { useCallback, useEffect, useMemo, useState } from 'react'
import './Intern.css'
import type { Auth } from 'firebase/auth'
import {
  OAUTH_SCOPE, batchGetUrl, daysUntil, rowsToObjects, safeUrl, sheetUrl,
  toFristen, toMeldungen, toNachfrage, toQuellen, toSkills, trends, upcoming,
  type Frist, type Meldung, type Quelle, type Skill, type Trend,
} from '../utils/skillRadar'
import {
  rechtsBatchGetUrl, toAusgaben, toBetroffenheit, toRechtsFristen, toThemen, type RechtsData,
} from '../utils/rechtsUpdate'
import InternRechtsUpdate from '../components/InternRechtsUpdate'
import { opBatchGetUrl, toOpData, type OpData } from '../utils/opListe'
import InternOpListe from '../components/InternOpListe'

// Öffentliche Kennungen, keine Geheimnisse: Die Firebase-Webkonfiguration und die Sheet-ID stehen ohnehin
// im ausgelieferten JavaScript. Der Zugriff auf die Daten hängt allein an der Freigabe des Sheets und am
// Testnutzer-Eintrag im OAuth-Zustimmungsbildschirm. Repository-Variablen (VITE_*) können die Werte ersetzen.
const env = import.meta.env
const value = (fromEnv: unknown, fallback: string) => (typeof fromEnv === 'string' && fromEnv !== '' ? fromEnv : fallback)
const FIREBASE_CONFIG = {
  apiKey: value(env.VITE_FIREBASE_API_KEY, 'AIzaSyAfarrsJJ4-47-Og3cdrmV36uV8cpFABQs'), // gitleaks:allow (öffentlicher Firebase-Webschlüssel)
  authDomain: value(env.VITE_FIREBASE_AUTH_DOMAIN, 'dangulea-intern.firebaseapp.com'),
  projectId: value(env.VITE_FIREBASE_PROJECT_ID, 'dangulea-intern'),
  appId: value(env.VITE_FIREBASE_APP_ID, '1:919496332144:web:279332e2588cdaa4e0f5b5'),
}
const SHEET_ID = value(env.VITE_SKILL_SHEET_ID, '1jij3FFjdUiPuB6g3--m1PxzCQ9cWlRbYrg90QQLFkuw')
// Privates Sheet „Rechts-Update Register“ für den zweiten Reiter. Ohne Leserecht bleibt der Reiter leer.
const RECHTS_SHEET_ID = value(env.VITE_RECHTS_SHEET_ID, '1XvLZBRHXk9txwKyoh5GsGqyM1TKKADtLDc6NUJ05L70')
// Privates Sheet „OP-Liste Konzeptskizze 0.2 – intern“ für den dritten Reiter. Ohne Leserecht bleibt der Reiter leer.
const OP_SHEET_ID = value(env.VITE_OP_SHEET_ID, '1ifOY45UpdpOh7JFVeJ94koC9Z4ddCJ8vtMmnKdQLVFo')

const KEY_TOKEN = 'skillradar.token'
const KEY_EXPIRES = 'skillradar.expires'
const KEY_ACCOUNT = 'skillradar.account'
// Google-Zugriffstokens gelten eine Stunde; Firebase liefert die Ablaufzeit nicht mit.
const TOKEN_LIFETIME_MS = 55 * 60 * 1000

type FirebaseAuth = { auth: Auth; m: typeof import('firebase/auth') }
let firebasePromise: Promise<FirebaseAuth> | null = null

// Erst nach dem Klick auf Anmelden initialisieren; kein Google-Iframe beim Seitenaufruf.
function firebase(): Promise<FirebaseAuth> {
  firebasePromise ??= Promise.all([import('firebase/app'), import('firebase/auth')]).then(async ([app, m]) => {
    const instance = app.getApps()[0] ?? app.initializeApp(FIREBASE_CONFIG)
    const auth = m.initializeAuth(instance, { persistence: m.browserSessionPersistence })
    return { auth, m }
  })
  return firebasePromise
}

const AUTH_ERRORS: Record<string, string> = {
  'auth/popup-closed-by-user': 'Die Anmeldung wurde abgebrochen.',
  'auth/cancelled-popup-request': 'Die Anmeldung wurde abgebrochen.',
  'auth/popup-blocked': 'Der Browser hat das Anmeldefenster blockiert. Bitte Pop-ups für diese Seite erlauben.',
  'auth/unauthorized-domain': 'Die Anmeldung ist für diese Adresse nicht freigegeben.',
}

type Data = { skills: Skill[]; meldungen: Meldung[]; fristen: Frist[]; quellen: Quelle[]; trends: Trend[] }
type Phase = 'init' | 'signedOut' | 'loading' | 'ready' | 'error' | 'framed'
type Tab = 'skill' | 'recht' | 'op'
const initialTab = (): Tab => {
  const hash = typeof window !== 'undefined' ? window.location.hash : ''
  return hash === '#rechts-update' ? 'recht' : hash === '#op-liste' ? 'op' : 'skill'
}

const EINORDNUNGEN = ['erneuern', 'veraltet', 'entwertet', 'Chance']
const ENTSCHEIDUNGEN = ['offen', 'übernehmen', 'beobachten', 'verwerfen']
const fmt = new Intl.DateTimeFormat('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
const formatDate = (d: Date | null) => (d ? fmt.format(d) : '–')
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')

function store(): Storage | null {
  try { return window.sessionStorage } catch { return null }
}

function readToken(): string | null {
  const s = store()
  const token = s?.getItem(KEY_TOKEN)
  const expires = Number(s?.getItem(KEY_EXPIRES) ?? 0)
  if (token && expires > Date.now() + 30_000) return token
  clearToken()
  return null
}

function clearToken() {
  const s = store()
  s?.removeItem(KEY_TOKEN)
  s?.removeItem(KEY_EXPIRES)
  s?.removeItem(KEY_ACCOUNT)
}

export default function Intern() {
  const [phase, setPhase] = useState<Phase>('init')
  const [error, setError] = useState('')
  const [data, setData] = useState<Data | null>(null)
  const [rechts, setRechts] = useState<RechtsData | null>(null)
  const [rechtsError, setRechtsError] = useState('')
  const [op, setOp] = useState<OpData | null>(null)
  const [opError, setOpError] = useState('')
  const [tab, setTab] = useState<Tab>(initialTab)
  const [einordnung, setEinordnung] = useState('alle')
  const [entscheidung, setEntscheidung] = useState('alle')
  const [skillFilter, setSkillFilter] = useState('')
  const [account, setAccount] = useState('')
  const configured = Object.values(FIREBASE_CONFIG).every(v => v !== '') && SHEET_ID !== ''

  const load = useCallback(async (token: string) => {
    setPhase('loading')
    setError('')
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const [res, rechtsRes, opRes] = await Promise.all([
        fetch(batchGetUrl(SHEET_ID), { headers }),
        RECHTS_SHEET_ID ? fetch(rechtsBatchGetUrl(RECHTS_SHEET_ID), { headers }).catch(() => null) : Promise.resolve(null),
        OP_SHEET_ID ? fetch(opBatchGetUrl(OP_SHEET_ID), { headers }).catch(() => null) : Promise.resolve(null),
      ])
      if (res.status === 401) {
        clearToken()
        setPhase('signedOut')
        setError('Die Anmeldung ist abgelaufen. Bitte erneut anmelden.')
        return
      }
      if (res.status === 403 || res.status === 404) {
        setPhase('error')
        setError('Dieses Konto hat keinen Zugriff auf diesen Bereich.')
        return
      }
      if (!res.ok) throw new Error(`Sheets-API: HTTP ${res.status}`)
      const json = await res.json() as { valueRanges?: { values?: unknown[][] }[] }
      const [reg, mel, fri, que, nach] = (json.valueRanges ?? []).map(v => rowsToObjects(v.values))
      setData({
        skills: toSkills(reg ?? []),
        meldungen: toMeldungen(mel ?? []),
        fristen: toFristen(fri ?? []),
        quellen: toQuellen(que ?? []),
        trends: trends(toNachfrage(nach ?? [])),
      })
      // Das Rechts-Update ist unabhängig: Ein Fehler dort sperrt den Skill-Radar nicht.
      setRechts(null)
      setRechtsError('')
      if (!rechtsRes) {
        setRechtsError('Das Rechts-Update konnte nicht geladen werden.')
      } else if (rechtsRes.status === 403 || rechtsRes.status === 404) {
        setRechtsError('Dieses Konto hat keinen Zugriff auf das Rechts-Update.')
      } else if (!rechtsRes.ok) {
        setRechtsError(`Rechts-Update: HTTP ${rechtsRes.status}`)
      } else {
        const rj = await rechtsRes.json() as { valueRanges?: { values?: unknown[][] }[] }
        const [aus, the, fri2, bet] = (rj.valueRanges ?? []).map(v => rowsToObjects(v.values))
        setRechts({
          ausgaben: toAusgaben(aus ?? []),
          themen: toThemen(the ?? []),
          fristen: toRechtsFristen(fri2 ?? []),
          betroffenheit: toBetroffenheit(bet ?? []),
        })
      }
      // Ebenso unabhängig: die interne Fassung der OP-Liste.
      setOp(null)
      setOpError('')
      if (!opRes) {
        setOpError('Die OP-Liste konnte nicht geladen werden.')
      } else if (opRes.status === 403 || opRes.status === 404) {
        setOpError('Dieses Konto hat keinen Zugriff auf die OP-Liste.')
      } else if (!opRes.ok) {
        setOpError(`OP-Liste: HTTP ${opRes.status}`)
      } else {
        const oj = await opRes.json() as { valueRanges?: { values?: unknown[][] }[] }
        setOp(toOpData((oj.valueRanges ?? []).map(v => rowsToObjects(v.values))))
      }
      setPhase('ready')
    } catch (e) {
      setPhase('error')
      setError(e instanceof Error ? e.message : 'Unbekannter Fehler beim Laden.')
    }
  }, [])

  useEffect(() => {
    if (!configured) return
    // Schutz gegen Clickjacking: frame-ancestors lässt sich auf GitHub Pages nicht als Header setzen.
    const framed = window.top !== window.self
    let active = true
    void Promise.resolve().then(() => {
      if (!active) return
      if (framed) {
        setPhase('framed')
        return
      }
      const token = readToken()
      setAccount(store()?.getItem(KEY_ACCOUNT) ?? '')
      if (token) void load(token)
      else setPhase('signedOut')
    })
    return () => { active = false }
  }, [configured, load])

  const signIn = async () => {
    setError('')
    try {
      const { auth, m } = await firebase()
      const provider = new m.GoogleAuthProvider()
      provider.addScope(OAUTH_SCOPE)
      provider.setCustomParameters({ prompt: 'select_account' })
      const result = await m.signInWithPopup(auth, provider, m.browserPopupRedirectResolver)
      const token = m.GoogleAuthProvider.credentialFromResult(result)?.accessToken
      if (!token) throw new Error('Der Lesezugriff wurde nicht erteilt.')
      const s = store()
      s?.setItem(KEY_TOKEN, token)
      s?.setItem(KEY_EXPIRES, String(Date.now() + TOKEN_LIFETIME_MS))
      s?.setItem(KEY_ACCOUNT, result.user.email ?? '')
      setAccount(result.user.email ?? '')
      await load(token)
    } catch (e) {
      const code = (e as { code?: string }).code ?? ''
      setPhase('signedOut')
      setError(AUTH_ERRORS[code] ?? (e instanceof Error ? e.message : 'Anmeldung fehlgeschlagen.'))
    }
  }

  const signOut = async () => {
    const token = readToken()
    clearToken()
    setData(null)
    setRechts(null)
    setRechtsError('')
    setAccount('')
    setPhase('signedOut')
    setError('')
    if (token) {
      void fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `token=${encodeURIComponent(token)}`,
      }).catch(() => undefined)
    }
    try {
      const { auth, m } = await firebase()
      await m.signOut(auth)
    } catch { /* bereits abgemeldet */ }
  }

  return (
    <div className="intern">
      <header className="intern-header">
        <div className="container">
          <p className="section-label">Privater Bereich</p>
          <h1 className="intern-header__title">Skill-Radar und Rechts-Update</h1>
          <p className="intern-private" role="note">
            Privater Bereich. Die Informationen auf dieser Seite dienen ausschließlich Claudiu Dangulea und sind nicht für andere
            Personen bestimmt.
          </p>
          <p className="intern-header__lead">
            Skills, ihre Abhängigkeiten und die wöchentlichen Meldungen dazu, außerdem das monatliche Rechts-Update für mein
            Studium und meine Weiterbildung sowie die interne Fassung der Konzeptskizze zur OP-Liste. Die Daten werden erst nach der Anmeldung geladen. Ohne Berechtigung bleibt die
            Seite leer.
          </p>
          {phase === 'signedOut' && (
            <p className="intern-note">
              Erst mit „Mit Google anmelden“ wird eine Verbindung zu Google/Firebase für die Anmeldung hergestellt.
              Dabei gelten auch Googles Datenschutz- und Cookie-Einstellungen. Der Zugriff auf die privaten Google Sheets
              erfordert deine Freigabe. Die Anmeldung wird nur für diese Browsersitzung gespeichert.{' '}
              <a href="/impressum#interner-login">Datenschutz zum internen Login</a>
            </p>
          )}
          <div className="intern-actions">
            {phase === 'ready' || phase === 'loading' ? (
              <>
                <button type="button" className="intern-btn" onClick={() => { const t = readToken(); if (t) void load(t); else setPhase('signedOut') }}>Neu laden</button>
                <a className="intern-btn" href={sheetUrl(tab === 'recht' && RECHTS_SHEET_ID ? RECHTS_SHEET_ID : tab === 'op' && OP_SHEET_ID ? OP_SHEET_ID : SHEET_ID)} target="_blank" rel="noopener noreferrer">Im Sheet bearbeiten</a>
                <button type="button" className="intern-btn intern-btn--ghost" onClick={() => void signOut()}>Abmelden</button>
                {account && <span className="intern-account">Angemeldet als {account}</span>}
              </>
            ) : configured && phase !== 'init' && phase !== 'framed' ? (
              <button type="button" className="intern-btn intern-btn--primary" onClick={() => void signIn()}>Mit Google anmelden</button>
            ) : null}
          </div>
        </div>
      </header>

      <div className="container intern-body">
        {!configured && (
          <p className="intern-note">Der Bereich ist noch nicht eingerichtet.</p>
        )}
        {phase === 'framed' && (
          <p className="intern-note intern-note--error" role="alert">Dieser Bereich lässt sich nur direkt unter dangulea.at/intern öffnen.</p>
        )}
        {error && <p className="intern-note intern-note--error" role="alert">{error}</p>}
        {phase === 'loading' && <p className="intern-note" aria-live="polite">Lade Daten …</p>}
        {phase === 'ready' && data && (
          <>
            <div className="intern-tabs" role="tablist" aria-label="Bereiche">
              <button type="button" role="tab" id="tab-skill" aria-controls="panel-skill" aria-selected={tab === 'skill'} className="intern-tab" onClick={() => setTab('skill')}>Skill-Radar</button>
              <button type="button" role="tab" id="tab-recht" aria-controls="panel-recht" aria-selected={tab === 'recht'} className="intern-tab" onClick={() => setTab('recht')}>Rechts-Update</button>
              <button type="button" role="tab" id="tab-op" aria-controls="panel-op" aria-selected={tab === 'op'} className="intern-tab" onClick={() => setTab('op')}>OP-Liste 0.2</button>
            </div>
            <div role="tabpanel" id="panel-skill" aria-labelledby="tab-skill" hidden={tab !== 'skill'}>
              <Dashboard
                data={data}
                einordnung={einordnung} setEinordnung={setEinordnung}
                entscheidung={entscheidung} setEntscheidung={setEntscheidung}
                skillFilter={skillFilter} setSkillFilter={setSkillFilter}
              />
            </div>
            <div role="tabpanel" id="panel-recht" aria-labelledby="tab-recht" hidden={tab !== 'recht'}>
              {rechtsError && <p className="intern-note intern-note--error" role="alert">{rechtsError}</p>}
              {rechts && <InternRechtsUpdate data={rechts} />}
            </div>
            <div role="tabpanel" id="panel-op" aria-labelledby="tab-op" hidden={tab !== 'op'}>
              {opError && <p className="intern-note intern-note--error" role="alert">{opError}</p>}
              {op && <InternOpListe data={op} />}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

type DashboardProps = {
  data: Data
  einordnung: string; setEinordnung: (v: string) => void
  entscheidung: string; setEntscheidung: (v: string) => void
  skillFilter: string; setSkillFilter: (v: string) => void
}

function Dashboard({ data, einordnung, setEinordnung, entscheidung, setEntscheidung, skillFilter, setSkillFilter }: DashboardProps) {
  const today = useMemo(() => new Date(), [])
  const skillById = useMemo(() => new Map(data.skills.map(s => [s.id, s])), [data.skills])
  const quelleById = useMemo(() => new Map(data.quellen.map(q => [q.id, q])), [data.quellen])
  const naechste = useMemo(() => upcoming(data.fristen, today), [data.fristen, today])
  const spaeter = useMemo(() => data.fristen.filter(f => f.datum && daysUntil(f.datum, today) > 84 && !/^(erledigt|entfällt)$/i.test(f.status)), [data.fristen, today])
  const offen = data.meldungen.filter(m => m.entscheidung.toLowerCase() === 'offen')
  const aktiv = data.skills.filter(s => s.status !== 'ruht')
  const letzte = data.meldungen[0]?.datum ?? null

  const meldungen = data.meldungen.filter(m =>
    (einordnung === 'alle' || m.einordnung.toLowerCase() === einordnung.toLowerCase()) &&
    (entscheidung === 'alle' || m.entscheidung.toLowerCase() === entscheidung.toLowerCase()) &&
    (!skillFilter || m.skills.includes(skillFilter)))

  const bereiche = useMemo(() => {
    const map = new Map<string, Skill[]>()
    for (const s of data.skills) map.set(s.bereich || 'Ohne Bereich', [...(map.get(s.bereich || 'Ohne Bereich') ?? []), s])
    return [...map.entries()]
  }, [data.skills])

  const showSkill = (id: string) => {
    setSkillFilter(id)
    setEinordnung('alle')
    setEntscheidung('alle')
    document.getElementById('meldungen')?.scrollIntoView({ behavior: 'smooth' })
  }

  const SkillChips = ({ ids }: { ids: string[] }) => (
    <span className="intern-chips">
      {ids.map(id => (
        <button key={id} type="button" className="intern-chip" title={skillById.get(id)?.skill ?? id} onClick={() => showSkill(id)}>{id}</button>
      ))}
    </span>
  )

  return (
    <>
      <dl className="intern-stats">
        <div><dt>Aktive Skills</dt><dd>{aktiv.length}</dd></div>
        <div><dt>Offene Meldungen</dt><dd>{offen.length}</dd></div>
        <div><dt>Fristen in 12 Wochen</dt><dd>{naechste.length}</dd></div>
        <div><dt>Letzte Meldung</dt><dd className="intern-stats__date">{formatDate(letzte)}</dd></div>
      </dl>

      <section className="intern-section" aria-labelledby="fristen">
        <h2 id="fristen">Fristen</h2>
        {naechste.length === 0 && <p className="intern-muted">Keine offenen Fristen in den nächsten 12 Wochen.</p>}
        <ol className="intern-deadlines">
          {[...naechste, ...spaeter].map((f, i) => {
            const d = f.datum ? daysUntil(f.datum, today) : null
            const url = safeUrl(f.quelle)
            return (
              <li key={`${f.ereignis}-${i}`} className={d !== null && d <= 84 ? 'is-soon' : ''}>
                <span className="intern-deadlines__date">{formatDate(f.datum)}<small>{d !== null ? (d === 0 ? 'heute' : `in ${d} Tagen`) : ''}</small></span>
                <span className="intern-deadlines__text">
                  {url ? <a href={url} target="_blank" rel="noopener noreferrer">{f.ereignis}</a> : f.ereignis}
                  {f.notiz && <small>{f.notiz}</small>}
                </span>
                <span className={`intern-badge intern-badge--${slug(f.einordnung)}`}>{f.einordnung}</span>
                <SkillChips ids={f.skills} />
              </li>
            )
          })}
        </ol>
      </section>

      <section className="intern-section" aria-labelledby="meldungen">
        <h2 id="meldungen">Meldungen</h2>
        <div className="intern-filters" role="group" aria-label="Meldungen filtern">
          <label>Einordnung
            <select value={einordnung} onChange={e => setEinordnung(e.target.value)}>
              <option value="alle">alle</option>
              {EINORDNUNGEN.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
          <label>Entscheidung
            <select value={entscheidung} onChange={e => setEntscheidung(e.target.value)}>
              <option value="alle">alle</option>
              {ENTSCHEIDUNGEN.map(v => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
          {skillFilter && (
            <button type="button" className="intern-chip intern-chip--active" onClick={() => setSkillFilter('')}>
              {skillFilter} · {skillById.get(skillFilter)?.skill.split('(')[0].trim()} ✕
            </button>
          )}
          <span className="intern-muted">{meldungen.length} von {data.meldungen.length}</span>
        </div>
        <div className="intern-cards">
          {meldungen.map(m => {
            const url = safeUrl(m.quelle)
            return (
              <article key={m.id} className="intern-card">
                <header className="intern-card__head">
                  <span className={`intern-badge intern-badge--${slug(m.einordnung)}`}>{m.einordnung || '–'}</span>
                  <span className="intern-card__meta">{m.id} · {formatDate(m.datum)}{m.frist && m.frist !== '–' ? ` · Frist ${m.frist}` : ''}</span>
                  <span className={`intern-decision intern-decision--${slug(m.entscheidung)}`}>{m.entscheidung}</span>
                </header>
                <p className="intern-card__text">{m.meldung}</p>
                {m.einschaetzung && <p className="intern-card__assessment"><strong>Einschätzung:</strong> {m.einschaetzung}</p>}
                {m.vorschlag && <p className="intern-card__proposal"><strong>Vorschlag:</strong> {m.vorschlag}</p>}
                {m.massnahme && <p className="intern-card__proposal"><strong>Maßnahme:</strong> {m.massnahme}</p>}
                <footer className="intern-card__foot">
                  <SkillChips ids={m.skills} />
                  {url ? <a href={url} target="_blank" rel="noopener noreferrer">Quelle</a> : <span className="intern-muted">{m.quelle}</span>}
                </footer>
              </article>
            )
          })}
          {meldungen.length === 0 && <p className="intern-muted">Keine Meldungen für diese Auswahl.</p>}
        </div>
      </section>

      <section className="intern-section" aria-labelledby="skills">
        <h2 id="skills">Skills und Wissen</h2>
        {bereiche.map(([bereich, skills]) => (
          <div key={bereich} className="intern-area">
            <h3>{bereich}</h3>
            <div className="intern-skills">
              {skills.map(s => {
                const eigene = data.meldungen.filter(m => m.skills.includes(s.id))
                const offeneEigene = eigene.filter(m => m.entscheidung.toLowerCase() === 'offen').length
                return (
                  <details key={s.id} className={`intern-skill intern-skill--${slug(s.status)}`}>
                    <summary>
                      <span className="intern-skill__id">{s.id}</span>
                      <span className="intern-skill__name">{s.skill}</span>
                      <span className={`intern-status intern-status--${slug(s.status)}`}>{s.status}</span>
                      {eigene.length > 0 && <span className="intern-skill__count">{eigene.length} Meldung{eigene.length === 1 ? '' : 'en'}{offeneEigene ? `, ${offeneEigene} offen` : ''}</span>}
                    </summary>
                    <dl className="intern-skill__facts">
                      <dt>Einsatz</dt><dd>{s.einsatz || '–'}</dd>
                      <dt>Hängt ab von</dt><dd>{s.abhaengigkeiten || '–'}</dd>
                      <dt>Anzeichen für Wertverlust</dt><dd>{s.anzeichen || '–'}</dd>
                      <dt>Eigenregie / KI-Ersatz</dt><dd>{s.eigenregie || '–'}</dd>
                      <dt>Beleg</dt><dd>{s.beleg || '–'}</dd>
                      <dt>Quellen</dt>
                      <dd>
                        {s.quellen.length === 0 ? '–' : s.quellen.map((id, i) => {
                          const q = quelleById.get(id)
                          const url = q ? safeUrl(q.url) : null
                          return <span key={id}>{i > 0 && ', '}{url ? <a href={url} target="_blank" rel="noopener noreferrer">{q?.name ?? id}</a> : (q?.name ?? id)}</span>
                        })}
                      </dd>
                      {s.notiz && <><dt>Notiz</dt><dd>{s.notiz}</dd></>}
                      <dt>Zuletzt geprüft</dt><dd>{s.geprueft || '–'}</dd>
                    </dl>
                    {eigene.length > 0 && <button type="button" className="intern-btn intern-btn--small" onClick={() => showSkill(s.id)}>Meldungen zu {s.id} anzeigen</button>}
                  </details>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      <section className="intern-section" aria-labelledby="nachfrage">
        <h2 id="nachfrage">Nachfrage</h2>
        {data.trends.length === 0 ? (
          <p className="intern-muted">Noch keine Zählungen. Die geplante Aufgabe erfasst Stellenanzeigen am ersten Montag jedes Monats.</p>
        ) : (
          <table className="intern-table">
            <thead><tr><th>Suchbegriff</th><th>Skill</th><th>Treffer</th><th>Veränderung</th><th>Verlauf</th></tr></thead>
            <tbody>
              {data.trends.map(t => (
                <tr key={t.suchbegriff}>
                  <td>{t.suchbegriff}</td>
                  <td>{t.skill}</td>
                  <td>{t.letzter ?? 'nicht ermittelbar'}</td>
                  <td className={t.veraenderung === null ? '' : t.veraenderung < 0 ? 'is-down' : 'is-up'}>{t.veraenderung === null ? '–' : `${t.veraenderung > 0 ? '+' : ''}${t.veraenderung} %`}</td>
                  <td><Sparkline values={t.werte} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="intern-section intern-section--last" aria-labelledby="quellen">
        <h2 id="quellen">Quellen</h2>
        <ul className="intern-sources">
          {data.quellen.map(q => {
            const url = safeUrl(q.url)
            return (
              <li key={q.id}>
                <span className="intern-skill__id">{q.id}</span>
                <span>{url ? <a href={url} target="_blank" rel="noopener noreferrer">{q.name}</a> : q.name}<small>{q.art}{q.hinweis ? ` · ${q.hinweis}` : ''}</small></span>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="intern-muted">–</span>
  const w = 96
  const h = 24
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / span) * (h - 4) - 2}`).join(' ')
  return (
    <svg className="intern-spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Verlauf: ${values.join(', ')}`}>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}
