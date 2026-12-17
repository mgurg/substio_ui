/**
 * The /asystent wizard: connecting subaro MCP (LB) to Claude or ChatGPT.
 * Steps, texts and URLs live here so that the page only renders them.
 */
import type { ActivityPage } from './agentActivity'

export type Assistant = 'claude' | 'chatgpt'

export interface SetupStep {
    /** Picture in public/asystent/<assistant>/. */
    image: string
    title: string
    text: string
    /** Optional step (the instruction for the model): shown with a badge, may be skipped. */
    optional?: boolean
    /** Something to copy on this step. */
    copy?: 'url' | 'name' | 'instruction'
}

/** Name of the connector shown on the pictures. */
export const CONNECTOR_NAME = 'pl_legal_base'

export const INSTRUCTION =
    `Gdy pytam o polskie przepisy, artykuły ustaw albo orzecznictwo, używaj narzędzi ${CONNECTOR_NAME} `
    + '(np. resolve_citation, get_article, find_judgments) zamiast odpowiadać z pamięci. '
    + 'Podawaj źródło: akt, artykuł albo sygnaturę.'

export const TRY_QUESTION =
    'Najpierw odpowiedz z pamięci, bez narzędzi: co mówi art. 29 Prawa budowlanego? '
    + `Potem sprawdź to samo przez ${CONNECTOR_NAME} i porównaj obie odpowiedzi: `
    + 'co się różni, co było nieaktualne lub zmyślone i jakie jest źródło.'

export const ASSISTANTS: Record<Assistant, { label: string; icon: string; chatUrl: string }> = {
    claude: { label: 'Claude', icon: 'i-lucide-sparkles', chatUrl: 'https://claude.ai/new' },
    chatgpt: { label: 'ChatGPT', icon: 'i-lucide-message-square', chatUrl: 'https://chatgpt.com/' },
}

export const STEPS: Record<Assistant, SetupStep[]> = {
    claude: [
        {
            image: 'claude/03_plugins_page.svg',
            title: 'Otwórz Plugins',
            text: 'W Claude (claude.ai) otwórz stronę Plugins z menu po lewej stronie.',
        },
        {
            image: 'claude/04_add_menu_custom_connector.svg',
            title: 'Dodaj własny konektor',
            text: 'Kliknij „Add” i wybierz „Add custom connector”.',
        },
        {
            image: 'claude/05_add_connector_server_url.svg',
            title: 'Wklej adres',
            text: 'W polu „Server URL” wklej skopiowany adres i kliknij „Continue”.',
            copy: 'url',
        },
        {
            image: 'claude/06_add_connector_name.svg',
            title: 'Nazwij konektor',
            text: `Wpisz nazwę, np. ${CONNECTOR_NAME}, i kliknij „Add”.`,
            copy: 'name',
        },
        {
            image: 'claude/07_connector_added_details.svg',
            title: 'Sprawdź połączenie',
            text: 'Konektor powinien mieć status „Connected” i listę narzędzi do pracy z przepisami.',
        },
        {
            image: 'claude/08_settings_your_claude_instructions.svg',
            title: 'Instrukcja dla Claude',
            text: 'W Settings → Your Claude → Instructions wklej instrukcję, żeby Claude sam sięgał do bazy przepisów.',
            optional: true,
            copy: 'instruction',
        },
    ],
    chatgpt: [
        {
            image: 'chatgpt/01_plugins_page.svg',
            title: 'Otwórz Plugins',
            text: 'W ChatGPT otwórz stronę Plugins. Własne serwery MCP mogą nie być dostępne w każdym planie.',
        },
        {
            image: 'chatgpt/02_add_menu_custom_mcp_server.svg',
            title: 'Dodaj własny serwer MCP',
            text: 'Kliknij „Add” i wybierz „Add custom MCP server”.',
        },
        {
            image: 'chatgpt/03_add_custom_mcp_server_form.svg',
            title: 'Wpisz nazwę i adres',
            text: `Wpisz nazwę (np. ${CONNECTOR_NAME}), wklej skopiowany adres, zaznacz „I understand” i kliknij „Create as a plugin”.`,
            copy: 'url',
        },
        {
            image: 'chatgpt/04_connect_confirmation.svg',
            title: 'Połącz',
            text: 'Potwierdź, klikając „Connect”.',
        },
        {
            image: 'chatgpt/05_settings_personalization.svg',
            title: 'Instrukcja dla ChatGPT',
            text: 'W Settings → Personalization → Custom instructions kliknij „Edit”.',
            optional: true,
        },
        {
            image: 'chatgpt/06_custom_instructions_edit.svg',
            title: 'Wklej instrukcję',
            text: 'Wklej instrukcję, żeby ChatGPT sam sięgał do bazy przepisów, i zapisz.',
            optional: true,
            copy: 'instruction',
        },
    ],
}

/** Picture shown with the "Wypróbuj" step: what the first use looks like in Claude. */
export const APPROVAL_IMAGE: Partial<Record<Assistant, string>> = {
    claude: 'claude/09_chat_tool_approval.svg',
}

/** Address of the connector: the MCP endpoint with the user key. */
export function connectorUrl(mcpUrl: string, key: string): string {
    const url = new URL(mcpUrl)
    url.searchParams.set('key', key)
    return url.toString()
}

/** A new chat with the question filled in. */
export function tryUrl(assistant: Assistant, question: string = TRY_QUESTION): string {
    const url = new URL(ASSISTANTS[assistant].chatUrl)
    url.searchParams.set('q', question)
    return url.toString()
}

/** Time of the newest event of an activity page, the baseline for `hasNewActivity`. */
export function newestEventAt(page: ActivityPage | null | undefined): string | null {
    return page?.events[0]?.at ?? null
}

/**
 * Whether the agent used the connector since the baseline (the newest event when "Wypróbuj"
 * was clicked). Compares with the server's own timestamps, so the browser's clock does not matter.
 */
export function hasNewActivity(page: ActivityPage | null | undefined, baseline: string | null): boolean {
    const newest = newestEventAt(page)
    return newest !== null && newest !== baseline
}
