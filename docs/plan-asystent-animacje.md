# Plan na przyszłość: mniej plansz w kreatorze /asystent dzięki animacjom

Stan obecny: Claude i ChatGPT mają po 6 plansz + krok „Wypróbuj” (`app/utils/assistantSetup.ts`).
Plansze generuje `scripts/asystent_svgs.py`; ramki „kliknij tutaj” są animowane, a na telefonie
`AssistantPicture` pokazuje powiększony obszar wokół ramek (`app/utils/assistantFocus.json`).

## Zasada

Łączyć tylko plansze, które pokazują **jedną ciągłą czynność w tym samym oknie**. Plansze, na których
użytkownik coś wkleja, czyta lub sprawdza, zostają osobno: kreator przechodzi się zwykle równolegle
z Claude / ChatGPT w drugim oknie albo na telefonie, a animacja, która sama przechodzi dalej, łatwo
ucieka w trakcie przełączania okien.

## Co połączyć

| Claude (6 → 4) | ChatGPT (6 → 4) |
|---|---|
| 03 + 04: Plugins → kursor klika „Add” → menu „Add custom connector” | 01 + 02: Plugins → „Add” → „Add custom MCP server” |
| 05 + 06: wklejenie adresu → „Continue” → nazwa → „Add” | 03 zostaje (cztery pola, trzeba czytać) |
| 07 zostaje („Connected”, lista narzędzi) | 04 zostaje („Connect”) |
| 08 zostaje (opcjonalna instrukcja) | 05 + 06: Personalization → „Edit” → pole instrukcji |

Z krokiem „Wypróbuj”: 5 kroków zamiast 7 dla każdego asystenta.

## Jak

- **Generator:** nowy typ planszy — scena z kilku ekranów w jednym SVG. Każdy ekran w osobnej `<g>`,
  widoczność przełączana przez CSS `@keyframes` (opacity), 2–3 s na stan, pauza na końcu, pętla.
- **Kursor:** animowana strzałka jedzie do środka kolejnej ramki (`hl()` już zbiera ramki w `FRAMES`),
  „klika” (krótki pierścień), po czym zmienia się ekran.
- **`prefers-reduced-motion`:** bez animacji. Zamiast ostatniego stanu pokazać ekrany sceny statycznie
  jeden pod drugim (np. osobne pliki `*_static_N.svg` albo wersja pionowa), bo sam ostatni stan gubi
  pierwszy krok. Obsłużyć w `AssistantPicture` (`matchMedia`).
- **Telefon:** obszar powiększenia liczony dla każdego stanu osobno; w SVG animować `viewBox`
  nie da się z zewnątrz w `<img>`, więc albo animacja `transform` wycinka w CSS strony zsynchronizowana
  z czasem sceny, albo osobne SVG „mobilne” z kadrem przesuwanym wewnątrz pliku. Do sprawdzenia
  najdokładniej.
- **Pauza na dotknięcie:** w `<img>` niemożliwa. Gdyby była potrzebna, SVG trzeba wstawiać inline
  (`v-html` z plików generatora) i sterować klasami `animation-play-state`.
- **Konfiguracja:** `STEPS` w `assistantSetup.ts` wskazuje sceny zamiast pojedynczych plansz; tekst
  kroku opisuje całą czynność („Kliknij Add i wybierz Add custom connector”).

## Ryzyka

- Trudniejsze utrzymanie, gdy Claude / ChatGPT zmienią interfejs (sceny i kadry do poprawy razem).
- Tempo: każdą scenę obejrzeć, czy przejścia nie są za szybkie do przeczytania.
- Rozmiar plików rośnie (kilka ekranów w jednym SVG) — sprawdzić, czy nie przekracza ~60 KB na scenę.

## Szacunek

Generator (sceny, kursor, wersje statyczne i mobilne) + `AssistantPicture` + przegląd na telefonie:
kilka godzin.
