"""Validate the actual deployment artifact or every live article, without JS."""
import argparse
import hashlib
import io
import json
import time
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://dangulea.at'
DISCLOSURE = json.loads((ROOT / 'src/content/news-disclosure.json').read_text())


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.meta, self.canonicals, self.links, self.shares, self.story_shares, self.ld = {}, [], [], [], [], []
        self.title, self.h1, self.text = [], [], []
        self.factchecks = []
        self.pocs = []
        self.in_head = self.in_title = self.in_h1 = self.in_ld = False
        self.ld_text = ''
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'head': self.in_head = True
        if tag == 'title': self.in_title = True
        if tag == 'h1': self.in_h1 = True
        if 'data-factcheck' in attrs: self.factchecks.append(attrs['data-factcheck'])
        if 'data-news-poc' in attrs: self.pocs.append(attrs['data-news-poc'])
        if not self.in_head and tag in ['p', 'div', 'article', 'h1', 'h2', 'h3', 'section', 'li']:
            self.text.append('\n')
        if tag == 'meta' and self.in_head:
            key = attrs.get('property') or attrs.get('name')
            self.meta.setdefault(key, []).append(attrs.get('content'))
        if tag == 'link' and attrs.get('rel') == 'canonical' and self.in_head:
            self.canonicals.append(attrs.get('href'))
        if tag == 'a': self.links.append(attrs)
        if tag == 'button' and 'data-share-url' in attrs: self.shares.append(attrs['data-share-url'])
        if tag == 'button' and 'data-story-image' in attrs:
            self.story_shares.append((attrs['data-story-image'], attrs.get('data-story-url')))
        if tag == 'script' and attrs.get('type') == 'application/ld+json' and self.in_head:
            self.in_ld, self.ld_text = True, ''

    def handle_endtag(self, tag):
        if tag == 'head': self.in_head = False
        if tag == 'title': self.in_title = False
        if tag == 'h1': self.in_h1 = False
        if tag == 'script' and self.in_ld:
            self.ld.append(json.loads(self.ld_text))
            self.in_ld = False

    def handle_data(self, data):
        if self.in_title: self.title.append(data)
        if self.in_h1: self.h1.append(data)
        if self.in_ld: self.ld_text += data
        if not self.in_head: self.text.append(data)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_page(html, article):
    page = Page(html)
    require(''.join(page.title) == f'{article["shareTitle"]} · Claudiu Dangulea', 'HTML-Titel falsch')
    require(''.join(page.h1) == article['title'], 'Artikelüberschrift fehlt/falsch')
    require(page.canonicals == [article['url']], 'Canonical fehlt, doppelt oder falsch')
    metadata = {
        'description': article['shareDescription'], 'og:type': 'article', 'og:title': article['shareTitle'],
        'og:description': article['shareDescription'], 'og:url': article['url'],
        'og:image': SITE + article['ogImage'], 'og:image:secure_url': SITE + article['ogImage'],
        'og:image:width': '1200', 'og:image:height': '630', 'og:image:type': 'image/png',
        'og:image:alt': article.get('og', {}).get('og_alt', article['title']), 'og:locale': 'de_AT',
        'article:published_time': article['date'], 'twitter:card': 'summary_large_image',
        'twitter:title': article['shareTitle'], 'twitter:description': article['shareDescription'],
        'twitter:image': SITE + article['ogImage'],
    }
    for key, value in metadata.items():
        require(page.meta.get(key) == [value], f'Metadatum fehlt, doppelt oder falsch: {key}')
    require(not any('noindex' in (value or '').lower() for value in page.meta.get('robots', [])), 'Artikel ist noindex')
    require(page.shares == [article['url']], 'Share-Button fehlt oder teilt falsche URL')
    for host, path, parameter in [('www.linkedin.com', '/sharing/share-offsite/', 'url'), ('www.facebook.com', '/sharer/sharer.php', 'u')]:
        matches = [link for link in page.links if urlsplit(link.get('href', '')).netloc == host]
        require(len(matches) == 1, f'Teilen-Link fehlt/doppelt: {host}')
        target = urlsplit(matches[0]['href'])
        require(target.scheme == 'https' and target.path == path and parse_qs(target.query).get(parameter) == [article['url']], f'Falsche Share-URL: {host}')
    require(page.story_shares == [(article['storyImage'], article['url'])], 'Story-Teilen-Button oder Bild-/Link-Zuordnung fehlt/falsch')
    require(len(page.ld) == 1, 'NewsArticle JSON-LD fehlt/doppelt')
    ld = page.ld[0]
    for key, value in {'@type': 'NewsArticle', 'headline': article['title'], 'description': article['shareDescription'], 'url': article['url'], 'mainEntityOfPage': article['url'], 'datePublished': article['date'], 'image': [SITE + article['ogImage']]}.items():
        require(ld.get(key) == value, f'Falsches JSON-LD: {key}')
    text = ' '.join(''.join(page.text).split())
    require('Diese Website ist noch im Aufbau.' in text, 'Hinweis zum Entwicklungsstand fehlt')
    require('Arbeitsweise und KI-Einsatz' in text, 'Transparenzhinweis zur Arbeitsweise fehlt')
    require(sorted(page.pocs) == ['autonomous', 'persistent'], 'PoC-Hinweis fehlt: Artikel oder dauerhafte Kennzeichnung')
    for value in ['title', 'summary', 'review', 'limits']:
        require(DISCLOSURE[value] in text, f'PoC-Erklärung fehlt: {value}')
    require(article['shareDescription'].startswith(DISCLOSURE['socialPrefix']), 'PoC-Kennzeichnung in Metadaten fehlt')
    require(page.factchecks == [article['factCheck']['status']], 'Faktencheck-Status fehlt/falsch')
    if article['factCheck']['status'] == 'unreviewed':
        require('noch kein zweistufiger Faktencheck dokumentiert' in text, 'Ungeprüfter Beitrag irreführend gekennzeichnet')
    else:
        require('Quellenabgleich und Gegenprüfung dokumentiert.' in text, 'Dokumentierter Prüfstatus fehlt')
    for limitation in article['factCheck']['limitations']:
        require(' '.join(limitation.split()) in text, 'Quellenvorbehalt fehlt in der öffentlichen Darstellung')
    require('Quellenaussagen:' in text, 'Neutrale Quellenkennzeichnung fehlt')
    require('Transparenz zur KI-Unterstützung:' in text, 'KI-Hinweis fehlt')
    # Ensure the full body and source URLs are present, not only a generic shell.
    for line in article['text'].splitlines():
        visible_line = line.replace('Fakten:', 'Quellenaussagen:', 1) if line.startswith('Fakten:') else line
        require(' '.join(visible_line.split()) in text, 'Artikeltext/Quellen fehlen im statischen HTML')
    return page


