import { describe, expect, it } from 'vitest'
import { articleSchema, canonicalUrl, jsonLd, siteUrl } from '../../app/utils/seo'

const BASE = 'https://subaro.pl'

describe('siteUrl', () => {
    it.each([['subaro.pl', 'https://subaro.pl'], [' subaro.pl ', 'https://subaro.pl'], [BASE, BASE], ['http://localhost:3000', 'http://localhost:3000'], ['', BASE]])('of "%s"', (domain, url) => {
        expect(siteUrl(domain)).toBe(url)
        expect(canonicalUrl(siteUrl(domain), '/blog')).toBe(`${url}/blog`)
    })
})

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
