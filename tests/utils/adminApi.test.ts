import {describe, expect, it} from "vitest"
import {isAdminRoute} from "../../app/utils/adminApi"

const id = "0840b008-4660-4772-81f1-1e5cbf4de7b3"

describe("isAdminRoute", () => {
  it.each([
    ["GET", "/offers/raw"],
    ["GET", `/offers/raw/${id}`],
    ["GET", `/offers/${id}/similar`],
    ["POST", "/offers"],
    ["PATCH", `/offers/${id}`],
  ])("forwards %s %s", (method, path) => expect(isAdminRoute(method, path)).toBe(true))

  it.each([
    ["DELETE", `/offers/${id}`],
    ["POST", "/places"],
    ["GET", "/offers/raw/../../places"],
    ["GET", "//evil.example/offers/raw"],
    ["PATCH", `/offers/${id}/x`],
  ])("refuses %s %s", (method, path) => expect(isAdminRoute(method, path)).toBe(false))
})
