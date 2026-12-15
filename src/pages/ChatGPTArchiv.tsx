import { Link } from 'react-router-dom'
import './Wissensinfrastruktur.css'
import './ChatGPTArchiv.css'

// Neue Gesprächsdokumentation: eigenständiges HTML unter public/ressourcen/ ablegen
// und genau einen Eintrag in dieser Liste ergänzen. Keine neue Route erforderlich.
const archives = [
  {
    title: 'Gesellschaftliche Beschleunigung, KI-Governance und Verantwortung',
    date: '2026-12-15',
    dateLabel: '15. Dezember 2026',
    file: 'gesellschaftliche-beschleunigung-ki-governance-2026-12-15.html',
    description: 'Gespräch über den Turiner KI-Fall, systemische Fehleranalyse, Context Engineering und infrastrukturelle Befähigung zur Verantwortung.',
    note: 'Wortgetreue Rekonstruktion der Antwort mit gekennzeichneter Namensauslassung, drei Tabellen und zwei nachgebildeten Diagrammen. Private Screenshots nicht enthalten. Quellenabruf dokumentiert; kein bitidentischer Export.',
  },
]

export default function ChatGPTArchiv() {
  return (
    <article className="research-report container chatgpt-archiv">
<Link to="/ressourcen" className="research-report__back">Zur Ressourcenübersicht</Link><header><p className="section-label">Praxisdemo · 15. Dezember 2026 · KI-unterstützt erstellt</p><h1>ChatGPT-Gespräche als HTML sichern</h1><p className="research-report__lead">Ein Beispiel für die Dokumentation eines KI-Dialogs: von der Frage nach Dokumentvorlagen über Context Engineering bis zur Archivierung von Prompts, Antworten und Visualisierungen.</p></header>
<section className="research-report__notes" aria-labelledby="demo"><h2 id="demo">Demo-Artefakt</h2><p>Das englischsprachige Gespräch wurde als eigenständige HTML-Datei mit eingebettetem CSS, SVG-Grafiken, Screenshots und einem Prompt-Register aufbereitet. Es lässt sich im Browser lesen und nach dem Download auch offline öffnen.</p><div className="research-report__actions"><a className="research-report__button" href="/ressourcen/document-templates-context-engineering.html">HTML im Browser öffnen</a><a className="research-report__button research-report__button--secondary" href="/ressourcen/document-templates-context-engineering.html" download="document-templates-context-engineering.html">HTML herunterladen</a></div><p><small>Rekonstruktion, kein nativer oder bitgenauer ChatGPT-Export: externe Suchbilder waren nicht im Original verfügbar und wurden durch gekennzeichnete Illustrationen ersetzt; Diagramme wurden rekonstruiert. Die Demo dokumentiert den damaligen Gesprächsstand; spätere Nachrichten sind nicht enthalten. Die darin genannten Lizenzen und Quellen sind vor einer Weiterverwendung separat zu prüfen.</small></p><iframe title="Vorschau des Gesprächsarchivs: Document Templates and Context Engineering" src="/ressourcen/document-templates-context-engineering.html" loading="lazy" sandbox="allow-top-navigation-by-user-activation"></iframe></section>
<section className="research-report__notes" aria-labelledby="archive-register">
  <h2 id="archive-register">Weitere Gesprächsdokumentationen</h2>
  {archives.map((archive) => {
    const href = '/ressourcen/' + archive.file
    return <article key={archive.file}>
      <p className="section-label"><time dateTime={archive.date}>{archive.dateLabel}</time> · KI-generiert</p>
      <h3>{archive.title}</h3>
      <p>{archive.description}</p>
      <div className="research-report__actions">
        <a className="research-report__button" href={href}>HTML im Browser öffnen</a>
        <a className="research-report__button research-report__button--secondary" href={href} download={archive.file}>HTML herunterladen</a>
      </div>
      <p><small>{archive.note}</small></p>
      <details><summary>Gesprächsvorschau anzeigen</summary><iframe title={'Gesprächsvorschau: ' + archive.title} src={href} loading="lazy" sandbox="allow-top-navigation-by-user-activation"></iframe></details>
    </article>
  })}
</section>
<section className="research-report__notes"><h2>1. Einen einzelnen Dialog als HTML aufbereiten</h2><ol><li>Den gewünschten Chat öffnen und den zu sichernden Gesprächsstand bestimmen.</li><li>ChatGPT bitten, sämtliche sichtbaren Nachrichten chronologisch und ohne Zusammenfassung als eigenständige HTML-Datei aufzubereiten.</li><li>Die erzeugte Datei herunterladen und lokal im Browser öffnen. Inhalte, Reihenfolge, Tabellen, Links, Bilder und Prompts mit dem Original vergleichen.</li><li>Fehlende Originalbilder oder Dateien selbst ergänzen, sofern sie verfügbar sind und ihre Nutzung erlaubt ist. Rekonstruktionen kennzeichnen; die HTML-Datei offline testen.</li></ol><h3>Beispielprompt zum Kopieren</h3><pre>{"Erstelle eine eigenständige HTML-Datei des gesamten sichtbaren Gesprächs bis zu dieser Nachricht. Übernimm alle meine Prompts und deine Antworten wortgetreu, in chronologischer Reihenfolge, ohne Zusammenfassung oder sprachliche Überarbeitung.\nErhalte Überschriften, Tabellen, Codeblöcke, Quellenlinks, Diagramme und Grafiken. Bette verfügbare Bilder und SVGs sowie CSS direkt in die HTML-Datei ein, damit sie offline geöffnet werden kann.\nErgänze ein Register der sichtbaren Benutzerprompts und der verfügbaren Bildsuchbeschreibungen. Kennzeichne fehlende Inhalte, rekonstruierte Grafiken und nicht verfügbare Originalbilder ausdrücklich. Erfinde keine fehlenden Inhalte oder Prompts.\nStelle die HTML-Datei zum Download bereit und dokumentiere die Grenzen der Rekonstruktion."}</pre><p>Diese Methode ist eine KI-gestützte Aufbereitung, kein garantierter vollständiger Export. Bei langen Chats können frühere Nachrichten nicht mehr vollständig im verfügbaren Kontext liegen. Nicht sichtbare Systemanweisungen und interne Modellüberlegungen gehören nicht zum exportierbaren Dialog.</p></section>
<section className="research-report__notes"><h2>2. Offizieller Datenexport als zusätzliche Sicherung</h2><p>Für eine Sicherung der im Konto verfügbaren Chatverläufe in ChatGPT unter Einstellungen → Datenkontrollen den Datenexport anfordern. Alternativ das <a href="https://privacy.openai.com/">Datenschutzportal</a> nutzen. Den bereitgestellten ZIP-Download lokal speichern und entpacken; der enthaltene Export-Viewer ermöglicht die Ansicht im Browser. Die genaue Oberfläche und Verfügbarkeit können je nach Kontotyp variieren.</p><p>Quelle: <a href="https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data">OpenAI Help Center – Exporting your ChatGPT history and data</a>. Der offizielle Export und eine visuell aufbereitete HTML-Demo erfüllen unterschiedliche Zwecke; für eine möglichst vollständige Sicherung empfiehlt sich der zusätzliche offizielle Export.</p></section>
<section className="research-report__notes"><h2>3. Datenschutz und Veröffentlichung</h2><p>Vor der Veröffentlichung personenbezogene Daten, vertrauliche Informationen, Dateianhänge, Zugangsdaten und Rechte an Bildern prüfen. Ein öffentlich bereitgestelltes HTML-Dokument ist auch für Dritte abrufbar. Die Demo ist ein Beispiel für nachvollziehbare KI-gestützte Dokumentation und keine Zusicherung einer vollständigen oder unveränderten technischen Archivierung.</p></section>
    </article>
  )
}
