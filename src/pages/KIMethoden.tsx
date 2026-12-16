import { useState } from 'react'
import { Link } from 'react-router-dom'
import './Wissensinfrastruktur.css'
import './KIMethoden.css'

const frameworks = [
 ['RTF','Role, Task, Format','Einfache Arbeitsaufträge'],
 ['ACE','Ask, Context, Expectation','Alltägliche Aufgaben'],
 ['PTCF','Persona, Task, Context, Format','Berufliche Aufgaben'],
 ['CO-STAR','Context, Objective, Style, Tone, Audience, Response','Zielgruppengerechte Inhalte'],
 ['RISEN','Role, Instructions, Steps, End Goal, Narrowing','Mehrstufige Aufgaben'],
 ['CRIT','Context, Role, Interview, Task','Unklar formulierte Anliegen'],
 ['CLEAR','Concise, Logical, Explicit, Adaptive, Reflective','Informationskompetenz und Qualität'],
]
const methods = [
 ['Zero-Shot Prompting','Direkt beauftragen.','Erkläre mir {Thema} in einfachen Worten.'],
 ['Few-Shot Prompting','Anhand von Beispielen anleiten.','Verwende die folgenden Beispiele als Orientierung für dein Ergebnis: {Beispiele}.'],
 ['Reverse Prompting / Meta-Prompting','Gemeinsam einen Prompt entwickeln.','Stelle mir die notwendigen Rückfragen, um einen geeigneten Prompt für {Thema} zu erstellen.'],
 ['Prompt Chaining','Komplexe Aufgaben unterteilen.','Unterteile mein Anliegen in sinnvolle Teilschritte und bearbeite diese nacheinander.'],
 ['Sokratische Methode','Durch Rückfragen selbstständig lernen.','Hilf mir, {Thema} durch aufeinander aufbauende Fragen selbst zu verstehen.'],
 ['Self-Refine','Ergebnisse iterativ verbessern.','Überprüfe dein Ergebnis kritisch, identifiziere Schwächen und verbessere es.'],
 ['Chain of Verification (CoVe)','Behauptungen systematisch überprüfen.','Leite aus deinen Aussagen Prüffragen ab, überprüfe sie anhand unabhängiger Quellen und korrigiere etwaige Fehler. Kennzeichne nicht überprüfbare Aussagen.'],
 ['Grounded Prompting','Auf bereitgestellte Quellen stützen.','Beantworte meine Frage anhand der bereitgestellten Quellen. Kennzeichne fehlende Informationen.'],
 ['Perspective Taking','Andere Sichtweisen berücksichtigen.','Betrachte das Anliegen aus unterschiedlichen Perspektiven und erläutere deren Unterschiede.'],
 ['Teach-Back-Methode','Das eigene Verständnis überprüfen.','Lass mich das Gelernte in eigenen Worten erklären und weise mich auf Verständnisfehler hin.'],
]
const choices = [
 ['Eine einfache Aufgabe erledigen','RTF','Hilf mir, einen kurzen Prompt nach dem RTF-Prinzip (Rolle, Aufgabe, Ausgabeformat) für folgendes Anliegen zu erstellen:'],
 ['Einen geeigneten Prompt erstellen','CRIT / Meta-Prompting','Stelle mir einzeln die notwendigen Rückfragen nach dem CRIT-Prinzip (Kontext, Rolle, Interview, Aufgabe), um einen geeigneten Prompt für folgendes Anliegen zu erstellen:'],
 ['Etwas zielgruppengerecht formulieren','CO-STAR','Stelle mir Rückfragen nach dem CO-STAR-Prinzip (Kontext, Ziel, Stil, Ton, Zielgruppe, Antwortformat) für folgendes Anliegen:'],
 ['Eine komplexe Aufgabe bearbeiten','RISEN / Prompt Chaining','Strukturiere folgendes Anliegen in überschaubare Teilschritte. Kläre Ziel, Anforderungen und Einschränkungen:'],
 ['Etwas Neues lernen','Sokratische Methode','Hilf mir durch aufeinander aufbauende Fragen, folgendes Thema selbstständig zu verstehen:'],
 ['Informationen überprüfen','Chain of Verification','Überprüfe folgende Informationen anhand nachvollziehbarer, unabhängiger Quellen. Trenne Fakten, Annahmen und Unsicherheiten und kennzeichne nicht überprüfbare Aussagen:'],
 ['Ein Ergebnis verbessern','Self-Refine / CLEAR','Prüfe folgendes Ergebnis kritisch auf Richtigkeit, Vollständigkeit und Eignung. Schlage begründete Verbesserungen vor:'],
]
const clear = [
 ['C','Concise – Prägnant','Unnötiges weglassen.'],
 ['L','Logical – Logisch','Gedanken nachvollziehbar strukturieren.'],
 ['E','Explicit – Explizit','Erwartungen klar formulieren.'],
 ['A','Adaptive – Adaptiv','Vorgehensweise bei Bedarf anpassen.'],
 ['R','Reflective – Reflektiert','Ergebnisse kritisch hinterfragen.'],
]
const steps = [
 ['Verstehen','Was möchte ich erreichen?'],
 ['Kontextualisieren','Was muss die KI dazu wissen?'],
 ['Bearbeiten','Welche Vorgehensweise eignet sich?'],
 ['Überprüfen','Was ist richtig, belegt und brauchbar?'],
 ['Entscheiden','Was übernehme ich selbst?'],
]
function CopyPrompt({ value }: { value: string }) {
 const [status,setStatus] = useState('')
 async function copy() {
  try { await navigator.clipboard.writeText(value); setStatus('Kopiert.') }
  catch { setStatus('Automatisches Kopieren nicht verfügbar. Bitte den Prompt markieren und manuell kopieren.') }
 }
 return <div className="ki-copy"><button type="button" className="research-report__button research-report__button--secondary" onClick={copy}>Prompt kopieren</button><span role="status">{status}</span></div>
}
export default function KIMethoden() {
 const [selected,setSelected] = useState(1)
 const [topic,setTopic] = useState('')
 const choice = choices[selected]
 const generated = choice[2] + ' ' + (topic.trim() || '{Mein Anliegen}')
 return <article className="research-report container ki-methoden">
  <Link to="/ressourcen" className="research-report__back">Zur Ressourcenübersicht</Link>
  <header><p className="section-label">Praxisdemo · 16. Dezember 2026</p><h1>KI-Methoden im Arbeitsalltag</h1><p className="ki-transparency">Vollständig KI-generiert · ChatGPT (OpenAI)</p><p className="research-report__lead">Diese Seite bietet praktische Methoden und direkt einsetzbare Hilfestellungen für die Arbeit mit künstlicher Intelligenz. Sie unterstützt dabei, Anliegen zu formulieren, geeignete Vorgehensweisen auszuwählen und Ergebnisse kritisch zu beurteilen – unabhängig von technischen Vorkenntnissen.</p></header>
  <nav className="ki-jump" aria-label="Inhaltsübersicht"><a href="#assistent">Methodenassistent</a><a href="#frameworks">Frameworks</a><a href="#prompts">Beispielprompts</a><a href="#clear">CLEAR</a><a href="#fundament">Fundament</a><a href="#quellen">Quellen</a></nav>
  <section id="assistent" className="research-report__notes"><p className="section-label">Interaktiver Prototyp</p><h2>Welche Methode benötige ich gerade?</h2>
   <div className="ki-assistant"><fieldset><legend>1. Was möchte ich erreichen?</legend>{choices.map(([goal],i)=><label key={goal} className={'ki-choice'+(selected===i?' ki-choice--active':'')}><input type="radio" name="ki-goal" checked={selected===i} onChange={()=>setSelected(i)}/><span>{goal}</span></label>)}</fieldset>
   <div className="ki-result"><label htmlFor="ki-topic">2. Mein Thema oder Anliegen (optional)</label><textarea id="ki-topic" rows={4} value={topic} onChange={e=>setTopic(e.target.value)} placeholder="Beschreibe kurz dein Anliegen …"/><p className="section-label">3. Geeignete Methode</p><h3>{choice[1]}</h3><label htmlFor="ki-output">Dein Prompt</label><textarea id="ki-output" rows={5} readOnly value={generated}/><CopyPrompt key={generated} value={generated}/><button type="button" className="research-report__button research-report__button--secondary" onClick={()=>{setSelected(1);setTopic('')}}>Zurücksetzen</button><p className="ki-small">Kopiere den Prompt in einen KI-Assistenten deiner Wahl. Diese Demo sendet deine Eingaben nicht an einen KI-Dienst und speichert sie nicht dauerhaft. Vertrauliche Informationen vor der Weitergabe entfernen.</p></div></div>
   <noscript><p>Die Auswahl benötigt JavaScript. Die Beispielprompts weiter unten können manuell kopiert werden.</p></noscript>
  </section>
  <section id="frameworks" className="research-report__notes"><h2>1. Frameworks zur Prompt-Strukturierung</h2><p>Die Akronyme dienen als Merkhilfen und sind nicht einheitlich standardisiert. Die Einsatzbereiche sind didaktische Zuordnungen, keine empirische Rangordnung.</p><div className="ki-table-wrap"><table><caption>Sieben Frameworks im Vergleich</caption><thead><tr><th scope="col">Methode</th><th scope="col">Bestandteile</th><th scope="col">Geeignet für</th></tr></thead><tbody>{frameworks.map(([name,parts,use])=><tr key={name}><th scope="row">{name}</th><td>{parts}</td><td>{use}</td></tr>)}</tbody></table></div><div className="ki-framework-mobile"><p className="ki-framework-caption">Sieben Frameworks im Vergleich</p>{frameworks.map(([name,parts,use]) => <article className="ki-framework-card" key={name}><h3>{name}</h3><dl><dt>Bestandteile</dt><dd>{parts}</dd><dt>Geeignet für</dt><dd>{use}</dd></dl></article>)}</div></section>
  <section id="prompts" className="research-report__notes"><h2>2. Einfache Vorgehensweisen</h2><p>Die Beispielprompts sind vereinfachte Adaptionen. Ersetze die Platzhalter in geschweiften Klammern durch dein Anliegen.</p><div className="ki-method-grid">{methods.map(([name,description,prompt])=><article className="ki-method" key={name}><h3>{name}</h3><p>{description}</p><p className="ki-prompt">{prompt}</p><CopyPrompt value={prompt}/></article>)}</div></section>
  <section id="clear" className="research-report__notes"><h2>3. CLEAR – Informationskompetenz</h2><p>Leo S. Lo (2023) verbindet die Gestaltung von Prompts mit Anpassung und kritischer Reflexion. CLEAR endet damit nicht bei der ersten Anfrage.</p><dl className="ki-clear">{clear.map(([letter,name,description])=><div key={letter}><dt><span aria-hidden="true">{letter}</span>{name}</dt><dd>{description}</dd></div>)}</dl><p><a href="https://doi.org/10.1016/j.acalib.2023.102720">Lo, L. S. (2023). The CLEAR path. The Journal of Academic Librarianship, 49(4), 102720.</a></p></section>
  <section id="fundament" className="research-report__notes"><h2>4. Methodenübergreifendes Fundament</h2><ol className="ki-steps">{steps.map(([name,question])=><li key={name}><strong>{name}</strong><span>{question}</span></li>)}</ol><p>Diese fünf Schritte sind eine eigene didaktische Zusammenführung, kein validiertes Framework. Ziel ist eine selbstständige, informierte Entscheidung. KI-Selbstüberprüfung ersetzt keine unabhängige Quellenprüfung.</p></section>
  <section id="quellen" className="research-report__notes"><h2>5. Quellen und methodische Grenzen</h2><ul className="ki-sources">
   <li><a href="https://digitalrepository.unm.edu/ulls_fsp/211/">Lo (2023): The CLEAR Path</a> – wissenschaftlich publiziertes Framework.</li>
   <li><a href="https://arxiv.org/abs/2303.17651">Madaan et al. (2023): Self-Refine</a> – iterative Selbstüberarbeitung.</li>
   <li><a href="https://aclanthology.org/2024.findings-acl.212/">Dhuliawala et al. (2024): Chain-of-Verification</a> – Prüffragen und unabhängige Beantwortung; externe Quellenprüfung ist hier eine zusätzliche Empfehlung.</li>
   <li><a href="https://claude.com/resources/articles/best-practices-for-prompt-engineering">Anthropic: Prompt Engineering Best Practices</a> – Beispiele und Aufgabenteilung.</li>
   <li><a href="https://services.google.com/fh/files/misc/quick_start_guide_to_google_ai.pdf">Google: Quick Start Guide to Google AI</a> – Persona, Aufgabe, Kontext und Format.</li>
   <li><a href="https://file.go.gov.sg/aibots-intro-20250515.pdf">Singapore GovTech: Prompt Engineering Playbook</a> – CO-STAR.</li></ul>
   <p>Stand: 16. Dezember 2026. Inhalte, Visualisierungen und die technische Umsetzung dieser Praxisdemo wurden vollständig mit ChatGPT (OpenAI) generiert. Zielsetzung, gestalterische Vorgaben und Rückmeldungen stammen von Claudiu Dangulea. Die Kurzprompts, Methodenauswahl und fünf Schritte sind praktische Adaptionen; die übrigen Akronyme sind variabel definierte Merkhilfen. Sokratische Methode und Teach-Back stammen aus der Didaktik. Die Demo ist keine wissenschaftliche Wirksamkeitsprüfung.</p></section>
 </article>
}
