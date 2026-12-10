type DatedArticle = { date: string };

type NewsDay<T> = { date: string; articles: T[] };
type NewsMonth<T> = { month: string; days: NewsDay<T>[]; articleCount: number };
type NewsYear<T> = { year: string; months: NewsMonth<T>[]; dayCount: number; articleCount: number };

export function filterNewsByDate<T extends DatedArticle>(articles: readonly T[], from = '', to = '') {
  return articles.filter(article => (!from || article.date >= from) && (!to || article.date <= to));
}

export function groupNewsByDate<T extends DatedArticle>(articles: readonly T[]): NewsYear<T>[] {
  const days = new Map<string, T[]>();
  for (const article of articles) {
    const entries = days.get(article.date) ?? [];
    entries.push(article);
    days.set(article.date, entries);
  }
  const years: NewsYear<T>[] = [];
  for (const date of [...days.keys()].sort().reverse()) {
    const yearKey = date.slice(0, 4), monthKey = date.slice(0, 7);
    let year = years.at(-1);
    if (!year || year.year !== yearKey) {
      year = { year: yearKey, months: [], dayCount: 0, articleCount: 0 };
      years.push(year);
    }
    let month = year.months.at(-1);
    if (!month || month.month !== monthKey) {
      month = { month: monthKey, days: [], articleCount: 0 };
      year.months.push(month);
    }
    const entries = days.get(date)!;
    month.days.push({ date, articles: entries });
    month.articleCount += entries.length;
    year.dayCount += 1;
    year.articleCount += entries.length;
  }
  return years;
}
