import test from 'node:test'
import assert from 'node:assert/strict'
import { rowsToObjects } from '../src/utils/skillRadar.ts'
import { OP_RANGES, opBatchGetUrl, toOpData } from '../src/utils/opListe.ts'

test('maps the six sheets of the internal OP list by header prefix', () => {
  const data = toOpData([
    rowsToObjects([['Feld', 'Wert'], ['Fassung', '0.2 (intern)'], ['Vollfassung', 'https://claude.ai/artifact/x'], ['Böse', 'javascript:alert(1)']]),
    rowsToObjects([['Nr', 'KPI', 'Definition', 'Messung', 'Zielwert', 'Priorität', 'Status'], ['1', 'Offene Nachprozesse', 'd', 'm', '0', 'hoch', 'Entwurf']]),
    rowsToObjects([['Position', 'GuV-Posten', 'Wirkung', 'Betrag pro Jahr', 'Annahme', 'Quelle']]),
    rowsToObjects([['Nr', 'Rechtsgrundlage', 'Pflicht oder Anknüpfung', 'Wo im Konzept', 'Quellen', 'Geprüft'], ['1', 'DSGVO Art. 13', 'Information', 'Calls', 'EUR-Lex | https://eur-lex.europa.eu/\nNur Titel', 'nein']]),
    rowsToObjects([['Datum', 'Prompt (Wortlaut)', 'Ergebnis', 'Teil'], ['17.12.2026', 'bitte veröffentlichen', 'veröffentlicht', 'Seite']]),
    rowsToObjects([['Nr', 'Punkt', 'Bezug', 'Status'], ['1', 'Vokabular', 'Festlegungen', 'offen'], ['', 'ohne Nummer entfällt', '', '']]),
  ])
  assert.deepEqual(data.info.map(i => [i.feld, i.url]), [['Fassung', null], ['Vollfassung', 'https://claude.ai/artifact/x'], ['Böse', null]])
  assert.deepEqual(data.kpis.map(k => [k.kpi, k.prioritaet]), [['Offene Nachprozesse', 'hoch']])
  assert.equal(data.roi.length, 0)
  assert.deepEqual(data.pflichten[0].quellen, [{ titel: 'EUR-Lex', url: 'https://eur-lex.europa.eu/' }, { titel: 'Nur Titel', url: null }])
  assert.equal(data.pflichten[0].geprueft, 'nein')
  assert.equal(data.prompts[0].prompt, 'bitte veröffentlichen')
  assert.deepEqual(data.offen.map(o => o.punkt), ['Vokabular'])
})

test('tolerates missing sheets', () => {
  const data = toOpData([])
  assert.deepEqual(data, { info: [], kpis: [], roi: [], pflichten: [], prompts: [], offen: [] })
})

test('requests every range read-only and formatted', () => {
  const url = new URL(opBatchGetUrl('abc'))
  assert.equal(url.pathname, '/v4/spreadsheets/abc/values:batchGet')
  assert.deepEqual(url.searchParams.getAll('ranges'), OP_RANGES)
  assert.equal(url.searchParams.get('valueRenderOption'), 'FORMATTED_VALUE')
})
