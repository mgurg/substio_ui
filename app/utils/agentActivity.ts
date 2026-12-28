/**
 * "Co robi Twój asystent": plain Polish sentences from the events of LB's GET /api/activity.
 *
 * LB returns structured events (tool, outcome, citation, act, reason codes); the wording
 * lives here, so it can change without a new LB release.
 */

export const ACTIVITY_PATH = "/asystent"

export interface ActRef {
    eli: string
    name?: string
}

export interface CitationProblem {
    citation?: string
    reason?: string
}

export interface JudgmentRef {
    case_numbers?: string[]
    court_type?: string
    date?: string
}

export interface ActivityEvent {
    at: string
    tool: string
    action: "citation" | "search" | "reading" | "case_law"
    outcome: "ok" | "not_found" | "problems" | "error"
    citation?: string
    date?: string
    query?: string
    case_number?: string
    reason?: string
    act?: ActRef
    within?: ActRef
    unit?: string
    units?: string[]
    count?: number
    checked?: number
    problems?: CitationProblem[]
    truncated?: boolean
    outdated?: boolean
    top?: { unit?: string; act?: ActRef }
    first?: JudgmentRef
    judgment?: JudgmentRef
}

export interface ActivitySummary {
    since: string | null
    calls: number
    searches: number
    citations_checked: number
    citation_problems: number
    texts_read: number
    case_law: number
}

export interface ActivityPage {
    summary: ActivitySummary | null
    events: ActivityEvent[]
    next_before: string | null
}

export type Tone = "success" | "warning" | "error" | "neutral"

export interface EventView {
    icon: string
    title: string
    detail?: string
    items: string[]
    tone: Tone
}

/** Why a citation could not be confirmed, for a layperson. */
export const REASONS: Record<string, string> = {
    no_act: "nie wskazano aktu prawnego",
    act_not_found: "nie ma takiego aktu",
    ambiguous_act: "nazwa pasuje do kilku aktów",
    publication_not_found: "nie ma takiej publikacji w Dzienniku Ustaw",
    no_version_on_date: "brak tekstu aktu na wskazany dzień",
    no_unit: "cytat nie wskazuje konkretnego przepisu",
    unit_not_found: "takiego przepisu nie ma w akcie",
    invalid_range: "błędny zakres przepisów",
    unverified: "cytat bez nazwy aktu — nie dało się go sprawdzić",
    repealed: "akt został uchylony",
}

const COURTS: Record<string, string> = {
    COMMON: "sąd powszechny",
    SUPREME: "Sąd Najwyższy",
    CONSTITUTIONAL_TRIBUNAL: "Trybunał Konstytucyjny",
    NATIONAL_APPEAL_CHAMBER: "Krajowa Izba Odwoławcza",
    ADMINISTRATIVE: "sąd administracyjny",
}

const ICONS: Record<ActivityEvent["action"], string> = {
    citation: "i-lucide-scale",
    search: "i-lucide-search",
    reading: "i-lucide-book-open",
    case_law: "i-lucide-gavel",
}

const quote = (text?: string) => `„${text ?? ""}”`

export const reasonLabel = (reason?: string): string =>
    (reason && REASONS[reason]) || "nie udało się potwierdzić przepisu"

const actName = (act?: ActRef) => act?.name || act?.eli

const inAct = (text: string, act?: ActRef) => (actName(act) ? `${text} — ${actName(act)}` : text)

/** "II CSK 123/24 (Sąd Najwyższy, 2024-05-01)". */
export function judgmentLabel(judgment?: JudgmentRef): string {
    const numbers = judgment?.case_numbers?.join(", ") || "orzeczenie bez sygnatury"
    const extra = [judgment?.court_type && COURTS[judgment.court_type], judgment?.date].filter(Boolean)
    return extra.length ? `${numbers} (${extra.join(", ")})` : numbers
}

