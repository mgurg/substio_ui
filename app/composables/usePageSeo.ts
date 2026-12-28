import { jsonLd } from '~/utils/seo'

/** Title and description for search results and shared links, with optional structured data. */
export function usePageSeo(page: { title: string; description?: string; type?: 'website' | 'article'; schema?: object }) {
    useSeoMeta({
        title: page.title,
        description: page.description,
        ogTitle: page.title,
        ogDescription: page.description,
        ogType: page.type ?? 'website',
    })
    if (page.schema) {
        useHead({ script: [{ key: 'schema', type: 'application/ld+json', innerHTML: jsonLd(page.schema) }] })
    }
}
