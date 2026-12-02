import { expect, type Page } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'

export type Result = 'PASS' | 'FAIL' | 'SKIPPED-MANUAL'
export type EvidenceRow = {
  module: string
  step: string
  screenshot: string
  expected: string
  actual: string
  result: Result
  notes: string
}

export const evidenceRoot = path.resolve(process.env.EVIDENCE_ROOT ?? 'std-evidence-web')
const screenshotsRoot = path.join(evidenceRoot, 'screenshots')
const rows: EvidenceRow[] = []

export async function ensureEvidenceDirs() {
  await Promise.all([
    fs.mkdir(screenshotsRoot, { recursive: true }),
    fs.mkdir(path.join(evidenceRoot, 'logs'), { recursive: true }),
  ])
}

function safeName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
}

export async function shot(page: Page, module: string, step: string, description: string) {
  await page.waitForLoadState('domcontentloaded').catch(() => undefined)
  const file = `${module}_s${step}_${safeName(description)}.png`
  await page.screenshot({
    path: path.join(screenshotsRoot, file),
    fullPage: true,
    mask: [page.locator('input[type="password"]')],
  })
  return file
}

export async function recordStep(
  page: Page,
  module: string,
  step: string,
  description: string,
  expected: string,
  action: () => Promise<void>,
  notes = '',
) {
  let actual = ''
  let result: Result = 'PASS'
  try {
    await action()
    actual = (await page.locator('body').innerText()).slice(0, 1000)
  } catch (error) {
    result = 'FAIL'
    actual = error instanceof Error ? error.message : String(error)
    notes = `${notes}${notes ? ' ' : ''}Trace retained on failure.`
  }
  const screenshot = await shot(page, module, step, description)
  rows.push({ module, step, screenshot, expected, actual, result, notes })
  if (result === 'FAIL') throw new Error(`${module} step ${step} failed: ${actual}`)
}

export function recordSkipped(module: string, step: string, description: string, expected: string, notes: string) {
  rows.push({ module, step, screenshot: '', expected, actual: 'Not executed', result: 'SKIPPED-MANUAL', notes })
}

export async function writeReports() {
  const manifest = [
    '# Web STD Evidence Manifest',
    '',
    '| Module | Step | Screenshot file | Expected | Actual (what the page really showed) | Result | Notes |',
    '|---|---:|---|---|---|---|---|',
    ...rows.map((row) => `| ${row.module} | ${row.step} | ${row.screenshot || '—'} | ${escapeCell(row.expected)} | ${escapeCell(row.actual)} | ${row.result} | ${escapeCell(row.notes)} |`),
    '',
  ].join('\n')
  const incidents = rows.filter((row) => row.result === 'FAIL').map((row) =>
    `## ${row.module} step ${row.step}\n\n- What happened: ${row.actual}\n- Expected: ${row.expected}\n- Screenshot: ${row.screenshot || 'none'}\n- Notes: ${row.notes}\n`).join('\n')
  const manual = rows.filter((row) => row.result === 'SKIPPED-MANUAL').map((row) =>
    `## ${row.module} step ${row.step}\n\n- Instructions: ${row.notes}\n- Screenshot to add afterwards: ${row.screenshot || `${row.module}_s${row.step}_${safeName(row.expected)}.png`}\n`).join('\n')
  await Promise.all([
    fs.writeFile(path.join(evidenceRoot, 'manifest.md'), manifest),
    fs.writeFile(path.join(evidenceRoot, 'incidents.md'), `# Incidents\n\n${incidents || 'No failures recorded.'}\n`),
    fs.writeFile(path.join(evidenceRoot, 'manual-todo.md'), `# Manual Todo\n\n${manual || 'No manual follow-up recorded.'}\n`),
  ])
}

function escapeCell(value: string) {
  return value.replaceAll('|', '\\|').replaceAll('\n', ' ')
}

export async function assertNoPasswordContent(page: Page) {
  const password = process.env.PRIMARY_ADMIN_PASSWORD
  if (password) await expect(page.locator('body')).not.toContainText(password)
}
