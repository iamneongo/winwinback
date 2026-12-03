import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isMobileWriteAllowed,
  mobilePage,
  mobileDate,
  readMobileJson,
} from "../src/lib/mobile/request";

describe("mobile customer API boundary", () => {
  it("validates Vietnam calendar date boundaries", () => {
    assert.equal(mobileDate("2026-02-31"), null);
    assert.equal(mobileDate("not-a-date"), null);
    assert.equal(
      mobileDate("2026-12-01")?.toISOString(),
      "2026-11-30T17:00:00.000Z",
    );
    assert.equal(
      mobileDate("2026-12-01", true)?.toISOString(),
      "2026-12-01T16:59:59.999Z",
    );
  });
  it("rejects absent, hostile and lookalike browser origins", () => {
    for (const origin of [
      null,
      "https://evil.example",
      "winwinback://evil",
      "winwinback://.evil.example",
      "null",
    ]) {
      const headers = origin ? { origin } : undefined;
      assert.equal(
        isMobileWriteAllowed(
          new Request("https://winwin.example/api/mobile/withdraw", {
            headers,
          }),
        ),
        false,
      );
    }
  });
  it("allows the app's exact origin and configured web origin", () => {
    assert.equal(
      isMobileWriteAllowed(
        new Request("https://winwin.example/api/mobile/withdraw", {
          headers: { origin: "winwinback://" },
        }),
      ),
      true,
    );
    const previous = process.env.BETTER_AUTH_URL;
    try {
      process.env.BETTER_AUTH_URL = "https://winwin.example";
      assert.equal(
        isMobileWriteAllowed(
          new Request("http://internal:3000/api/mobile/profile", {
            headers: { origin: "https://winwin.example" },
          }),
        ),
        true,
      );
      assert.equal(
        isMobileWriteAllowed(
          new Request("http://internal:3000/api/mobile/profile", {
            headers: { origin: "http://internal:3000" },
          }),
        ),
        false,
      );
    } finally {
      if (previous === undefined) delete process.env.BETTER_AUTH_URL;
      else process.env.BETTER_AUTH_URL = previous;
    }
  });
  it("normalizes hostile pagination input to bounded integers", () => {
    for (const value of [
      null,
      "",
      "NaN",
      "Infinity",
      "-1",
      "0",
      "1.5",
      "9007199254740992",
    ])
      assert.equal(mobilePage(value), 1);
    assert.equal(mobilePage("7"), 7);
    assert.equal(mobilePage("999999"), 100_000);
  });
  it("bounds streamed payload bytes and rejects malformed JSON", async () => {
    const request = (body: string) =>
      new Request("https://winwin.example/api/mobile/profile", {
        method: "POST",
        body,
      });
    assert.deepEqual(await readMobileJson(request('{"name":"Nguyễn"}')), {
      name: "Nguyễn",
    });
    await assert.rejects(readMobileJson(request("{broken")), SyntaxError);
    await assert.rejects(
      readMobileJson(request('{"name":"Nguyễn"}'), 10),
      /BODY_TOO_LARGE/,
    );
  });
});
