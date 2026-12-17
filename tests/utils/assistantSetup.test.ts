import { describe, expect, it } from 'vitest'
import type { ActivityPage } from '../../app/utils/agentActivity'
import { STEPS, connectorUrl, hasNewActivity, newestEventAt, tryUrl } from '../../app/utils/assistantSetup'

const key = `lb1_${'a'.repeat(64)}_${'b'.repeat(32)}`
const page = (...at: string[]): ActivityPage => ({
    summary: null,
    events: at.map((time) => ({ at: time, tool: 'get_article', action: 'reading', outcome: 'ok' })),
    next_before: null,
})

describe('connectorUrl', () => {
    it('adds the key to the MCP endpoint', () => {
        expect(connectorUrl('https://ai.subaro.pl/mcp/', key)).toBe(`https://ai.subaro.pl/mcp/?key=${key}`)
    })
})

describe('tryUrl', () => {
    it('opens a new chat with the question encoded', () => {
        expect(tryUrl('claude', 'Co mówi art. 29?')).toBe('https://claude.ai/new?q=Co+m%C3%B3wi+art.+29%3F')
        expect(tryUrl('chatgpt', 'a&b')).toBe('https://chatgpt.com/?q=a%26b')
    })
})

describe('hasNewActivity', () => {
    it('is false while there is no activity at all', () => {
        expect(hasNewActivity(page(), null)).toBe(false)
        expect(hasNewActivity(null, null)).toBe(false)
    })

    it('is true for the first call of a new key', () => {
        expect(hasNewActivity(page('2026-12-11T10:00:00.000+00:00'), null)).toBe(true)
    })

    it('ignores the activity of a returning user from before "Wypróbuj"', () => {
        const old = page('2026-12-01T10:00:00.000+00:00')
        const baseline = newestEventAt(old)
        expect(hasNewActivity(old, baseline)).toBe(false)
        expect(hasNewActivity(page('2026-12-11T10:00:00.000+00:00', '2026-12-01T10:00:00.000+00:00'), baseline)).toBe(true)
    })
})

describe('STEPS', () => {
    it('ask to paste the address on the way', () => {
        for (const steps of Object.values(STEPS)) {
            expect(steps.some((step) => step.copy === 'url')).toBe(true)
        }
    })
})
