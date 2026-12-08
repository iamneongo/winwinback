import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, readApiResponse } from "../src/api-response";

test("HTML proxy errors preserve HTTP status instead of becoming a parse/network failure", async () => {
  for (const status of [401, 429, 502]) {
    await assert.rejects(
      readApiResponse(new Response("<!doctype html>error", { status })),
      (error: unknown) =>
        error instanceof ApiError &&
        error.status === status &&
        !error.message.includes("doctype"),
    );
  }
});
test("invalid successful JSON never reaches screen renderers", async () => {
  for (const body of ["null", "[]", '"unexpected"', "<!doctype html>"])
    await assert.rejects(
      readApiResponse(new Response(body)),
      /dữ liệu không hợp lệ/,
    );
  assert.deepEqual(await readApiResponse(Response.json({ items: [] })), {
    items: [],
  });
});
test("server error feedback remains available to the existing UI", async () => {
  await assert.rejects(
    readApiResponse(
      Response.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 }),
    ),
    (error: unknown) =>
      error instanceof ApiError &&
      error.status === 400 &&
      error.message === "Yêu cầu không hợp lệ",
  );
});
