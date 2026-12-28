import {describe, expect, it} from "vitest"
import {isPrivatePage, maskSecrets} from "../../app/utils/sentryPrivacy"

const token = "a".repeat(64)

describe("isPrivatePage", () => {
  it.each([
    [`/manage/0840b008/${token}`, true],
    [`/asystent/lbv1_${token}`, true],
    ["/asystent/start", false],
    ["/asystent", false],
    ["/raw/0840b008", false],
  ])("%s", (path, expected) => expect(isPrivatePage(path)).toBe(expected))
})

describe("maskSecrets", () => {
  it("masks credentials at any depth and survives cycles", () => {
    const event: Record<string, unknown> = {
      transaction: "/manage/:uuid()/:token()",
      spans: [{data: {"params.token": token, url: `https://subaro.pl/manage/0840b008/${token}`}}],
      extra: {key: `lb1_${token}_${"b".repeat(32)}`, count: 3},
    }
    event.self = event
    maskSecrets(event)
    expect(event.spans).toEqual([{data: {"params.token": "[token]", url: "https://subaro.pl/manage/0840b008/[token]"}}])
    expect(event.extra).toEqual({key: "[token]", count: 3})
  })
})
