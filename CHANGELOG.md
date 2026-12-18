# Änderungsprotokoll

## 2026-12-18 – Darstellung Hell/Dunkel umschaltbar

### Was geändert wurde

- Auswahl „Darstellung“ (Hell/Dunkel) in der Navigation, am Desktop und im mobilen Menü; Aufbau wie auf learn.dangulea.at.
- `public/theme.js` setzt `data-theme` blockierend im `<head>`, vor dem ersten Zeichnen; ohne eigene Wahl gilt die Systemeinstellung (`prefers-color-scheme`). Neue Komponente `src/components/ThemeSelect.tsx`.
- `src/styles/variables.css`: helle Palette unter `:root[data-theme="light"]`, `color-scheme` für Formularfelder und Bildlaufleisten.
- Fest kodierte Farben auf Variablen umgestellt: Navigation beim Scrollen, Hero-Verlauf, Porträtschatten, Fehlermeldung News, Kategorie-Farben Projekte, Farben Skill-Radar im internen Bereich.
- Dunkle Darstellung: `--color-text-tertiary` von #6e5f4e auf #948469 und `--radar-old` aufgehellt, Fehlerfarbe News von #d32f2f auf #f07a7a.
- Navigation: kein Zeilenumbruch beim Namen; zwischen 1281 und 1520 px etwas engere Abstände; Beschriftung „Darstellung“ am Desktop nur für Screenreader.
- Impressum, Datenschutz: Absatz zur gespeicherten Darstellungswahl (`dangulea.theme` im localStorage).

### Warum

- Gleiches Bedienmuster wie im Lernbereich.
- Lesbarkeit: Text in beiden Modi mit mindestens 4,5:1 Kontrast auf Seiten- und Kartenhintergrund (WCAG 2.2, 1.4.3). Metatext in der dunklen Darstellung lag vorher bei 2,9:1, die Fehlermeldung bei 3,6:1.
- Gespeichert wird nur nach aktiver Wahl; das steht jetzt im Datenschutzteil.

### Nicht umgestellt

- Statische Seiten unter `public/ressourcen/*.html` haben eigene Stile und folgen der Auswahl nicht.

## 2026-11-27 – Eigene Veröffentlichung „Vom Dialog zur Werkzeugarbeit“

### Was geändert wurde

- Neue Seite `/ressourcen/vom-dialog-zur-werkzeugarbeit` mit PDF (13 Seiten) und Vorschaubild unter `public/ressourcen/`, aufgebaut wie die Seite zur Wissensinfrastruktur. Eintrag unter „Eigene Veröffentlichungen“, Route, Sitemap und Vorrendern mit eigenen Metadaten.
- `scripts/prerender.mjs`: Name, Datum und PDF-Adresse in den strukturierten Daten (JSON-LD) kommen aus der jeweiligen Route.
- Themenfelder nur als grobe Einordnung auf einer Seite, mit Angabe der Methode (Regeln über Titel und eigene Nachrichten, Titelsichtung) und ihrer Belastbarkeit; keine Seiten zu Themen im Zeitverlauf, Thema und Arbeitsweise und Beziehungen zwischen Vorhaben.
- Rollen getrennt ausgewiesen: Fragestellung, Auswahl und Freigabe durch mich; Text, Auswertung und Grafiken KI-generiert.
- Kennzeichnung „KI-generiert mit Claude (Anthropic)“ auf der Berichtsseite, im Ressourcen-Eintrag, im Vorschaubild, in den Metadaten und auf jeder PDF-Seite; Angabe der redaktionellen Verantwortung und Verweis auf Art. 50 Abs. 4 KI-Verordnung (EU) 2024/1689.
- Impressum: grundlegende Richtung um die Berichte ergänzt; „Automatisierte Inhalte und KI-Unterstützung“ um die Berichte und den Verweis auf Art. 50 Abs. 4 KI-Verordnung ergänzt; Datenschutz, „KI- und Automatisierungsdienste“, um ChatGPT und Claude für die Berichte ergänzt.

### Warum

- Die Themenzuordnung ist gegen den Gesprächsinhalt nicht geprüft und liefert nur eine grobe Einordnung; sie trägt den Bericht nicht. Der Kernbefund beruht auf Werkzeugaufrufen.
- Zweite Fallstudie zu meinem eigenen KI-Gesprächsbestand, diesmal aus dem Claude-Export. Veröffentlicht werden nur zusammengefasste Ergebnisse; Gesprächstitel, Projekt- und Artefaktnamen, Tages- und Uhrzeitmuster und ein Themenfeld mit persönlichem Bezug bleiben privat.
- Bisher waren Name und PDF des ersten Berichts fest im Vorrendern hinterlegt; jede weitere Berichtsseite hätte dessen Metadaten erhalten.
- Das Impressum nennt die KI-Werkzeuge je Bereich; die Berichte fehlten dort.
- Seit 2. August 2026 gilt Art. 50 Abs. 4 KI-Verordnung für KI-generierte Texte zu Angelegenheiten von öffentlichem Interesse. Die Ausnahme bei redaktioneller Verantwortung wird nicht in Anspruch genommen; gekennzeichnet wird trotzdem.

