/** What to tell the user when the offers API refuses a request made with `throwOnError`. */
export function apiErrorText(error: unknown, fallback: string): string {
    const response = (error as { response?: { status?: number; data?: { detail?: unknown } } } | null)?.response
    const detail = response?.data?.detail
    if (response?.status === 403) return 'Serwer odrzucił klucz administratora. Sprawdź jego ustawienie.'
    // FastAPI describes invalid fields as a list of objects.
    if (Array.isArray(detail)) {
        const wrongEmail = detail.some((problem) => problem?.loc?.includes?.('email'))
        return wrongEmail ? 'Sprawdź adres e-mail — wygląda na nieprawidłowy.' : fallback
    }
    return typeof detail === 'string' && detail ? detail : fallback
}
