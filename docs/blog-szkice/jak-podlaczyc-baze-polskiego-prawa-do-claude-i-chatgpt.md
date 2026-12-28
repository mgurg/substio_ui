---
title: "Jak podłączyć bazę polskiego prawa do Claude i ChatGPT"
date: "RRRR-MM-DD"
description: "Instrukcja krok po kroku: jak bezpłatnie podłączyć Claude albo ChatGPT do bazy Dziennika Ustaw i orzecznictwa, żeby asystent sprawdzał przepisy zamiast zgadywać."
summary: "Asystent AI potrafi podać artykuł, którego nie ma, albo brzmienie sprzed nowelizacji. Pokazujemy, jak w kilka minut dać mu dostęp do bazy przepisów i orzeczeń oraz jak sprawdzić, że naprawdę z niej korzysta."
slug: "jak-podlaczyc-baze-polskiego-prawa-do-claude-i-chatgpt"
---

Claude i ChatGPT chętnie odpowiadają na pytania o prawo. Problem w tym, że często robią to z pamięci: podają artykuł,
którego nie ma, albo brzmienie sprzed nowelizacji. Odpowiedź brzmi pewnie, więc błąd łatwo przeoczyć.

Można to ograniczyć, dając asystentowi dostęp do bazy przepisów. Służy do tego **subaro MCP**, bezpłatny konektor do
Dziennika Ustaw i orzecznictwa. Podłączenie zajmuje kilka minut i nie wymaga instalowania niczego na komputerze.

## Co to jest MCP?

MCP (Model Context Protocol) to otwarty standard, dzięki któremu asystent AI może korzystać z zewnętrznych narzędzi
i baz danych. Dodajesz w ustawieniach adres, a asystent dostaje nowe narzędzia. W tym przypadku może:

- sprawdzić, czy cytowany artykuł istnieje i czy akt nie został uchylony,
- wyszukać przepis po słowach z pytania,
- przeczytać treść artykułu, ustępu albo punktu,
- znaleźć orzeczenia powiązane z przepisem albo wyszukać je po sygnaturze.

Dane pochodzą z Dziennika Ustaw (otwarte zbiory danych i API ELI Sejmu RP), Systemu Analizy Orzeczeń Sądowych (SAOS)
oraz orzeczeń KIO publikowanych przez Urząd Zamówień Publicznych.

## Czego potrzebujesz

- **Konta w Claude albo ChatGPT.** W chwili pisania Claude pozwala dodać jeden własny konektor także w darmowym
  planie. W ChatGPT własne serwery MCP są dostępne w planach płatnych. Zasady się zmieniają, więc sprawdź swój plan.
- **Adresu e-mail.** Wyślemy na niego link do historii, czyli listy tego, co asystent sprawdzał w bazie.

## Krok 1: wygeneruj swój adres

Otwórz [kreator podłączenia](/asystent/start), podaj e-mail i skopiuj adres konektora. Zawiera on Twój osobisty klucz,
dlatego nie udostępniaj go innym i zapisz go w bezpiecznym miejscu: nie pokażemy go ponownie.

## Krok 2: dodaj konektor w Claude

1. Na claude.ai otwórz **Plugins** z menu po lewej stronie.
2. Kliknij **Add** i wybierz **Add custom connector**.
3. W polu **Server URL** wklej skopiowany adres i kliknij **Continue**.
4. Wpisz nazwę, np. `pl_legal_base`, i kliknij **Add**.
5. Sprawdź, czy konektor ma status **Connected**.

![Pole Server URL w Claude, w które wklejasz adres konektora](/asystent/claude/05_add_connector_server_url.svg)

## Krok 2: dodaj konektor w ChatGPT

1. Otwórz **Plugins**.
2. Kliknij **Add** i wybierz **Add custom MCP server**.
3. Wpisz nazwę, np. `pl_legal_base`, wklej skopiowany adres, zaznacz **I understand** i kliknij **Create as a plugin**.
4. Potwierdź, klikając **Connect**.

![Formularz dodawania własnego serwera MCP w ChatGPT](/asystent/chatgpt/03_add_custom_mcp_server_form.svg)

## Krok 3: powiedz asystentowi, kiedy ma sięgać do bazy

Asystent sam decyduje, czy użyć narzędzia. Żeby robił to częściej, wklej w jego ustawieniach stałą instrukcję:

> Gdy pytam o polskie przepisy, artykuły ustaw albo orzecznictwo, używaj narzędzi pl_legal_base (np. resolve_citation,
> get_article, find_judgments) zamiast odpowiadać z pamięci. Podawaj źródło: akt, artykuł albo sygnaturę.

W Claude znajdziesz to miejsce w **Settings → Your Claude → Instructions**, a w ChatGPT w **Settings →
Personalization → Custom instructions**.

## Krok 4: sprawdź różnicę

Zadaj pytanie, które pokaże obie odpowiedzi obok siebie:

> Najpierw odpowiedz z pamięci, bez narzędzi: co mówi art. 29 Prawa budowlanego? Potem sprawdź to samo przez
> pl_legal_base i porównaj obie odpowiedzi: co się różni, co było nieaktualne lub zmyślone i jakie jest źródło.

Art. 29 Prawa budowlanego to dobry test, bo w 2020 r. został gruntownie przebudowany, a w sieci wciąż krąży wiele
opisów dawnej wersji. Przy pierwszym użyciu asystent zapyta o zgodę na użycie narzędzia.

## Inne programy z obsługą MCP

Konektor to standardowy serwer MCP (Streamable HTTP), więc działa też m.in. w Claude Code, Codex CLI, Gemini CLI,
VS Code i Cursorze:

- **adres serwera:** `https://ai.subaro.pl/mcp/`
- **klucz:** nagłówek `Authorization: Bearer <Twój klucz>`

Klucz to część adresu z kreatora po `?key=`. W Claude Code wystarczy jedno polecenie:

```bash
claude mcp add --transport http --scope user pl_legal_base https://ai.subaro.pl/mcp/ \
  --header "Authorization: Bearer <Twój klucz>"
```

## O czym pamiętać

- **To narzędzie do researchu, nie porada prawna.** Odpowiedź nadal pisze model, więc sprawdź ją przed użyciem w piśmie.
- **Baza nie jest oficjalnym źródłem prawa.** Wiążący jest tekst ogłoszony w dzienniku urzędowym, a część starszych
  aktów pochodzi ze skanów i może zawierać błędy.
- **Nie podawaj danych klientów.** Do bazy trafiają tylko zapytania asystenta, np. „sprawdź art. 415 k.c.”, a nie cała
  rozmowa. Przechowujemy je 90 dni. Samą rozmowę przetwarza dostawca asystenta na swoich zasadach.

Więcej o źródłach, prywatności i ograniczeniach znajdziesz na [stronie subaro MCP](/asystent).

**[Podłącz bazę prawa do swojego asystenta](/asystent/start)**
