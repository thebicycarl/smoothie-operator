import assert from "node:assert/strict";
import test from "node:test";
import { createRateLimiter, recordFlavourVote } from "./flavour-vote";

const GREEN = "ultimate-green-fuel";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("rejects an id that is not one of the four coming flavours", async () => {
  let called = false;
  const result = await recordFlavourVote({
    flavourId: "black-forest-powerhouse",
    alreadyVoted: false,
    webhookUrl: "http://sheets.example/exec",
    secret: "",
    rateLimited: false,
    fetchImpl: async () => {
      called = true;
      return jsonResponse(200, { ok: true });
    },
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.code, "invalid");
  assert.equal(called, false);
});

test("does not call the webhook when this browser already voted", async () => {
  let called = false;
  const result = await recordFlavourVote({
    flavourId: GREEN,
    alreadyVoted: true,
    webhookUrl: "http://sheets.example/exec",
    secret: "",
    rateLimited: false,
    fetchImpl: async () => {
      called = true;
      return jsonResponse(200, { ok: true });
    },
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.code, "repeat");
  assert.equal(called, false);
});

test("stops when the rate limit is already tripped", async () => {
  const result = await recordFlavourVote({
    flavourId: GREEN,
    alreadyVoted: false,
    webhookUrl: "http://sheets.example/exec",
    secret: "",
    rateLimited: true,
    fetchImpl: async () => jsonResponse(200, { ok: true }),
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.code, "rate");
});

test("refuses to pretend a vote was saved when the webhook URL is unset", async () => {
  let called = false;
  const result = await recordFlavourVote({
    flavourId: GREEN,
    alreadyVoted: false,
    webhookUrl: "  ",
    secret: "",
    rateLimited: false,
    fetchImpl: async () => {
      called = true;
      return jsonResponse(200, { ok: true });
    },
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.code, "unconfigured");
    assert.match(result.error, /not saved/);
  }
  assert.equal(called, false);
});

test("records a vote when the sheet accepts it", async () => {
  const seen: unknown[] = [];
  const result = await recordFlavourVote({
    flavourId: "sunrise-flame",
    alreadyVoted: false,
    webhookUrl: "http://127.0.0.1:9/exec",
    secret: "s",
    rateLimited: false,
    fetchImpl: async (_url, init) => {
      seen.push(JSON.parse(String(init?.body)));
      return jsonResponse(200, { ok: true });
    },
  });
  assert.deepEqual(result, { ok: true, flavourId: "sunrise-flame" });
  assert.deepEqual(seen, [
    { action: "vote", flavourId: "sunrise-flame", secret: "s" },
  ]);
});

test("reports a stale order-only script as not recorded", async () => {
  const result = await recordFlavourVote({
    flavourId: GREEN,
    alreadyVoted: false,
    webhookUrl: "http://sheets.example/exec",
    secret: "",
    rateLimited: false,
    fetchImpl: async () => jsonResponse(200, { ok: false, error: "missing name" }),
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.code, "unconfigured");
    assert.match(result.error, /not saved/);
  }
});

test("reports a script error page as not recorded", async () => {
  const result = await recordFlavourVote({
    flavourId: GREEN,
    alreadyVoted: false,
    webhookUrl: "http://sheets.example/exec",
    secret: "",
    rateLimited: false,
    fetchImpl: async () =>
      new Response("<html>Script function not found: doPost</html>", { status: 200 }),
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.code, "unconfigured");
});

test("reports a rejected vote without treating it as saved", async () => {
  const result = await recordFlavourVote({
    flavourId: GREEN,
    alreadyVoted: false,
    webhookUrl: "http://sheets.example/exec",
    secret: "",
    rateLimited: false,
    fetchImpl: async () => jsonResponse(500, { ok: false, error: "sheet locked" }),
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.code, "rejected");
});

test("reports a network failure", async () => {
  const result = await recordFlavourVote({
    flavourId: GREEN,
    alreadyVoted: false,
    webhookUrl: "http://sheets.example/exec",
    secret: "",
    rateLimited: false,
    fetchImpl: async () => {
      throw new Error("connect ECONNREFUSED");
    },
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.code, "network");
});

test("rate limiter allows a burst then blocks", () => {
  const limited = createRateLimiter(2, 1_000);
  assert.equal(limited("a", 0), false);
  assert.equal(limited("a", 10), false);
  assert.equal(limited("a", 20), true);
  assert.equal(limited("b", 20), false);
  assert.equal(limited("a", 1_001), false);
});
