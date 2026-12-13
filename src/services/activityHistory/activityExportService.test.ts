import { describe, expect, it } from 'vitest'
import {
  activityExportService,
  buildCsvContent,
  sanitizeCsvCell,
} from './activityExportService'
import { ActivityScope } from '@/types/activityHistory'

const agentScope: ActivityScope = {
  role: 'AGENT',
  userId: 10,
  username: 'dealer1',
  dealerId: 5,
}

const userScope: ActivityScope = {
  role: 'USER',
  userId: 20,
  username: 'cutter1',
  dealerId: 5,
}

describe('activityExportService', () => {
  it('neutralizes CSV formula injection payloads (=, +, -, @, tab, CR)', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe('"\'=CMD|""/C calc""!A0"')
    expect(sanitizeCsvCell('+SUM(A1:A2)')).toBe('"\'+SUM(A1:A2)"')
    expect(sanitizeCsvCell('-1+1')).toBe('"\'-1+1"')
    expect(sanitizeCsvCell('@SUM(1,1)')).toBe('"\'@SUM(1,1)"')
    expect(sanitizeCsvCell('\tcmd')).toBe('"\'\tcmd"')
    expect(sanitizeCsvCell('safe text')).toBe('"safe text"')
    expect(sanitizeCsvCell(null)).toBe('')
  })

  it('prepends UTF-8 BOM and enforces 2000-row cap in buildCsvContent', () => {
    const rows = Array.from({ length: 2050 }, (_, i) => [i + 1, `user-${i + 1}`])
    const csv = buildCsvContent(['STT', 'Username'], rows)
    expect(csv.startsWith('\uFEFF')).toBe(true)
    const lines = csv.slice(1).split('\r\n')
    expect(lines.length).toBe(2001)
  })

  it('blocks AGENT and USER from Admin-only CSV exports', async () => {
    await expect(
      activityExportService.exportAuditV2ServerCsv(agentScope, {})
    ).rejects.toThrow(/FORBIDDEN_ROLE/)

    expect(() =>
      activityExportService.exportCutQuotaLedgerCsv(agentScope, [])
    ).toThrow(/FORBIDDEN_ROLE/)

    await expect(
      activityExportService.exportCutHistoryV2ServerCsv(userScope, {})
    ).rejects.toThrow(/FORBIDDEN_ROLE/)
  })
})
