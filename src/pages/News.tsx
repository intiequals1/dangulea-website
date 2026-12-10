import { useEffect, useState } from "react";
import "./News.css";
import "./Disclosure.css";
import articles from '../generated/news-articles.json';
import NewsShare from '../components/NewsShare';
import NewsFactCheck from '../components/NewsFactCheck';
import NewsWorkflowNotice from '../components/NewsWorkflowNotice';
import disclosure from '../content/news-disclosure.json';
import withdrawnEditions from '../../data/news-withdrawn-editions.json';
import { filterNewsByDate, groupNewsByDate } from '../utils/news-archive';

const withdrawnCounts: Record<string, number> = withdrawnEditions;
const listedArticles = articles.filter(article => article.number > (withdrawnCounts[article.date] ?? 0));
const months = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const editionLabel = (count: number) => `${count} ${count === 1 ? 'Tagesausgabe' : 'Tagesausgaben'}`;
const articleLabel = (count: number) => `${count} ${count === 1 ? 'Meldung' : 'Meldungen'}`;

function revealNewsAnchor(id: string) {
  const entry = document.getElementById(id);
  let element: Element | null = entry instanceof HTMLDetailsElement ? entry : entry?.querySelector('details') ?? null;
  while (element) {
    if (element instanceof HTMLDetailsElement) element.open = true;
    element = element.parentElement;
  }
  entry?.scrollIntoView();
}

