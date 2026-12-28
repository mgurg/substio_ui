// Texts of the subaro MCP description page (/asystent). Numbers come from LB (ROADMAP "Stan", v0.9.0):
// update them with the data, never round them up.

export const assistantStats = [
    { value: '66 816', label: 'publikacji Dziennika Ustaw' },
    { value: 'ponad 575 tys.', label: 'orzeczeń z SAOS i KIO (UZP)' },
    { value: '12', label: 'narzędzi dla asystenta' },
]

export const assistantFeatures = [
    {
        title: 'Sprawdza cytaty',
        description: 'Czy artykuł istnieje, co dokładnie mówi i czy akt nie został uchylony — zanim asystent powoła się na przepis.',
        icon: 'i-lucide-badge-check',
    },
    {
        title: 'Wyszukuje przepisy',
        description: 'Po słowach z pytania i po nazwach używanych w praktyce, np. „zachowek” czy „rękojmia”.',
        icon: 'i-lucide-search',
    },
    {
        title: 'Czyta tekst aktu',
        description: 'Cały artykuł albo konkretny ustęp czy punkt, ze wskazaniem publikacji w Dzienniku Ustaw, z której pochodzi.',
        icon: 'i-lucide-book-open',
    },
    {
        title: 'Sięga do orzecznictwa',
        description: 'Orzeczenia powiązane z przepisem oraz wyszukiwanie po sygnaturze — sądy powszechne, Sąd Najwyższy, Trybunał Konstytucyjny i KIO.',
        icon: 'i-lucide-gavel',
    },
    {
        title: 'Mówi, gdy czegoś nie ma',
        description: 'Gdy przepisu nie ma w bazie, asystent dostaje jasną odpowiedź zamiast pola do zgadywania.',
        icon: 'i-lucide-circle-help',
    },
    {
        title: 'Jest aktualizowana',
        description: 'Nowe akty i orzeczenia dochodzą przyrostowo, a przy tekście asystent widzi, czy znamy późniejsze zmiany.',
        icon: 'i-lucide-refresh-cw',
    },
]

export const assistantSteps = [
    {
        title: '1. Podaj e-mail',
        description: 'Od razu dostaniesz osobisty adres konektora. Link do historii wyślemy mailem.',
        icon: 'i-lucide-mail',
    },
    {
        title: '2. Dodaj konektor',
        description: 'W Claude albo ChatGPT. Kreator pokazuje każde kliknięcie na obrazkach.',
        icon: 'i-lucide-plug',
    },
    {
        title: '3. Pytaj jak zwykle',
        description: 'Gdy pytanie dotyczy przepisów, asystent sam sięgnie do bazy i poda źródło.',
        icon: 'i-lucide-message-circle',
    },
]

export const assistantAudience = [
    {
        title: 'Adwokaci, radcowie i aplikanci',
        description: 'Szybka weryfikacja przepisów i sygnatur, które podaje asystent, zanim trafią do pisma.',
        icon: 'i-lucide-scale',
    },
    {
        title: 'Prawnicy w firmach',
        description: 'Research w narzędziu, którego i tak używasz, z odwołaniem do tekstu aktu zamiast pamięci modelu.',
        icon: 'i-lucide-building-2',
    },
    {
        title: 'Każdy, kto pyta AI o prawo',
        description: 'Odpowiedź oparta na tekście przepisu jest bezpieczniejsza — choć nadal nie jest poradą prawną.',
        icon: 'i-lucide-user',
    },
]

export const assistantPrivacy = [
    { title: 'Serwer w Polsce', description: 'Baza i dziennik wywołań leżą na serwerze w Polsce.', icon: 'i-lucide-map-pin' },
    {
        title: 'Bez AI po naszej stronie',
        description: 'Nasz serwer nie używa modeli językowych i nie trenuje ich na Twoich pytaniach. Odpowiedź pisze Twój asystent.',
        icon: 'i-lucide-cpu',
    },
    {
        title: 'Widzimy tylko zapytania do bazy',
        description: 'Do nas trafiają wywołania narzędzi (np. „sprawdź art. 415 k.c.”), nie cała rozmowa. Przechowujemy je 90 dni.',
        icon: 'i-lucide-eye',
    },
    {
        title: 'E-mail bez reklam',
        description: 'Wysyłamy na niego link do historii i piszemy tylko w sprawie usługi. Wiadomości dostarcza zewnętrzny operator poczty.',
        icon: 'i-lucide-mail-check',
    },
]

export const assistantFaq = [
    {
        label: 'Czym to się różni od samego ChatGPT albo Claude?',
        content: 'Sam model odpowiada z tego, co zapamiętał w trakcie treningu: może podać artykuł, którego nie ma, albo brzmienie sprzed nowelizacji. '
            + 'Z subaro MCP asystent sięga do tekstu przepisów i orzeczeń i podaje źródło. Odpowiedź nadal pisze model, dlatego warto ją sprawdzić.',
    },
    {
        label: 'Ile to kosztuje?',
        content: 'Nic — usługa jest bezpłatna. Potrzebujesz tylko konta w Claude albo ChatGPT w planie, który pozwala dodać własny konektor (MCP).',
    },
    {
        label: 'Z jakich źródeł korzysta baza?',
        content: 'Akty z Dziennika Ustaw (otwarte zbiory danych i API ELI Sejmu RP, część starszych aktów z rozpoznawania tekstu skanów), '
            + 'orzeczenia z Systemu Analizy Orzeczeń Sądowych (SAOS) oraz orzeczenia KIO publikowane przez Urząd Zamówień Publicznych.',
    },
    {
        label: 'Co się dzieje z moimi pytaniami?',
        content: 'Nasz serwer widzi tylko wywołania narzędzi, np. „sprawdź art. 415 k.c.” albo „szukaj: zachowek”, nie całą rozmowę. '
            + 'Zapisujemy je na 90 dni do diagnostyki i poprawy wyników; Ty widzisz je na swojej stronie aktywności. '
            + 'Rozmowę przetwarza dostawca Twojego asystenta na swoich zasadach. Nie przekazuj przez asystenta danych klientów.',
    },
    {
        label: 'Które asystenty działają?',
        content: 'Kreator prowadzi krok po kroku przez Claude i ChatGPT. Adres konektora jest standardowym serwerem MCP, więc działa też w innych klientach MCP.',
    },
    {
        label: 'Czy to zastępuje prawnika?',
        content: 'Nie. To narzędzie do researchu: pomaga asystentowi znaleźć i zacytować właściwy tekst. Ocena sprawy i odpowiedzialność za nią należą do Ciebie.',
    },
    {
        label: 'Co, jeśli przepisu nie ma w bazie?',
        content: 'Asystent dostaje jasną informację, że go nie znaleziono, i powinien to powiedzieć zamiast zgadywać. '
            + 'Jeśli zauważysz brak albo błąd, napisz na info@subaro.pl.',
    },
]

// The activity page as the user sees it (/asystent/<key>): an illustration, not real calls.
export const activityIllustration = [
    { icon: 'i-lucide-circle-check', color: 'text-success', text: 'Sprawdzono art. 415 k.c. — znaleziono w Kodeksie cywilnym' },
    { icon: 'i-lucide-search', color: 'text-primary', text: 'Wyszukano „zachowek” — najtrafniejszy wynik: art. 991 k.c.' },
    { icon: 'i-lucide-circle-alert', color: 'text-warning', text: 'art. 1100 k.c. — w Kodeksie cywilnym nie ma takiego artykułu' },
    { icon: 'i-lucide-gavel', color: 'text-primary', text: 'Znaleziono orzeczenia powiązane z art. 415 k.c.' },
]
