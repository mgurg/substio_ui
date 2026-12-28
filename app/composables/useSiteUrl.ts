import { siteUrl } from '~/utils/seo'

/** Full address of the site, e.g. `https://subaro.pl`. */
export const useSiteUrl = (): string => siteUrl(useRuntimeConfig().public.baseDomain)