export default function News() {
  const [range, setRange] = useState({ from: '', to: '' });
  const [anchorRequest, setAnchorRequest] = useState<{ id: string } | null>(null);
  const invalidRange = Boolean(range.from && range.to && range.from > range.to);
  const matchingArticles = filterNewsByDate(listedArticles, range.from, range.to);
  const years = groupNewsByDate(matchingArticles);
  const dayCount = years.reduce((sum, year) => sum + year.dayCount, 0);
  const filtering = Boolean(range.from || range.to);

  useEffect(() => {
    const openLinkedEntry = () => {
      const id = window.location.hash.slice(1);
      if (id === 'news-methodology') {
        setAnchorRequest({ id });
        return;
      }
      if (!/^news-\d{4}(?:-\d{2}){0,2}$/.test(id) ||
          !listedArticles.some(article => article.date.startsWith(id.slice(5)))) return;
      // Restore filtered-out entries before opening every enclosing disclosure.
      setRange({ from: '', to: '' });
      setAnchorRequest({ id });
    };
    openLinkedEntry();
    window.addEventListener('hashchange', openLinkedEntry);
    return () => window.removeEventListener('hashchange', openLinkedEntry);
  }, []);

  useEffect(() => {
    if (anchorRequest) revealNewsAnchor(anchorRequest.id);
  }, [anchorRequest]);

  return (
    <div className="news-page">
      <h1>News</h1>
      <NewsWorkflowNotice />

      <fieldset className="news-date-filter">
        <legend>News nach Datum filtern</legend>
        <div className="news-date-filter-controls">
          <label htmlFor="news-date-from">Von
            <input id="news-date-from" type="date" value={range.from}
              aria-invalid={invalidRange || undefined}
              aria-describedby={invalidRange ? 'news-date-error' : undefined}
              onChange={event => setRange({ ...range, from: event.target.value })} />
          </label>
          <label htmlFor="news-date-to">Bis
            <input id="news-date-to" type="date" value={range.to}
              aria-invalid={invalidRange || undefined}
              aria-describedby={invalidRange ? 'news-date-error' : undefined}
              onChange={event => setRange({ ...range, to: event.target.value })} />
          </label>
          <button type="button" disabled={!filtering} onClick={() => setRange({ from: '', to: '' })}>Filter zurücksetzen</button>
        </div>
        {invalidRange && <p id="news-date-error" role="alert">Das Startdatum muss vor oder am Enddatum liegen.</p>}
        <p className="news-filter-result" role="status" aria-live="polite" aria-atomic="true">
          {invalidRange ? 'Bitte korrigiere den Zeitraum.' : `${editionLabel(dayCount)} · ${articleLabel(matchingArticles.length)}${filtering ? ' im gewählten Zeitraum' : ' im Archiv'}`}
        </p>
      </fieldset>

      {listedArticles.length === 0 ? (
        <p>Noch keine News vorhanden.</p>
      ) : matchingArticles.length === 0 ? (
        !invalidRange && <p>Für diesen Zeitraum sind keine News vorhanden. Wähle einen anderen Zeitraum oder setze den Filter zurück.</p>
      ) : (
        <ul key={`${range.from}/${range.to}`} className="news-list news-archive">
          {years.map((year, yearIndex) => (
            <li key={year.year} className="news-year">
              <details id={`news-${year.year}`} className="content-disclosure news-period news-period--year" open={yearIndex === 0}>
                <summary>
                  <h2 className="news-period-title">{year.year}</h2>
                  <span className="news-period-count">{editionLabel(year.dayCount)} · {articleLabel(year.articleCount)}</span>
                </summary>
                <div className="news-period-content">
                  <ul className="news-list news-months">
                    {year.months.map((month, monthIndex) => (
                      <li key={month.month} className="news-month">
                        <details id={`news-${month.month}`} className="content-disclosure news-period news-period--month" open={yearIndex === 0 && monthIndex === 0}>
                          <summary>
                            <h3 className="news-period-title">{months[Number(month.month.slice(5)) - 1]} {year.year}</h3>
                            <span className="news-period-count">{editionLabel(month.days.length)} · {articleLabel(month.articleCount)}</span>
                          </summary>
                          <div className="news-period-content">
                            <ul className="news-list news-days">
                              {month.days.map(({ date, articles: dayArticles }) => (
                                <li key={date} id={`news-${date}`} className="news-item">
                                  <details className="content-disclosure">
                                    <summary>
                                      <span className="news-date">{date}</span>
                                      <span className="news-poc-label">{disclosure.label} · autonomer KI-Workflow</span>
                                      <h4 className="news-title">Täglicher Überblick: KI, Technologie, ERP, Nachhaltigkeit und Ethik</h4>
                                      <span className="disclosure-preview">{dayArticles.map(article => article.title).join(' · ')}</span>
                                      <span className="disclosure-hint" aria-hidden="true" />
                                    </summary>
                                    <div className="disclosure-content">
                                      {dayArticles.map(article => (
                                        <article key={article.id} className="news-teaser">
                                          <h5 className="news-entry-heading"><a href={article.path}>{article.number - (withdrawnCounts[date] ?? 0)}. {article.title}</a></h5>
                                          <p>{article.description}</p>
                                          <p className="news-poc-label" data-news-poc="teaser">{disclosure.label} · KI-Synthese · automatisch veröffentlicht</p>
                                          <NewsFactCheck check={article.factCheck} />
                                          <a href={article.path}>Vollständige Meldung und Quellen lesen →</a>
                                          <NewsShare article={article} />
                                        </article>
                                      ))}
                                    </div>
                                  </details>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </details>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      <section className="news-rss" aria-labelledby="news-rss-title">
        <h2 id="news-rss-title">News per RSS abonnieren</h2>
        <p>Neue Tagesausgaben mit vollständigen Texten und Quellen direkt in deinem RSS-Reader lesen. Der Feed wird bei jeder Veröffentlichung automatisch aktualisiert.</p>
        <a className="news-rss-button" href="/rss.xml" type="application/rss+xml">RSS-Feed öffnen ↗</a>
        <p className="news-rss-address">Feed-Adresse: <a href="/rss.xml">https://dangulea.at/rss.xml</a></p>
        <p>Zum Abonnieren die Feed-Adresse in einen RSS-Reader einfügen.</p>
      </section>
    </div>
  );
}