## 2026-11-21 – Interner Bereich: Reiter „Rechts-Update“

### Was geändert wurde

- `/intern` hat zwei Reiter: Skill-Radar und Rechts-Update. Der zweite liest nach der Anmeldung ein zweites privates Sheet, nur lesend. Ein Fehler dort sperrt den Skill-Radar nicht.
- Impressum (Abschnitt „Interner Bereich“), README und `docs/rechts-update.md` entsprechend.

### Warum

- Das Rechts-Update dient meinem Studium und meiner Weiterbildung und ist nur für mich bestimmt. Eine öffentliche Fassung wurde verworfen (archivierter PR #42).

## 2026-11-21 – Impressum: KI-Werkzeuge je Bereich und grundlegende Richtung

### Was geändert wurde

- `src/pages/Impressum.tsx`, „Automatisierte Inhalte und KI-Unterstützung“ und Datenschutzerklärung („KI- und Automatisierungsdienste“): je Bereich das eingesetzte Werkzeug. Täglicher Überblick im Bereich „News“: Codex von OpenAI. Rubrik „Aktuelle Themen“: Perplexity. Dazu der Satz, dass keine Daten von Besucherinnen und Besuchern an diese Dienste gehen.
- Neuer Abschnitt „Grundlegende Richtung von dangulea.at (§ 25 Abs. 4 MedienG)“.

### Warum

- Bisher stand pauschal, dass für die News insbesondere Perplexity eingesetzt wird. Der tägliche Überblick entsteht aber mit Codex; Perplexity wird für „Aktuelle Themen“ verwendet.
- Nach § 25 MedienG braucht eine Website, deren Inhalte über die Selbstdarstellung hinausgehen, die volle Offenlegung einschließlich der grundlegenden Richtung. Mit dem täglichen Überblick trifft das auf dangulea.at zu; die Angabe fehlte.

## 2026-11-16 – Impressum an österreichisches Recht angepasst

### Was geändert wurde

- `src/pages/Impressum.tsx`, „Haftung für Inhalte“: Die Sätze mit „§ 7 Abs. 1 ECG“ und „§§ 8 bis 10 ECG“ sind entfernt. Stehen bleibt: Inhalte sorgfältig erstellt, keine Gewähr, Verantwortung für eigene Inhalte nach den allgemeinen Gesetzen.
- „Angaben gemäß § 5 ECG, § 25 MedienG“ ergänzt um Unternehmensgegenstand und Gewerbeberechtigungen (GISA-Zahlen), „nicht im Firmenbuch eingetragen“, Gewerbebehörde, Kammerzugehörigkeit und anwendbare Rechtsvorschriften mit Link zum RIS. Die Angaben entsprechen denen auf erp.contact, ethics.at, coolwebtoday.org, digitalpath.at und pertion.io.

### Warum

- Der Betreiber sitzt in Österreich; maßgeblich sind österreichische Vorschriften. Der Haftungstext war eine deutsche Vorlage (§ 7 Abs. 1 und §§ 8 bis 10 Telemediengesetz), in der nur das Gesetzeskürzel durch „ECG“ ersetzt worden war. Im österreichischen E-Commerce-Gesetz regelt § 7 aber unerwünschte Werbe-E-Mails, und die Haftungsbestimmungen §§ 13 bis 18 ECG sind seit 16.02.2024 weggefallen (seither Digital Services Act). Die Zitate waren damit falsch und irreführend.
- § 5 Abs. 1 ECG verlangt von gewerberechtlich tätigen Diensteanbietern Angaben zu Aufsichtsbehörde, Kammer und anwendbaren gewerberechtlichen Vorschriften; § 25 MedienG verlangt den Unternehmensgegenstand. Auf dangulea.at fehlten diese Angaben, auf den anderen Seiten standen sie bereits.

## 2026-11-16 – Satz zur Verbraucherschlichtung entfernt

### Was geändert wurde

- `src/pages/Impressum.tsx`: Der Abschnitt „Verbraucherstreitbeilegung“ mit dem Satz „Ich bin weder bereit noch verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.“ ist entfernt.

### Warum

- Die Formulierung stammt aus dem deutschen Verbraucherstreitbeilegungsgesetz (§ 36 VSBG). Für ein österreichisches Einzelunternehmen gilt das Alternative-Streitbeilegung-Gesetz (AStG). Nach § 19 AStG muss nur informieren, wer sich zur Teilnahme an Schlichtungsverfahren verpflichtet hat oder gesetzlich dazu verpflichtet ist. Wer das nicht ist, braucht vorab keinen Hinweis auf der Website (WKO, „Alternative Streitbeilegung in Verbraucherangelegenheiten“).
- Ob im Einzelfall eine Schlichtung in Frage kommt, bleibt damit offen. Der Satz legte das vorab unnötig und schroff ablehnend fest. Kommt es zu einem konkreten Streitfall, der sich nicht direkt lösen lässt, ist dann zu sagen, ob man an einem Verfahren teilnimmt (§ 19 Abs. 3 AStG).
- Auf Rückfrage des Betreibers, der den Satz für unsicher und unpassend formuliert hielt.

## 2026-11-16 – Datenschutzhinweis

### Was geändert wurde

- `src/components/PrivacyNotice.tsx`, `src/components/PrivacyNotice.css`, eingebunden in `src/components/Layout.tsx`: Auf allen Seiten erscheint am unteren Rand ein Datenschutzhinweis. Er informiert nur: keine Cookies, kein Tracking, keine externen Dienste, Sitzungsspeicher nur nach ausdrücklich gestarteter Google-Anmeldung im internen Bereich. Es gibt keine Einwilligungsabfrage. „Verstanden“ speichert im localStorage `dangulea.datenschutzhinweis.v1` = `geschlossen`. Beim Vorrendern gilt der Hinweis als geschlossen (`useSyncExternalStore` mit Server-Snapshot), deshalb enthält das statische HTML keinen Hinweis und es entsteht kein Hydrationskonflikt.
- `src/pages/Impressum.tsx`: Überschrift „Datenschutzerklärung“ hat die Sprungmarke `#datenschutz` (Ziel des Links im Hinweis). Neuer Abschnitt „Datenschutzhinweis“ mit Zweck, Schlüssel, Speicherdauer und Rechtsgrundlage (§ 165 Abs. 3 TKG 2021, Umsetzung von Art. 5 Abs. 3 der ePrivacy-Richtlinie 2002/58/EG).

### Warum

- Nach der Umstellung auf lokale Schriften (PR #34, siehe unten) wurde die Website am 16.11.2026 live geprüft. Ergebnis: nur Anfragen an dangulea.at, keine Cookies, kein Browser-Speicher, kein Google-Iframe und kein Google-Skript vor der Anmeldung. Alle sechs Schriftdateien werden mit `font/woff2` und den Bytegrößen aus dem Repository ausgeliefert.
- Der Hinweis wurde auf Wunsch des Betreibers für alle eigenen Seiten einheitlich eingeführt (auch erp.contact, ethics.at, digitalpath.at, coolwebtoday.org).
- Eine Einwilligung wird bewusst nicht abgefragt, weil die öffentlichen Seiten nichts einsetzen, das eine erfordert. Der Sitzungsspeicher des internen Bereichs entsteht erst durch die ausdrücklich gestartete Anmeldung und ist als unbedingt erforderlich bereits beschrieben. Das Merken des Schließens ist in der Datenschutzerklärung offengelegt.

## 2026-11-16 – Lokale Schriften und datensparsame Google-Anmeldung (PR #34)

### Was geändert wurde

- Inter und Playfair Display liegen unter `public/fonts/` (sechs WOFF2-Dateien, Latin und Latin Extended, mit OFL-Lizenzen) und werden über `src/styles/fonts.css` von dangulea.at geladen. Die Einbindung von `fonts.googleapis.com` in `index.html` ist entfernt. Die Content-Security-Policy erlaubt Schriften nur noch von `'self'`.
- `src/pages/Intern.tsx`: Google/Firebase startet erst beim Klick auf „Mit Google anmelden“, mit expliziter Sitzungspersistenz. Der Popup-Resolver wird erst für den Anmeldevorgang geladen, abgelaufene lokale Tokens werden entfernt.
- `src/pages/Impressum.tsx`: Die Datenschutzerklärung beschreibt Schriftarten, Sitzungsspeicher, Google-Anmeldung, Sheet-Zugriff, Speicherfristen und mögliche Drittlandverarbeitung. Der Verweis auf die eingestellte EU-ODR-Plattform ist entfernt.

### Warum

- Die Schriften wurden bei jedem Seitenaufruf von Google-Servern geladen. Dabei erhält Google die IP-Adresse der Besucherinnen und Besucher. Gerichte (u. a. LG München I, 2022) haben das ohne Einwilligung als unzulässig bewertet. Lokal ausgelieferte Schriften vermeiden diese Übermittlung vollständig.
- Der interne Bereich initialisierte Firebase schon beim bloßen Aufruf der abgemeldeten Seite und stellte damit Verbindungen zu Google her, bevor jemand eine Anmeldung wollte. Jetzt geschieht das erst auf ausdrücklichen Klick.
- Die EU-Plattform zur Online-Streitbeilegung wurde am 20.07.2025 eingestellt; ein Verweis darauf wäre irreführend.
