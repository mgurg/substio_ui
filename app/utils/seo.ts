/** Search engines and AI assistants: canonical addresses and structured data (schema.org). */

export const SITE_NAME = 'Subaro'
export const DEFAULT_DESCRIPTION = 'Publikuj ogłoszenia o substytucjach procesowych i znajdź zastępstwo w minutę – szybko i wygodnie.'

const CONTACT_EMAIL = 'info@subaro.pl'
/** Pages not for search engines; the address of some of them is a credential, so it must not be repeated in the page. */
const PRIVATE_PAGES = [/^\/manage(\/|$)/, /^\/raw(\/|$)/, /^\/dev(\/|$)/, /^\/asystent\/.+/]

/** Address of the site from NUXT_PUBLIC_DOMAIN, which may come without a scheme (`subaro.pl`). */
export function siteUrl(domain: string): string {
    const value = domain.trim()
    return /^https?:\/\//i.test(value) ? value : `https://${value || 'subaro.pl'}`
}

/** `https://subaro.pl/blog` for a public page, whatever the query or trailing slash; null for a private one. */
export function canonicalUrl(baseUrl: string, path: string): string | null {
    if (PRIVATE_PAGES.some((page) => page.test(path))) return null
    return new URL(path.replace(/\/+$/, '') || '/', baseUrl).toString()
}

const organization = (baseUrl: string) => ({
    '@type': 'Organization',
    '@id': `${new URL('/', baseUrl)}#organization`,
    name: SITE_NAME,
    url: new URL('/', baseUrl).toString(),
    logo: new URL('/logo.png', baseUrl).toString(),
    email: CONTACT_EMAIL,
})

export function siteSchema(baseUrl: string): object {
    return {
        '@context': 'https://schema.org',
        '@graph': [
            organization(baseUrl),
            {
                '@type': 'WebSite',
                name: SITE_NAME,
                url: new URL('/', baseUrl).toString(),
                description: DEFAULT_DESCRIPTION,
                inLanguage: 'pl',
                publisher: { '@id': `${new URL('/', baseUrl)}#organization` },
            },
        ],
    }
}

export function assistantSchema(baseUrl: string, description: string): object {
    return {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'subaro MCP',
        description,
        url: new URL('/asystent', baseUrl).toString(),
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        inLanguage: 'pl',
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'PLN' },
        publisher: organization(baseUrl),
    }
}

export function articleSchema(baseUrl: string, post: { path: string; title: string; description?: string; date?: string }): object {
    return {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        inLanguage: 'pl',
        mainEntityOfPage: new URL(post.path, baseUrl).toString(),
        author: organization(baseUrl),
        publisher: organization(baseUrl),
    }
}

/** JSON for a <script>: "<" is escaped, so no text can close the element. */
export function jsonLd(schema: object): string {
    return JSON.stringify(schema).replace(/</g, '\\u003c')
}