def check_image(data, expected_size, require_poc=False):
    require(len(data) < 5_000_000, 'Bild überschreitet 5 MB')
    with Image.open(io.BytesIO(data)) as image:
        require(image.format == 'PNG' and image.size == expected_size, f'Bildformat/-größe falsch: {image.format} {image.size}')
        if require_poc:
            require(image.info.get('news_poc') == DISCLOSURE['label'] and image.info.get('news_workflow') == DISCLOSURE['summary'], 'PoC-Kennzeichnung im PNG fehlt/falsch')
        image.verify()
    with Image.open(io.BytesIO(data)) as image:
        image.load()  # verify alone does not decode all pixel data
        require(any(low != high for low, high in image.convert('RGB').getextrema()), 'Leeres/einfarbiges Bild')
    return hashlib.sha256(data).hexdigest()


def open_with_retry(request, attempts=5):
    """GitHub Pages liefert direkt nach einem Deploy vereinzelt 5xx/429; nur diese Fälle werden wiederholt."""
    for attempt in range(attempts):
        try:
            return urlopen(request, timeout=45)
        except HTTPError as error:
            if error.code < 500 and error.code != 429 or attempt == attempts - 1:
                raise
        except (URLError, TimeoutError):
            if attempt == attempts - 1:
                raise
        time.sleep(5 * 2 ** attempt)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base-url', help='Validate HTTP responses instead of local dist files')
    args = parser.parse_args()
    expected = json.loads((ROOT / 'src/generated/news-articles.json').read_text())
    archive = json.loads((ROOT / 'data/news-archive.json').read_text())['articles']
    require(len(expected) == len(archive) > 0, 'Manifest/Archiv-Anzahl falsch')
    for actual, original in zip(expected, archive):
        require(all(actual.get(key) == value for key, value in original.items()), 'Manifest widerspricht Archiv')
    ids, urls, images = set(), set(), set()
    for article in expected:
        require(article['id'] not in ids and article['url'] not in urls, 'Doppelte ID/URL')
        ids.add(article['id']); urls.add(article['url'])
        require(article['path'] == f'/news/{article["date"]}/{article["number"]}/', 'Ungültiger Artikelpfad')
        require(article['url'] == SITE + article['path'], 'Ungültige Artikel-URL')
        for key in ['ogImage', 'storyImage']:
            path = article[key]
            require(path.startswith('/news-media/') and '..' not in path and path.endswith('.png') and path not in images, 'Ungültiger/doppelter Bildpfad')
            images.add(path)

    def read(path, kind):
        if args.base_url:
            target = args.base_url.rstrip('/') + path
            request = Request(target, headers={'User-Agent': 'Dangulea-News-Validator/1.0', 'Cache-Control': 'no-cache'})
            with open_with_retry(request) as response:
                require(response.status == 200, f'HTTP {response.status}: {target}')
                require(response.url == target, f'Unerwartete Weiterleitung: {response.url}')
                allowed_types = ['application/xml', 'text/xml', 'application/rss+xml'] if kind == 'application/xml' else [kind]
                require(response.headers.get_content_type() in allowed_types, f'Falscher Content-Type: {target}')
                require('noindex' not in response.headers.get('X-Robots-Tag', '').lower(), 'HTTP noindex')
                return response.read()
        file = ROOT / 'dist' / path.lstrip('/')
        if path.endswith('/'): file = file / 'index.html'
        return file.read_bytes()

    manifest = json.loads(read('/news-manifest.json', 'application/json'))
    require(manifest == expected, 'Veröffentlichtes Manifest gehört nicht zum geprüften Build')
    for route in ['/', '/person', '/projekte', '/news', '/aktuelle-themen', '/ressourcen', '/impressum']:
        path = route if args.base_url or route == '/' else route + '.html'
        html = read(path, 'text/html').decode()
        require('Diese Website ist noch im Aufbau.' in html, f'Aufbauhinweis fehlt auf {route}')
        require('href="/impressum#arbeitsweise"' in html and 'Arbeitsweise und KI-Einsatz' in html, f'Transparenzhinweis zur Arbeitsweise fehlt auf {route}')
        if route == '/impressum':
            require('id="arbeitsweise"' in html, 'Ziel des Transparenzhinweises fehlt im Impressum')
    # Check the resource itself, not just the news manifest or successful deployment.
    methods_path = '/ressourcen/ki-methoden.html'
    methods = Page(read(methods_path, 'text/html').decode())
    methods_text = ' '.join(''.join(methods.text).split())
    require(''.join(methods.h1) == 'KI-Methoden im Arbeitsalltag', 'KI-Methoden: Seitenüberschrift fehlt/falsch')
    require('Vollständig KI-generiert · ChatGPT (OpenAI)' in methods_text,
            'KI-Methoden: sichtbare KI-Kennzeichnung fehlt oder veraltete Seite ausgeliefert')
    require('KI-unterstützt erstellt' not in methods_text, 'KI-Methoden: alte Kennzeichnung vorhanden')
    resources = Page(read('/ressourcen' if args.base_url else '/ressourcen.html', 'text/html').decode())
    require(any(link.get('href') == methods_path for link in resources.links), 'KI-Methoden: Link in Ressourcenübersicht fehlt')
    print(f'KI-METHODEN VALIDIERUNG OK: Kennzeichnung und Ressourcenlink. Quelle: {args.base_url or "dist"}')

    withdrawn_counts = json.loads((ROOT / 'data/news-withdrawn-editions.json').read_text())
    withdrawn_ids = {f'{date}-{number}' for date, count in withdrawn_counts.items()
                     for number in range(1, count + 1)}
    require(withdrawn_ids <= ids, 'Zurückgezogene Meldung fehlt im Archiv')
    listed = [article for article in expected if article['id'] not in withdrawn_ids]
    overview = Page(read('/news.html' if not args.base_url else '/news', 'text/html').decode())
    require(overview.pocs.count('autonomous') == 1 and overview.pocs.count('persistent') == 1 and overview.pocs.count('teaser') == len(listed), 'PoC-Kennzeichnung in News-Übersicht fehlt')
    overview_links = {link.get('href') for link in overview.links}
    for article in expected:
        if article['id'] in withdrawn_ids:
            require(article['path'] not in overview_links and article['url'] not in overview.shares,
                    f'Zurückgezogener Artikel in Übersicht: {article["id"]}')
        else:
            require(article['path'] in overview_links and article['url'] in overview.shares,
                    f'Artikel fehlt in Übersicht: {article["id"]}')
    sitemap = ET.fromstring(read('/sitemap.xml', 'application/xml'))
    locations = [element.text for element in sitemap.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    require(all(locations.count(url) == 1 for url in urls), 'Artikel in Sitemap fehlt/doppelt')
    rss = ET.fromstring(read('/rss.xml', 'application/xml'))
    require(DISCLOSURE['summary'] in rss.findtext('./channel/description', ''), 'PoC-Erklärung im RSS-Kanal fehlt')
    editions = json.loads((ROOT / 'public/news-updates.json').read_text())
    rss_items = rss.findall('./channel/item')
    rss_guids = [item.findtext('guid') for item in rss_items]
    def edition_guid(date):
        count = withdrawn_counts.get(date, 0)
        return f'{SITE}/news/{date}/{count + 1}/' if count else f'{SITE}/news#news-{date}'

    expected_guids = {edition_guid(edition['date']) for edition in editions}
    require(len(rss_guids) == len(expected_guids) and set(rss_guids) == expected_guids,
            'Falsche Ausgaben im RSS-Feed')
    for item in rss_items:
        require(item.findtext('title', '').startswith(DISCLOSURE['label']), 'PoC-Kennzeichnung im RSS-Titel fehlt')
        require(DISCLOSURE['summary'] in item.findtext('description', ''), 'PoC-Erklärung in RSS-Ausgabe fehlt')

    def check(article):
        try:
            page = check_page(read(article['path'], 'text/html').decode(), article)
            withdrawal_notice = 'Diese Ausgabe wurde wegen der Themenauswahl'
            require((withdrawal_notice in ''.join(page.text)) == (article['id'] in withdrawn_ids),
                    'Redaktioneller Rückzugshinweis fehlt oder erscheint bei aktiver Ausgabe')
            og = check_image(read(article['ogImage'], 'image/png'), (1200, 630), require_poc=True)
            story = check_image(read(article['storyImage'], 'image/png'), (1080, 1920), require_poc=True)
            return og, story
        except Exception as error:
            raise ValueError(f'{article["id"]}: {error}') from error

    with ThreadPoolExecutor(max_workers=6 if args.base_url else 4) as pool:
        hashes = list(pool.map(check, expected))
    require(len({pair[0] for pair in hashes}) == len(expected), 'OG-Bilder sind nicht individuell')
    require(len({pair[1] for pair in hashes}) == len(expected), 'Story-Bilder sind nicht individuell')
    print(f'NEWS VALIDIERUNG OK: {len(expected)} Artikel, {len(expected) * 2} individuelle PNGs, Metadaten, Share-Links, Sitemap, Archiv. Quelle: {args.base_url or "dist"}')


if __name__ == '__main__':
    main()
