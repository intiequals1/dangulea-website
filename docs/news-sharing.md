# Dauerhafte News-Artikel und Bilder

Jede nummerierte Meldung aus `public/news-updates.json` wird ein eigener, ohne JavaScript lesbarer Artikel unter `https://dangulea.at/news/YYYY-MM-DD/NUMMER/`. Datum und Nummer sind eine dauerhafte Identität. Bestehende Tagesanker und RSS-GUIDs bleiben erhalten.

## Daten und Schutz vor verlorenen Links

`data/news-archive.json` ist das versionierte, dauerhafte Archiv aller Einzelmeldungen. `pnpm news:sync` übernimmt neue Ausgaben und Textkorrekturen, behält ältere Artikel auch dann, wenn eine Ausgabe später aus der Eingabedatei herausfällt, und erzeugt das interne Frontend-Manifest. Das Archiv muss mit der News-Datei gemeinsam committed werden. Ein unsynchrones Archiv stoppt den Build.

Veröffentlichte Nummern und Überschriften niemals neu zuordnen oder durch andere Meldungen ersetzen. Auch ein zweiter Lauf am selben Tag muss die veröffentlichte Ausgabe erhalten. Faktenkorrekturen im Text sind möglich; danach erneut synchronisieren. Eine notwendige Überschriftenkorrektur erfordert eine bewusste, gesonderte Änderung des Identitätsvertrags und des historischen Prüfschritts. Der automatische Lauf darf diese Sperre nicht umgehen.

Bei einer ausdrücklich freigegebenen Neuausgabe nach redaktionellem Rückzug zählt `data/news-withdrawn-editions.json` pro Datum die zurückgezogenen Meldungen ab Nummer 1. Sie bleiben unter ihren bisherigen URLs im Archiv. Die Neuausgabe steht in `public/news-updates.json` und beginnt sichtbar wieder bei 1. Ihre Artikel-URLs verwenden die nächsten freien Nummern. Der RSS-GUID verweist auf den ersten neuen Artikel, sodass Reader die Neuausgabe separat erkennen können.

Vor jedem Actions-Build vergleicht `check-news-history.mjs` das Archiv mit dem vorherigen Commit bzw. der PR-Basis. Eine entfernte oder neu zugeordnete bereits veröffentlichte Identität stoppt die Veröffentlichung.

## Lokale Voraussetzungen

- Node.js 22.12 oder neuer, pnpm 10
- Python 3.12; Pillow gemäß `scripts/requirements-news.txt`
- Mitgelieferte DejaVu-Schriften samt Lizenz in `scripts/fonts/`

```sh
pnpm install --frozen-lockfile
python3 -m pip install -r scripts/requirements-news.txt
pnpm news:sync
pnpm test
pnpm build
node scripts/check-news-artifact.mjs
pnpm lint
git diff --check
```

Bei verwalteten Python-Installationen eine virtuelle Umgebung verwenden und sie vor den Befehlen aktivieren. Der Build benötigt keine externen Bilder, API-Schlüssel oder nachgeladenen Schriften. Die Bilder werden deterministisch aus den geprüften Vorschaufeldern und dem Ausgabedatum gesetzt. Bei Bestandsartikeln ohne Vorschaufelder verwendet der Build Titel, Datum und Nachrichtenauszug.

## Verpflichtender Veröffentlichungsablauf

Für neue oder inhaltlich geänderte Meldungen gilt vor der Archiv-Synchronisierung der gemeinsame zweistufige [Faktencheck](news-fact-checking.md). `pnpm news:factcheck` muss erfolgreich sein. News-Datei, Archiv und `data/news-fact-checks.json` werden gemeinsam committed. Unveränderte, noch ungeprüfte Bestandsmeldungen sind ausdrücklich als solche gekennzeichnet.

