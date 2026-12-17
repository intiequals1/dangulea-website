// Hilfsfunktionen für den Reiter „OP-Liste 0.2“ im internen Bereich (/intern).
// Die Daten liegen nicht im Repository, sondern im privaten Google Sheet „OP-Liste Konzeptskizze 0.2 – intern“.
// Gelesen wird wie beim Skill-Radar nach der Anmeldung mit dem OAuth-Token der angemeldeten Person
// (Bereich spreadsheets.readonly); ohne Leserecht auf das Sheet liefert die Sheets-API nichts.
import { pick, safeUrl, type Row } from './skillRadar.ts'
import { parseQuellen, type QuellenLink } from './rechtsUpdate.ts'

export const OP_RANGES = ['Info!A1:B30', 'KPIs!A1:G200', 'ROI!A1:F200', 'Pflichten!A1:F200', 'Prompts!A1:D500', 'Offen!A1:D200']

export type OpInfo = { feld: string; wert: string; url: string | null }
export type OpKpi = { nr: string; kpi: string; definition: string; messung: string; zielwert: string; prioritaet: string; status: string }
export type OpRoi = { position: string; posten: string; wirkung: string; betrag: string; annahme: string; quelle: string }
export type OpPflicht = { nr: string; grundlage: string; pflicht: string; wo: string; quellen: QuellenLink[]; geprueft: string }
export type OpPrompt = { datum: string; prompt: string; ergebnis: string; teil: string }
export type OpOffen = { nr: string; punkt: string; bezug: string; status: string }

export type OpData = { info: OpInfo[]; kpis: OpKpi[]; roi: OpRoi[]; pflichten: OpPflicht[]; prompts: OpPrompt[]; offen: OpOffen[] }

export function toOpData(sheets: Row[][]): OpData {
  const [info = [], kpis = [], roi = [], pflichten = [], prompts = [], offen = []] = sheets
  return {
    info: info.map(r => {
      const wert = pick(r, 'Wert')
      return { feld: pick(r, 'Feld'), wert, url: safeUrl(wert) }
    }),
    kpis: kpis.map(r => ({
      nr: pick(r, 'Nr'), kpi: pick(r, 'KPI'), definition: pick(r, 'Definition'), messung: pick(r, 'Messung'),
      zielwert: pick(r, 'Zielwert'), prioritaet: pick(r, 'Priorit'), status: pick(r, 'Status'),
    })),
    roi: roi.map(r => ({
      position: pick(r, 'Position'), posten: pick(r, 'GuV'), wirkung: pick(r, 'Wirkung'), betrag: pick(r, 'Betrag'),
      annahme: pick(r, 'Annahme'), quelle: pick(r, 'Quelle'),
    })),
    pflichten: pflichten.map(r => ({
      nr: pick(r, 'Nr'), grundlage: pick(r, 'Rechtsgrundlage'), pflicht: pick(r, 'Pflicht'), wo: pick(r, 'Wo'),
      quellen: parseQuellen(pick(r, 'Quellen')), geprueft: pick(r, 'Geprüft'),
    })),
    prompts: prompts.map(r => ({ datum: pick(r, 'Datum'), prompt: pick(r, 'Prompt'), ergebnis: pick(r, 'Ergebnis'), teil: pick(r, 'Teil') })),
    offen: offen.map(r => ({ nr: pick(r, 'Nr'), punkt: pick(r, 'Punkt'), bezug: pick(r, 'Bezug'), status: pick(r, 'Status') })),
  }
}

export function opBatchGetUrl(sheetId: string): string {
  const params = new URLSearchParams({ valueRenderOption: 'FORMATTED_VALUE' })
  for (const r of OP_RANGES) params.append('ranges', r)
  return `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchGet?${params}`
}