/** Polish plural: 1 cytat, 2 cytaty, 5 cytatów. */
export function plural(count: number, one: string, few: string, many: string): string {
    const lastTwo = count % 100
    const last = count % 10
    const shown = count.toLocaleString("pl-PL")
    if (count === 1) return `${shown} ${one}`
    if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${shown} ${few}`
    return `${shown} ${many}`
}

function citationView(event: ActivityEvent): EventView {
    if (event.tool === "verify_citations") {
        const checked = event.checked ?? 0
        const problems = event.problems ?? []
        const ok = checked - problems.length
        return {
            icon: ICONS.citation,
            title: `Zweryfikował ${plural(checked, "cytat", "cytaty", "cytatów")} przepisów w tekście`,
            detail: problems.length
                ? `${plural(ok, "poprawny", "poprawne", "poprawnych")}, do poprawy: ${problems.length}`
                : "Wszystkie cytaty są poprawne" + (event.truncated ? " (sprawdzono początek długiego tekstu)" : ""),
            items: problems.map((p) => `${quote(p.citation)} — ${reasonLabel(p.reason)}`),
            tone: problems.length ? "warning" : "success",
        }
    }
    const title = `Sprawdził przepis ${quote(event.citation)}` + (event.date ? ` w brzmieniu na ${event.date}` : "")
    if (event.outcome === "not_found") {
        return { icon: ICONS.citation, title, detail: `Nie znaleziono: ${reasonLabel(event.reason)}`, items: [], tone: "warning" }
    }
    const units = event.units?.length ? event.units.join(", ") : "przepis"
    return {
        icon: ICONS.citation,
        title,
        detail: inAct(`Znaleziono ${units}`, event.act),
        items: event.outdated ? ["Tekst może nie zawierać najnowszych zmian — warto sprawdzić aktualne brzmienie."] : [],
        tone: event.outdated ? "warning" : "success",
    }
}

function searchView(event: ActivityEvent): EventView {
    const what = event.tool === "search_acts" ? "aktów prawnych" : "przepisów"
    const title = inAct(`Szukał ${what}: ${quote(event.query)}`, event.within)
    if (!event.count || !event.top) {
        return { icon: ICONS.search, title, detail: "Nic nie znaleziono", items: [], tone: "neutral" }
    }
    const best = event.top.unit ? inAct(event.top.unit, event.top.act) : actName(event.top.act) ?? ""
    return { icon: ICONS.search, title, detail: `Najtrafniejszy wynik: ${best}`, items: [], tone: "neutral" }
}

function readingView(event: ActivityEvent): EventView {
    const titles: Record<string, string> = {
        get_article: `Przeczytał ${event.unit ?? "artykuł"}`,
        get_provision_by_id: `Przeczytał ${event.unit ?? "przepis"}`,
        get_act_metadata: "Sprawdził informacje o akcie",
        list_provisions: "Przejrzał spis przepisów aktu",
        get_act_markdown: "Przeczytał tekst aktu",
    }
    return { icon: ICONS.reading, title: inAct(titles[event.tool] ?? "Przeczytał tekst", event.act), items: [], tone: "neutral" }
}

function caseLawView(event: ActivityEvent): EventView {
    if (event.tool === "get_judgment") {
        return { icon: ICONS.case_law, title: `Przeczytał orzeczenie ${judgmentLabel(event.judgment)}`, items: [], tone: "neutral" }
    }
    const title =
        event.tool === "find_judgments"
            ? `Szukał orzeczenia o sygnaturze ${event.case_number ?? ""}`.trim()
            : inAct(`Szukał orzecznictwa do ${event.unit ?? "przepisu"}`, event.act)
    const count = event.count ?? 0
    const detail = count
        ? `Znalazł ${plural(count, "orzeczenie", "orzeczenia", "orzeczeń")}` + (event.first ? `, m.in. ${judgmentLabel(event.first)}` : "")
        : "Nie znaleziono orzeczeń"
    return { icon: ICONS.case_law, title, detail, items: [], tone: "neutral" }
}

/** One event as the page shows it: an icon, a sentence, what came of it, points to look at. */
export function describeEvent(event: ActivityEvent): EventView {
    if (event.outcome === "error") {
        return { icon: "i-lucide-circle-x", title: "Zapytanie nie powiodło się", detail: "Asystent musiał spróbować inaczej", items: [], tone: "error" }
    }
    switch (event.action) {
        case "citation":
            return citationView(event)
        case "search":
            return searchView(event)
        case "reading":
            return readingView(event)
        default:
            return caseLawView(event)
    }
}

/** Headline figures of the summary, largest value first is up to the page. */
export function summaryStats(summary: ActivitySummary): { label: string; value: number; icon: string }[] {
    return [
        { label: "sprawdzonych cytatów", value: summary.citations_checked, icon: ICONS.citation },
        { label: "błędnych cytatów wychwyconych", value: summary.citation_problems, icon: "i-lucide-shield-alert" },
        { label: "wyszukiwań w przepisach", value: summary.searches, icon: ICONS.search },
        { label: "przeczytanych przepisów i aktów", value: summary.texts_read, icon: ICONS.reading },
        { label: "zapytań o orzecznictwo", value: summary.case_law, icon: ICONS.case_law },
    ]
}

/** Polish time on the server (UTC) and in the browser alike: the page is rendered on both. */
const TIME_ZONE = "Europe/Warsaw"

/** Calendar day of an event in Polish ("9 grudnia 2026"), for grouping. */
export function dayLabel(at: string): string {
    return new Date(at).toLocaleDateString("pl-PL", { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE })
}

/** Time of day ("10:53"). */
export function timeLabel(at: string): string {
    return new Date(at).toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE })
}

/** Events grouped by day, newest first (events come newest first). */
export function groupByDay(events: ActivityEvent[]): { day: string; events: ActivityEvent[] }[] {
    const groups: { day: string; events: ActivityEvent[] }[] = []
    for (const event of events) {
        const day = dayLabel(event.at)
        const last = groups.at(-1)
        if (last?.day === day) last.events.push(event)
        else groups.push({ day, events: [event] })
    }
    return groups
}

/** The key of /asystent and the token of /manage are credentials: never send them to analytics or error reporting. */
export function maskActivityKey(url: string): string {
    // Every segment after the prefix is taken for a key (also a mistyped one), except the wizard /asystent/start.
    return url
        .replace(/\/(asystent|agent-activity)\/(?!start(?:[/?#]|$))[^/?#]+/g, "/$1/[klucz]")
        .replace(/\/manage\/([^/?#]+)\/[^/?#]+/g, "/manage/$1/[token]")
        .replace(/(\/manage-[^/?#]+\?token=)[^&#]+/g, "$1[token]")
}
