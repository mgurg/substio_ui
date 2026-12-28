import {describe, expect, it} from "vitest"
import {apiErrorText} from "../../app/utils/apiError"

const failed = (status: number, detail?: unknown) => ({response: {status, data: {detail}}})

describe("apiErrorText", () => {
  it.each([
    [failed(404, "Legal role not found"), "Legal role not found"],
    [failed(422, [{loc: ["body", "email"], msg: "x"}]), "Sprawdź adres e-mail — wygląda na nieprawidłowy."],
    [failed(422, [{loc: ["body", "date"], msg: "x"}]), "Błąd"],
    [failed(403, "Admin key required"), "Serwer odrzucił klucz administratora. Sprawdź jego ustawienie."],
    [{response: {status: 502, data: ""}}, "Błąd"],
    [new Error("Network Error"), "Błąd"],
  ])("case %#", (error, text) => expect(apiErrorText(error, "Błąd")).toBe(text))
})
