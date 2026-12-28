import {describe, expect, it} from "vitest"
import type {ActivityEvent} from "../../app/utils/agentActivity"
import {dayLabel, describeEvent, groupByDay, maskActivityKey, plural, reasonLabel, timeLabel} from "../../app/utils/agentActivity"

const KC = {eli: "DU/2025/1071", name: "Kodeks cywilny"}
const event = (fields: Partial<ActivityEvent>): ActivityEvent => ({
  at: "2026-12-09T10:00:00.000+00:00",
  tool: "resolve_citation",
  action: "citation",
  outcome: "ok",
  ...fields,
})

describe("describeEvent", () => {
  it("names the act and the provision of a found citation", () => {
    const view = describeEvent(event({citation: "art. 415 kc", act: KC, units: ["art. 415"]}))
    expect(view.title).toBe("Sprawdził przepis „art. 415 kc”")
    expect(view.detail).toBe("Znaleziono art. 415 — Kodeks cywilny")
    expect(view.tone).toBe("success")
  })

  it("explains why a citation was not found", () => {
    const view = describeEvent(event({citation: "art. 9999 kc", outcome: "not_found", reason: "unit_not_found"}))
    expect(view.detail).toBe("Nie znaleziono: takiego przepisu nie ma w akcie")
    expect(view.tone).toBe("warning")
  })

  it("warns that a found text may be outdated", () => {
    const view = describeEvent(event({citation: "art. 1 kc", act: KC, units: ["art. 1"], outdated: true}))
    expect(view.tone).toBe("warning")
    expect(view.items).toHaveLength(1)
  })

  it("lists the citations to fix in a verified text", () => {
    const view = describeEvent(event({
      tool: "verify_citations",
      outcome: "problems",
      checked: 5,
      problems: [{citation: "art. 999 kc", reason: "unit_not_found"}],
    }))
    expect(view.title).toBe("Zweryfikował 5 cytatów przepisów w tekście")
    expect(view.detail).toBe("4 poprawne, do poprawy: 1")
    expect(view.items).toEqual(["„art. 999 kc” — takiego przepisu nie ma w akcie"])
  })

  it("gives the best search result", () => {
    const view = describeEvent(event({
      tool: "search_law", action: "search", query: "odpowiedzialność za szkodę", count: 10,
      top: {unit: "art. 415", act: KC},
    }))
    expect(view.title).toBe("Szukał przepisów: „odpowiedzialność za szkodę”")
    expect(view.detail).toBe("Najtrafniejszy wynik: art. 415 — Kodeks cywilny")
  })

  it("names the judgment found by case number", () => {
    const view = describeEvent(event({
      tool: "find_judgments", action: "case_law", case_number: "II CSK 1/24", count: 1,
      first: {case_numbers: ["II CSK 1/24"], court_type: "SUPREME", date: "2024-05-01"},
    }))
    expect(view.detail).toBe("Znalazł 1 orzeczenie, m.in. II CSK 1/24 (Sąd Najwyższy, 2024-05-01)")
  })

  it("shows a failed call without details", () => {
    expect(describeEvent(event({outcome: "error"})).tone).toBe("error")
  })
})

describe("plural", () => {
  it.each([[1, "1 cytat"], [2, "2 cytaty"], [5, "5 cytatów"], [12, "12 cytatów"], [22, "22 cytaty"], [0, "0 cytatów"]])(
    "%i", (count, expected) => expect(plural(count, "cytat", "cytaty", "cytatów")).toBe(expected),
  )
})

it("falls back for an unknown reason", () => {
  expect(reasonLabel("something_new")).toBe("nie udało się potwierdzić przepisu")
})

it("groups events by day, newest first", () => {
  const groups = groupByDay([
    event({at: "2026-12-09T10:00:00Z"}), event({at: "2026-12-09T09:00:00Z"}), event({at: "2026-12-08T10:00:00Z"}),
  ])
  expect(groups.map((g) => g.events.length)).toEqual([2, 1])
})

describe("maskActivityKey", () => {
  const key = `lb1_${"a".repeat(64)}_${"b".repeat(32)}`
  const code = `lbv1_${"c".repeat(64)}`
  it.each([
    [`https://subaro.pl/asystent/${key}`, "https://subaro.pl/asystent/[klucz]"],
    [`/asystent/${key}?x=1`, "/asystent/[klucz]?x=1"],
    [`/api/agent-activity/${key}?before=2026`, "/api/agent-activity/[klucz]?before=2026"],
    [`https://subaro.pl/asystent/${code}`, "https://subaro.pl/asystent/[klucz]"],
    [`/api/agent-activity/${code}?limit=1`, "/api/agent-activity/[klucz]?limit=1"],
    ["/substytucje-procesowe", "/substytucje-procesowe"],
    ["/asystent/start", "/asystent/start"],
    ["/asystent", "/asystent"],
    ["/asystent/starting-not-a-page", "/asystent/[klucz]"],
    [`https://subaro.pl/manage/0840b008/${"d".repeat(64)}`, "https://subaro.pl/manage/0840b008/[token]"],
    [`/substytucje-procesowe/manage-0840b008?token=${"d".repeat(64)}`, "/substytucje-procesowe/manage-0840b008?token=[token]"],
  ])("%s", (url, expected) => expect(maskActivityKey(url)).toBe(expected))
})

describe("dayLabel and timeLabel", () => {
    it("use Polish time whatever the machine's zone, so the server and the browser agree", () => {
        expect(dayLabel("2026-12-09T23:30:00Z")).toBe("10 grudnia 2026")
        expect(timeLabel("2026-12-09T23:30:00Z")).toBe("00:30")
        expect(timeLabel("2026-07-01T10:00:00Z")).toBe("12:00")
    })
})