1. `origin/main` abrufen und die Tagesausgabe auf `automation/news/YYYY-MM-DD` vorbereiten. Das Datum richtet sich nach `Europe/Vienna`. Bei einer Wiederholung zuerst nach dem PR und dem Remote-Branch für dieses Datum suchen. Einen vorhandenen News-PR mit dem zuvor geprüften Commit fortsetzen. Einen vorhandenen Branch weder zurücksetzen noch per Force-Push überschreiben.
2. `pnpm news:sync`: Archiv übernehmen, Artikelstruktur und Identitäten prüfen.
3. Tests und vollständigen Build ausführen. Dieser erzeugt alle statischen Seiten, Metadaten, JSON-LD, die Sitemap und je Artikel ein individuelles PNG mit 1200×630 sowie 1080×1920 Pixeln.
4. Der Build prüft alle Artikel und beide Bilder vollständig: Dateiexistenz, PNG-Decodierung, Maße, Größenlimit, unterschiedliche Bildinhalte, Artikeltext und Quellen, Canonical, Open Graph, Twitter Card, JSON-LD, Share-Buttons, LinkedIn/Facebook-Zieladressen sowie die Bild-/Artikel-Zuordnung des Story-Teilen-Buttons.
5. Negative Tests beschädigen echte Build-Dateien gezielt und müssen von der Freigabeprüfung zurückgewiesen werden. Sie stellen alle Dateien anschließend wieder her.
6. `public/news-updates.json`, `data/news-archive.json` und `data/news-fact-checks.json` gemeinsam committen. Ausschließlich den Tagesbranch ohne Force-Push pushen und mit `gh pr create --repo intiequals1/dangulea-website --base main --head "$news_branch"` einen PR öffnen. `news_branch` ist der Name des Tagesbranchs. `gh` und Git verwenden die vorhandene GitHub-Anmeldung mit Schreibzugriff. Ein erfolgreicher PR-Check veröffentlicht noch keine Website.
7. `node scripts/merge-news-pr.mjs "$news_pr" "$news_head"` wartet auf den erfolgreichen GitHub-Actions-Check **Build and validate every news article** und mergt genau den geprüften Commit per PR. `news_pr` ist die PR-Nummer, `news_head` der vollständige SHA des geprüften News-Commits. Bei fehlgeschlagener Prüfung, geändertem Commit oder Konflikt bleibt der PR offen. Für einen Test der Prüfung ohne Merge `--check-only` anhängen.
8. Der Merge löst `Deploy` auf `main` aus. Mit `gh run list --repo intiequals1/dangulea-website --workflow deploy.yml --branch main --event push --commit "$merge_sha"` den Lauf für den ausgegebenen Merge-SHA suchen und bis einschließlich `verify-live` abwarten. Der Job prüft alle archivierten Artikel und Bilder per HTTP. Zusätzlich die live ausgelieferte News-Datei mit Cache-Bust gegen den Merge-Commit abgleichen.

Der tägliche Codex-Auftrag recherchiert die News und erstellt den PR mit der vorhandenen GitHub-Anmeldung. GitHub Pages verwendet die Quelle **GitHub Actions**. Der Checkname bleibt mit dem Ruleset `Protect main` kompatibel. GitHubs Option **Allow auto-merge** und zusätzliche Actions-Schreibrechte sind für diesen Ablauf nicht erforderlich.

## Wiederverwendung unveränderter Bilder

Der Bildgenerator speichert fertig erzeugte PNGs in `.cache/news-images/` außerhalb von `dist`. Ein weiterer Build übernimmt ausschließlich Einträge mit identischem Artikelinhalt, Bildformat, PoC-Hinweis, Renderer, Schriften, Hintergrund und Rendering-Umgebung (Python/Pillow und Bildbibliotheken). Prüfsumme, PNG-Decodierung, Maße und PoC-Metadaten werden vor der Wiederverwendung geprüft. Fehlende oder beschädigte Einträge werden regulär neu erzeugt. Ein nicht beschreibbarer Cache verhindert die normale Bilderzeugung nicht; Fehler beim eigentlichen Rendern stoppen weiterhin den Build.

Die vollständige Artefaktprüfung, alle negativen Tests, beide Faktencheck-Stufen, der PR-Check und die vollständige Live-Prüfung bleiben verpflichtend. Der Cache ist kein Freigabenachweis. Artikel-URLs, Bildadressen, PNG-Kompression und Layout bleiben gleich. `python3 scripts/render-news-images.py --no-cache` erzwingt eine vollständige Neuberechnung zum Vergleich.

GitHub Actions stellt den Bildcache vor dem Build wieder her. Nur ein erfolgreich validierter Build auf `main` speichert neue Einträge; PRs lesen lediglich den bisherigen Cache. Cache-Ausfälle führen zur normalen Neuberechnung. Der Cache-Schlüssel wechselt bei Änderungen der Zeichenlogik und Bildressourcen. PR und Merge bauen und prüfen weiterhin ihren eigenen Stand, sodass keine ungeprüften PR-Artefakte veröffentlicht werden.

