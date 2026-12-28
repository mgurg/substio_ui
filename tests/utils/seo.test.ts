import { describe, expect, it } from 'vitest'
import { articleSchema, canonicalUrl, jsonLd } from '../../app/utils/seo'

const BASE = 'https://subaro.pl'

describe('canonicalUrl', () => {
    it.each([['/', 'https://subaro.pl/'], ['/blog/', 'https://subaro.pl/blog'], ['/asystent', 'https://subaro.pl/asystent']])('of %s', (path, url) => {
        expect(canonicalUrl(BASE, path)).toBe(url)
        expect(canonicalUrl(`${BASE}/`, path)).toBe(url)
    })

    it.each([`/asystent/lbv1_${'a'.repeat(64)}`, '/asystent/start', '/manage/uuid/token', '/raw', '/raw/add'])('is not given for the private page %s', (path) => {
        expect(canonicalUrl(BASE, path)).toBeNull()
    })
})

describe('jsonLd', () => {
    it('cannot close the script element', () => {
        const json = jsonLd(articleSchema(BASE, { path: '/blog/x', title: '</script><b>' }))

        expect(json).not.toContain('<')
        expect(JSON.parse(json)).toMatchObject({ headline: '</script><b>', mainEntityOfPage: 'https://subaro.pl/blog/x' })
    })
})
