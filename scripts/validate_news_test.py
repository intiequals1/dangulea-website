import importlib.util
import hashlib
import io
import json
import tempfile
from unittest.mock import patch
from pathlib import Path
import unittest

from PIL import Image
from PIL.PngImagePlugin import PngInfo


def module(filename):
    spec = importlib.util.spec_from_file_location(filename, Path(__file__).parent / filename)
    loaded = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loaded)
    return loaded


validator = module('validate-news.py')
renderer = module('render-news-images.py')


class ImagesTest(unittest.TestCase):
    def setUp(self):
        self.article = {'title': 'SAP & KI: Individuelle Artikelbilder mit Umlauten äöü', 'date': '2026-11-04', 'number': 1, 'description': 'Ein kurzer Überblick aus dem zugehörigen Beitrag.'}

    def test_both_formats_and_distinct_content(self):
        hashes = []
        for story, size in [(False, (1200, 630)), (True, (1080, 1920))]:
            for title in ['Eine erste Meldung', 'Eine zweite Meldung']:
                output = io.BytesIO()
                renderer.render({**self.article, 'title': title}, story).save(output, 'PNG')
                hashes.append(validator.check_image(output.getvalue(), size))
        self.assertEqual(len(set(hashes)), 4)

    def test_cubist_graphics_render_without_article_teaser(self):
        article = {'date': '2026-11-13', 'og': {
            'og_kategorie': 'SAP · SUCCESSFACTORS',
            'og_titel': 'SAP setzt Fristen für alte SuccessFactors-Anmeldewege',
            'og_icon': 'schloss',
            'og_alt': 'Karte mit Schloss und zwei Fristen.',
            'og_fakten': [
                {'datum': '13.11.2026', 'label': 'Benutzeranmeldung'},
                {'datum': 'November 2027', 'label': 'API-Aufrufe'},
            ],
        }}
        for story, size in [(False, (1200, 630)), (True, (1080, 1920))]:
            with self.subTest(story=story):
                image = renderer.render(article, story)
                self.assertEqual(image.size, size)
                output = io.BytesIO()
                image.save(output, 'PNG')
                validator.check_image(output.getvalue(), size)

    def test_rejects_bad_dimensions_corruption_and_empty_images(self):
        output = io.BytesIO()
        renderer.render(self.article).save(output, 'PNG')
        data = output.getvalue()
        with self.assertRaises(ValueError): validator.check_image(data, (1080, 1920))
        with self.assertRaises(Exception): validator.check_image(data[:100], (1200, 630))
        blank = io.BytesIO()
        Image.new('RGB', (1200, 630)).save(blank, 'PNG')
        with self.assertRaises(ValueError): validator.check_image(blank.getvalue(), (1200, 630))

    def test_long_titles_fit_and_unrenderable_titles_block_generation(self):
        for story in [False, True]:
            renderer.render({**self.article, 'title': ('Sehr lange Überschrift mit Umlauten äöü ' * 8)[:300]}, story)
        with self.assertRaises(ValueError):
            renderer.render({**self.article, 'title': 'Unzulässig lang ' * 500})

    def test_release_requires_current_poc_context_in_image_metadata(self):
        output = io.BytesIO()
        renderer.render(self.article).save(output, 'PNG')
        with self.assertRaises(ValueError): validator.check_image(output.getvalue(), (1200, 630), require_poc=True)
        info = PngInfo()
        info.add_text('news_poc', renderer.DISCLOSURE['label'])
        info.add_text('news_workflow', renderer.DISCLOSURE['summary'])
        current = io.BytesIO()
        renderer.render(self.article).save(current, 'PNG', pnginfo=info)
        validator.check_image(current.getvalue(), (1200, 630), require_poc=True)


class ImageCacheTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.cache = self.root / 'cache'
        self.article = {'title': 'Geprüfte Meldung mit Umlauten äöü', 'date': '2026-12-10',
                        'number': 1, 'description': 'Unveränderte Nachricht'}

    def write(self, article=None, story=False, fingerprint='renderer-v1'):
        output = self.root / 'dist' / ('story.png' if story else 'og.png')
        reused = renderer.write_image(article or self.article, story, output, self.cache, fingerprint)
        return reused, output.read_bytes()

    def test_cache_hit_preserves_exact_bytes_without_rendering_both_formats(self):
        for story in [False, True]:
            with self.subTest(story=story):
                original = renderer.render_png(self.article, story)
                reused, cold = self.write(story=story)
                self.assertFalse(reused)
                self.assertEqual(original, cold)
                with patch.object(renderer, 'render_png', side_effect=AssertionError('must reuse')):
                    reused, warm = self.write(story=story)
                self.assertTrue(reused)
                self.assertEqual(original, warm)
                validator.check_image(warm, (1080, 1920) if story else (1200, 630), require_poc=True)

    def test_changed_article_renderer_and_disclosure_do_not_reuse_stale_image(self):
        self.write()
        for changes in [{'title': 'Andere Nachricht'}, {'date': '2026-12-11'}]:
            with self.subTest(changes=changes):
                self.assertFalse(self.write(article={**self.article, **changes})[0])
        self.assertFalse(self.write(fingerprint='renderer-v2')[0])
        with patch.object(renderer, 'DISCLOSURE', {**renderer.DISCLOSURE, 'label': 'Geänderter PoC-Hinweis'}):
            reused, data = self.write()
            self.assertFalse(reused)
            with Image.open(io.BytesIO(data)) as image:
                self.assertEqual(image.info['news_poc'], 'Geänderter PoC-Hinweis')

    def test_corrupted_missing_or_misbound_cache_is_regenerated(self):
        _, original = self.write()
        key = renderer.image_cache_key(self.article, False, 'renderer-v1')
        png, metadata = self.cache / f'{key}.png', self.cache / f'{key}.json'
        cases = ['truncated', 'missing', 'wrong-key', 'bad-json', 'invalid-png']
        for case in cases:
            with self.subTest(case=case):
                self.write()
                if case == 'truncated': png.write_bytes(original[:100])
                elif case == 'missing': png.unlink()
                elif case == 'wrong-key': metadata.write_text(json.dumps({'key': 'other', 'sha256': hashlib.sha256(original).hexdigest()}))
                elif case == 'bad-json': metadata.write_text('{')
                elif case == 'invalid-png':
                    # Even a matching checksum is insufficient: decode the PNG.
                    png.write_bytes(b'not a PNG')
                    metadata.write_text(json.dumps({'key': key, 'sha256': hashlib.sha256(png.read_bytes()).hexdigest()}))
                reused, result = self.write()
                self.assertFalse(reused)
                self.assertEqual(result, original)

    def test_cache_is_optional_but_rendering_failure_still_blocks(self):
        output = self.root / 'output.png'
        self.assertFalse(renderer.write_image(self.article, False, output, None, 'v1'))
        validator.check_image(output.read_bytes(), (1200, 630), require_poc=True)
        blocked_cache = self.root / 'not-a-directory'
        blocked_cache.write_text('occupied')
        self.assertFalse(renderer.write_image(self.article, False, output, blocked_cache, 'v1'))
        with patch.object(renderer, 'render_png', side_effect=ValueError('title does not fit')):
            with self.assertRaisesRegex(ValueError, 'title does not fit'):
                renderer.write_image(self.article, False, output, None, 'v1')

    def test_drawing_inputs_and_runtime_invalidate_fingerprint(self):
        files = ['scripts/render-news-images.py', 'scripts/requirements-news.txt',
                 'scripts/assets/news-cubist.jpg', 'src/content/news-disclosure.json',
                 'scripts/fonts/DejaVuSans.ttf', 'scripts/fonts/DejaVuSans-Bold.ttf']
        for name in files:
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(b'original')
        original = renderer.renderer_fingerprint(self.root)
        for name in files:
            path = self.root / name
            path.write_bytes(b'changed')
            self.assertNotEqual(original, renderer.renderer_fingerprint(self.root), name)
            path.write_bytes(b'original')
        with patch.object(renderer, 'pillow_version', 'different-version'):
            self.assertNotEqual(original, renderer.renderer_fingerprint(self.root))
        with patch.object(renderer.platform, 'python_version', return_value='different-version'):
            self.assertNotEqual(original, renderer.renderer_fingerprint(self.root))


if __name__ == '__main__':
    unittest.main()