Für mehrere lokale Tages-Worktrees kann vor dem Build mit `NEWS_IMAGE_CACHE_DIR` ein gemeinsamer, ausschließlich für News-Bilder verwendeter Ordner gesetzt werden. Er gehört nicht in Git und enthält nur die ohnehin öffentlichen Bilddaten. Ein leerer Cache ist jederzeit zulässig; der erste Lauf erzeugt das vollständige Archiv neu. Ein kalter und ein warmer Build müssen unter derselben Rendering-Umgebung bytegleiche Ausgabedateien erzeugen.

### Vergleich am 10.12.2026

Auf derselben lokalen Umgebung (Python 3.14, Pillow 13.0.0) wurden ein leerer und ein gefüllter Cache gegen den unveränderten Build des Merge-Commits `3315029a513669d65d51e0a33493f4e3221edad1` geprüft. Alle 1.107 Dateien in `dist` waren in beiden Durchgängen nach Dateipfad und SHA-256 bytegleich, darunter sämtliche 710 News-PNGs. Die Laufzeit von `pnpm build` betrug 221,78 Sekunden ohne vorhandene Cache-Einträge und 14,03 Sekunden mit 710 wiederverwendeten News-Bildern. Das entspricht rund 94 % weniger lokaler Buildzeit; es ist keine Messung der gesamten Recherche oder eine zugesicherte GitHub-Laufzeit.

42 Node-Tests, 10 Python-Tests, der vollständige Build, alle neun absichtlich beschädigten Artefaktfälle, ESLint und `git diff --check` waren erfolgreich. Zur Wiederholung vor der Änderung die SHA-256-Werte aller `dist`-Dateien nach relativem Pfad sichern; danach zuerst mit leerem `.cache/news-images` bauen, erneut unverändert bauen und beide vollständigen Dateilisten und Prüfsummen mit der Ausgangsfassung vergleichen. Laufzeiten nur in derselben Umgebung vergleichen.

## Kubistische Vorschaugrafiken

Für neue Ausgaben erzeugt die News-Redaktion zusätzlich zum Meldungstext je Meldung ein JSON-Objekt aus den Quellenaussagen. In `public/news-updates.json` steht dafür neben `date`, `title` und `text` das Array `og` in der Reihenfolge der nummerierten Meldungen. Die Meldungstexte bleiben im bisherigen Format. Ein Eintrag sieht beispielsweise so aus:

```json
{
  "og_kategorie": "SAP · SUCCESSFACTORS",
  "og_titel": "SAP setzt Fristen für alte SuccessFactors-Anmeldewege",
  "og_fakten": [
    { "datum": "13.11.2026", "label": "Benutzeranmeldung" },
    { "datum": "November 2027", "label": "API-Aufrufe" }
  ],
  "og_icon": "schloss",
  "og_alt": "Kubistische Karte zu SAP SuccessFactors mit den Terminen für Benutzeranmeldung und API-Aufrufe."
}
```

- Kategorie in Großbuchstaben, höchstens 30 Zeichen. Verwende Hersteller und Produkt, wo das zur Meldung passt.
- Schlagzeile aktiv und eigenständig verständlich formulieren. Kernaussage zuerst, höchstens 70 Zeichen, ohne Anführungszeichen oder Satzzeichen am Ende. Wähle wenige kurze Wörter, damit die Überschrift in bis zu drei Zeilen lesbar bleibt.
- Höchstens zwei Fakten. Datum, Zeitraum oder Zahl müssen bereits in den Quellenaussagen stehen. Verwende höchstens 14 Zeichen für den Wert und 22 für die sachlich zugehörige Funktion. Ein ausgeschriebenes Datum darf als `TT.MM.JJJJ` erscheinen. Bei ungeeigneten Werten ist `[]` richtig.
- Zulässige Motive sind `schloss`, `cloud`, `schild`, `zahnrad`, `dokument`, `kalender` und `warnung`. Beschreibe die tatsächliche Grafik im Alt-Text mit höchstens 120 Zeichen. Verwende keine URLs oder Teaser.
- Lege die Felder vor dem zweistufigen Faktencheck an. Beide Stufen prüfen Kategorie, Schlagzeile, Zuordnung der Fakten und den Alternativtext. Das Datumsformat und die Textlängen allein belegen keine korrekte Zuordnung. Vorhandene Ausgaben ohne `og` nutzen ihre bisherigen Grafiken.

