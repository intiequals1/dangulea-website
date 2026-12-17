import type { OpData } from '../utils/opListe'

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')

// Reiter „OP-Liste 0.2“: interne Fassung der Konzeptskizze aus dem privaten Sheet, nur für Claudiu Dangulea.
// Öffentlich ist nur die Fassung unter /ressourcen; KPIs, ROI, die Pflichten im Detail und das Prompt-Protokoll bleiben hier.
export default function InternOpListe({ data }: { data: OpData }) {
  const offen = data.offen.filter(o => !/^(erledigt|entfällt)$/i.test(o.status))
  const ungeprueft = data.pflichten.filter(p => !/^ja$/i.test(p.geprueft))

  return (
    <>
      <dl className="intern-stats">
        <div><dt>KPIs</dt><dd>{data.kpis.length}</dd></div>
        <div><dt>ROI-Positionen</dt><dd>{data.roi.length}</dd></div>
        <div><dt>Pflichten ungeprüft</dt><dd>{ungeprueft.length}</dd></div>
        <div><dt>Offene Punkte</dt><dd>{offen.length}</dd></div>
      </dl>

      <section className="intern-section" aria-labelledby="op-fassung">
        <h2 id="op-fassung">Fassung</h2>
        <dl className="intern-skill__facts">
          {data.info.map(i => (
            <div key={i.feld} style={{ display: 'contents' }}>
              <dt>{i.feld}</dt>
              <dd>{i.url ? <a href={i.url} target="_blank" rel="noopener noreferrer">{i.wert}</a> : i.wert}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="intern-section" aria-labelledby="op-kpis">
        <h2 id="op-kpis">KPIs mit Priorisierung</h2>
        {data.kpis.length === 0 ? (
          <p className="intern-muted">Noch keine KPIs. Eigene Ausarbeitung im Tab „KPIs“ des Sheets; erst nach der Prüfung veröffentlichen.</p>
        ) : (
          <div className="intern-ru-table-wrap">
            <table className="intern-table">
              <thead><tr><th scope="col">Nr</th><th scope="col">KPI</th><th scope="col">Definition</th><th scope="col">Messung</th><th scope="col">Zielwert</th><th scope="col">Priorität</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {data.kpis.map(k => (
                  <tr key={`${k.nr}-${k.kpi}`}><td>{k.nr}</td><td>{k.kpi}</td><td>{k.definition}</td><td>{k.messung}</td><td>{k.zielwert}</td><td>{k.prioritaet}</td><td>{k.status}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="intern-section" aria-labelledby="op-roi">
        <h2 id="op-roi">ROI und GuV-Wirkung</h2>
        {data.roi.length === 0 ? (
          <p className="intern-muted">Noch keine Positionen. Eigene Ausarbeitung im Tab „ROI“ des Sheets; erst nach der Prüfung veröffentlichen.</p>
        ) : (
          <div className="intern-ru-table-wrap">
            <table className="intern-table">
              <thead><tr><th scope="col">Position</th><th scope="col">GuV-Posten</th><th scope="col">Wirkung</th><th scope="col">Betrag pro Jahr</th><th scope="col">Annahme</th><th scope="col">Quelle</th></tr></thead>
              <tbody>
                {data.roi.map(r => (
                  <tr key={`${r.position}-${r.posten}`}><td>{r.position}</td><td>{r.posten}</td><td>{r.wirkung}</td><td>{r.betrag}</td><td>{r.annahme}</td><td>{r.quelle}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="intern-section" aria-labelledby="op-pflichten">
        <h2 id="op-pflichten">Ermittelte Pflichten im Detail</h2>
        <p className="intern-muted">KI-gestützt recherchiert, keine Rechtsberatung. Erst nach eigener Prüfung als „ja“ markieren.</p>
        <div className="intern-skills">
          {data.pflichten.map(p => (
            <details key={`${p.nr}-${p.grundlage}`} className="intern-skill">
              <summary>
                <span className="intern-skill__id">{p.nr || '–'}</span>
                <span className="intern-skill__name">{p.grundlage}</span>
                <span className={`intern-status intern-ru-status--${slug(p.geprueft)}`}>{/^ja$/i.test(p.geprueft) ? 'geprüft' : 'ungeprüft'}</span>
              </summary>
              <dl className="intern-skill__facts">
                <dt>Pflicht</dt><dd>{p.pflicht}</dd>
                <dt>Wo im Konzept</dt><dd>{p.wo}</dd>
                {p.quellen.length > 0 && (
                  <>
                    <dt>Quellen</dt>
                    <dd>{p.quellen.map((q, i) => (
                      <span key={`${q.titel}-${i}`}>{i > 0 && ' · '}{q.url ? <a href={q.url} target="_blank" rel="noopener noreferrer">{q.titel}</a> : q.titel}</span>
                    ))}</dd>
                  </>
                )}
              </dl>
            </details>
          ))}
        </div>
      </section>

      <section className="intern-section" aria-labelledby="op-offen">
        <h2 id="op-offen">Offene Punkte</h2>
        <div className="intern-ru-table-wrap">
          <table className="intern-table">
            <thead><tr><th scope="col">Nr</th><th scope="col">Punkt</th><th scope="col">Bezug</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {data.offen.map(o => (
                <tr key={`${o.nr}-${o.punkt}`}><td>{o.nr}</td><td>{o.punkt}</td><td>{o.bezug}</td><td>{o.status}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="intern-section intern-section--last" aria-labelledby="op-prompts">
        <h2 id="op-prompts">Prompt-Protokoll</h2>
        <p className="intern-muted">Wortlaut der Prompts, die die Konzeptskizze geformt haben; Beleg für die Angaben zur KI-Nutzung.</p>
        <div className="intern-skills">
          {data.prompts.map((p, i) => (
            <details key={`${p.datum}-${i}`} className="intern-skill">
              <summary>
                <span className="intern-skill__id">{p.datum}</span>
                <span className="intern-skill__name">{p.ergebnis}</span>
                <span className="intern-skill__count">{p.teil}</span>
              </summary>
              <dl className="intern-skill__facts">
                <dt>Prompt</dt><dd>{p.prompt}</dd>
              </dl>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
