# Plan: zmiany w LB (ai.subaro.pl) po kreatorze /asystent i nowych dokumentach

Kreator `/asystent` (substio_ui) działa bez zmian w LB: klucz pobiera przez proxy
`POST /api/user-key` (`server/api/user-key.post.ts`), aktywność przez istniejące proxy
`GET /api/agent-activity/<klucz>?limit=1`. Poniższe zmiany są potrzebne, żeby LB zgadzał się
z polityką prywatności albo żeby kreator działał pewniej.

## 1. ~~Retencja dziennika wywołań: 90 dni~~ — zrobione w LB v0.9.0

LB ma jeden plik `calls.sqlite`; wiersze starsze niż `LB_LOG_RETENTION_DAYS` (90) usuwa przy starcie i raz na dobę, także z lokalnych kopii (`fetch_log.py`); `/health` `call_log.pruned`. Zdarzenia strony aktywności są liczone przy zapisie (kolumny `action`, `outcome`, `event`), więc strona i podsumowanie to zapytania po indeksie. Pierwotny opis:

Polityka obiecuje 90 dni, a `src/lb/api/request_log.py` niczego nie usuwa
(„Nothing is ever deleted here”). Pliki są miesięczne (`calls-YYYY-MM.sqlite`).

- W wątku zapisującym (jedyny zapisujący SQLite), raz na dobę albo przy otwarciu pliku nowego
  miesiąca: `DELETE FROM calls WHERE ts < <teraz − 90 dni>` w plikach z ostatnich 4 miesięcy
  i usunięcie plików, których cały miesiąc jest starszy niż 90 dni.
- Ustawienie `LB_LOG_RETENTION_DAYS` (domyślnie 90), licznik usuniętych wierszy w `/health`.
- `activity.summary` liczy „od początku”: po retencji „Od …” pokaże najwyżej 90 dni wstecz.
  Strona `/asystent/<klucz>` nie wymaga zmian.
- Testy: wiersze starsze niż 90 dni znikają, nowsze zostają, a odczyt aktywności działa w trakcie
  czyszczenia (WAL).

## 2. ~~Limit `POST /api/user-key` na klienta za proxy~~ — zrobione w LB v0.9.0 i tutaj

Sprawdzone 2026-12-11: Traefik (Coolify) zastępuje `X-Forwarded-For` adresem, który widzi — podrobić się go nie da, ale adres odwiedzającego od tego proxy też ginie, więc wszyscy użytkownicy kreatora dzielili limit serwera substio_ui. Teraz proxy wysyła `X-LB-Client-IP` z `X-LB-Proxy-Secret` (`NUXT_LB_PROXY_SECRET` = `LB_PROXY_SECRET` w LB); bez sekretu LB liczy po adresie połączenia. Do ustawienia: ta sama losowa wartość (≥32 znaki) w obu aplikacjach w Coolify. subaro.pl stoi za Cloudflare (sprawdzone 2026-12-11), a Traefik zastępuje `X-Forwarded-For` adresem Cloudflare, więc proxy bierze adres odwiedzającego z `CF-Connecting-IP`. Kto ominie Cloudflare i wejdzie na serwer bezpośrednio, może ten nagłówek podrobić i obejść limit na klienta (limit łączny 120/h zostaje) — zamknąć to można, wpuszczając na serwer tylko adresy Cloudflare. Pierwotny opis:

`KeyIssuer.admit` liczy żądania po `request.client.host`. Uvicorn działa z
`--proxy-headers --forwarded-allow-ips *`, więc host to **pierwszy** adres z `X-Forwarded-For`.
Proxy w substio_ui przekazuje IP odwiedzającego w `X-Forwarded-For`.

- Sprawdzić, jaki adres LB widzi naprawdę: Cloudflare i Traefik (Coolify) mogą nadpisać
  `X-Forwarded-For`. Jeśli LB widzi adres serwera substio_ui, wszyscy użytkownicy kreatora dzielą
  limit 10 żądań/h.
- `--forwarded-allow-ips *` oznacza, że każdy klient może podać dowolny `X-Forwarded-For` i obejść
  limit na klienta (zostaje limit łączny 120/h). Lepiej: ufać tylko adresom proxy albo brać
  `CF-Connecting-IP`, a od substio_ui przyjmować IP odwiedzającego tylko z nagłówkiem
  podpisanym wspólnym sekretem.

## 3. ~~Przed szerszym udostępnieniem: weryfikacja e-maila~~ — zastąpione losowym kluczem (2026-12-28)

Ten sam e-mail dawał zawsze ten sam klucz, więc kto znał cudzy adres, widział historię tej osoby.
Teraz każde wydanie daje nowy, losowy klucz z pustą historią, a historię otwiera osobny kod
(`/asystent/<lbv1_…>`), wysłany mailem przez LB (Resend); kreator go nie pokazuje, ale otwiera historię po pierwszym użyciu. E-mail nadal nie
jest weryfikowany, ale znajomość adresu niczego nie daje, a niedostarczony mail niczego nie blokuje.
Wdrażać razem z wersją LB, która zwraca `activity_key`.

## 4. Opcjonalnie

- ~~`GET /api/activity?since=<ts>`~~ (LB v0.9.0; proxy `agent-activity` przekazuje `since`): kreator radzi sobie bez tego (`limit=1` i porównanie czasu
  najnowszego wpisu), ale `since` byłoby czytelniejsze.
- Limit zapytań `GET /api/activity` na klucz: kreator odpytuje co 4 s przez najwyżej 5 min,
  tylko gdy karta jest widoczna.