Der Build setzt den Text mit der mitgelieferten Schrift über das einmalig mit ImageGen erzeugte Hintergrundmotiv. Das facettierte Symbol wird aus `og_icon` gezeichnet. Kategorie, Datum, Schlagzeile und Fakten erscheinen im Querformat und in der Story. Der PoC-Hinweis bleibt in beiden Formaten sichtbar. Die fertigen PNGs entstehen lokal beim Build. Der Hintergrund liegt in `scripts/assets/news-cubist.jpg`. Sein Bildprompt beschreibt eine breite, textfreie kubistische Malerei aus dunklen, überlappenden Flächen mit groben Pinselstrichen, Kupfer, Ocker und gedämpftem Petrol, mit ruhigen linken zwei Dritteln und kontrastreichem rechten Drittel.

## Veröffentlichung dieser Änderung

Die Änderungen gehören vollständig einschließlich `.github/workflows/deploy.yml`, Archiv, Prüfscripten und Schriftdateien ins Repository. Der Build kann unvollständige Übernahmen absichtlich nicht veröffentlichen.

Bei Übernahme als Patch zuerst dessen Basis prüfen und anschließend im Repository anwenden:

```sh
git switch -c news-sharing
git apply --check dangulea-news-sharing.patch
git apply dangulea-news-sharing.patch
```

Danach die obigen Installations- und Prüfschritte ausführen, alle Änderungen committen und als PR nach `main` übertragen. Erst nach erfolgreicher Prüfung mergen. GitHub Pages muss wie bisher als Quelle **GitHub Actions** verwenden. Der Push auf `main` startet den vorhandenen erweiterten Deploy-Workflow. Anschließend `pnpm verify:live` ausführen und den Workflow bis einschließlich `verify-live` auf Erfolg prüfen.

## Teilen

Alle News sind sichtbar als Proof of Concept (PoC) des autonomen Nachrichten-Workflows gekennzeichnet: Quellenbezug, eigenständige KI-Synthese und selbstständige Veröffentlichung. Der Hinweis steht auf der Übersicht und jedem Artikel, bleibt auf News-Seiten beim Scrollen sichtbar und ist über den Footer erreichbar. Auch RSS, Linkvorschau-Titel/-Beschreibungen und beide Bildformate tragen die PoC-Kennzeichnung. Die Texte werden zentral aus `src/content/news-disclosure.json` bezogen. Der Build und die Live-Prüfung verweigern die Freigabe bei fehlenden Hinweisen. Änderungen der Kennzeichnung erzeugen automatisch neue Bildadressen, damit Bild-Caches die aktuelle Fassung erkennen.

LinkedIn und Facebook lesen die individuellen Open-Graph-Angaben aus dem ersten HTML-Abruf. Inhaltlich geänderte Artikel erhalten neue Bilddateinamen, damit Caches die neue Fassung erkennen. Die Plattformen bestimmen die tatsächlich angezeigte Vorschau; falls nötig deren Vorschau-Cache neu einlesen lassen. Ein Login bzw. tatsächlicher Social-Media-Post ist kein Teil des automatischen Tests.

Die Story-Bilder liegen bereits unter versionierten Adressen auf dangulea.at. Sobald ein Story-Button in Sichtweite kommt, bereitet der Browser auf unterstützten Geräten das Bild im Hintergrund vor und nutzt seinen HTTP-Cache. Der Arbeitsspeicher-Cache ist begrenzt. „Story teilen“ übergibt das vorbereitete PNG und die kanonische Artikel-URL gemeinsam an das Geräte-Teilenmenü, ohne einen vorherigen Speichern-Schritt. Der Link wird zusätzlich nach Möglichkeit kopiert. Netzwerkabruf und Zwischenablage werden vor `navigator.share()` nicht abgewartet, damit die erforderliche Klick-Aktivierung erhalten bleibt. Ist das Bild bei einem sehr frühen Klick noch nicht bereit, fordert die Seite nach Vorbereitung einen erneuten Klick an.

Instagram kann den übergebenen Link ignorieren; ein automatisch anklickbarer Link-Sticker lässt sich von der Website aus nicht erzwingen. Den Link-Sticker gegebenenfalls in Instagram mit dem kopierten Artikel-Link ergänzen. Eine erfolgreich erfüllte Web-Share-Anfrage bedeutet ausschließlich Übergabe an das Betriebssystem, nicht Veröffentlichung einer Instagram-Story.

Unterstützt ein Gerät das gemeinsame Teilen von Bild und URL nicht oder tritt ein Fehler auf, erscheinen die Online-Bildvorschau und der Artikel-Link. Abbrechen öffnet keine Ersatzaktion. Es wird kein automatischer Download ausgelöst. Der allgemeine „Teilen“-Button bleibt für das Teilen der Artikeladresse verfügbar. Wenn die Zwischenablage gesperrt ist, erscheint der Link zur manuellen Auswahl.
