import test from 'node:test';
import assert from 'node:assert/strict';
import { filterNewsByDate, groupNewsByDate } from '../src/utils/news-archive.ts';

const articles = [
  { id: 'a', date: '2025-12-31' }, { id: 'b', date: '2026-02-01' },
  { id: 'c', date: '2026-01-31' }, { id: 'd', date: '2026-02-01' },
  { id: 'e', date: '2026-02-03' },
];

test('empty archive has no calendar groups', () => {
  assert.deepEqual(groupNewsByDate([]), []);
});
test('calendar groups sort years, months and days descending without losing or reordering articles', () => {
  const before = structuredClone(articles);
  const years = groupNewsByDate(articles);
  assert.deepEqual(years.map(year => year.year), ['2026', '2025']);
  assert.deepEqual(years[0].months.map(month => month.month), ['2026-02', '2026-01']);
  assert.deepEqual(years[0].months[0].days.map(day => day.date), ['2026-02-03', '2026-02-01']);
  assert.deepEqual(years[0].months[0].days[1].articles.map(article => article.id), ['b', 'd']);
  assert.equal(years[0].dayCount, 3);
  assert.equal(years[0].articleCount, 4);
  assert.equal(years[0].months[0].articleCount, 3);
  assert.deepEqual(years.flatMap(year => year.months.flatMap(month => month.days.flatMap(day => day.articles))).map(article => article.id).sort(), ['a','b','c','d','e']);
  assert.deepEqual(articles, before);
});
test('date range includes both boundaries across months and years', () => {
  assert.deepEqual(filterNewsByDate(articles, '2025-12-31', '2026-01-31').map(article => article.id), ['a', 'c']);
});
test('single-day range returns every article on that date', () => {
  assert.deepEqual(filterNewsByDate(articles, '2026-02-01', '2026-02-01').map(article => article.id), ['b', 'd']);
});
test('either date boundary can be left empty and resetting restores all entries', () => {
  assert.equal(filterNewsByDate(articles, '2026-02-01').length, 3);
  assert.equal(filterNewsByDate(articles, '', '2026-01-31').length, 2);
  assert.deepEqual(filterNewsByDate(articles), articles);
});
test('reversed and unmatched ranges produce no misleading results', () => {
  assert.deepEqual(filterNewsByDate(articles, '2026-02-03', '2026-01-31'), []);
  assert.deepEqual(filterNewsByDate(articles, '2027-01-01'), []);
});
