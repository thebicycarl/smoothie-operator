import {
  comingFlavorById,
  isComingFlavorId,
  type ComingFlavorId,
} from "@/lib/coming-flavors";

export const VOTE_COOKIE = "so_flavour_vote";
export const VOTE_STORAGE_KEY = "so_flavour_vote";

export type VoteFailureCode =
  | "invalid"
  | "repeat"
  | "rate"
  | "unconfigured"
  | "rejected"
  | "network";

export type VoteResult =
  | { ok: true; flavourId: ComingFlavorId }
  | { ok: false; code: VoteFailureCode; error: string };

export type VoteAttempt = {
  flavourId: string;
  alreadyVoted: boolean;
  webhookUrl: string | undefined;
  secret: string;
  rateLimited: boolean;
  fetchImpl?: typeof fetch;
};

const STALE_SCRIPT_ERRORS = new Set([
  "missing name",
  "invalid email",
  "missing address",
  "missing suburb",
  "invalid flavour",
  "invalid stack",
  "invalid collagen",
  "invalid creatine",
  "invalid wpi",
  "invalid packs",
  "invalid repeat order",
  "price mismatch",
]);

export function voteErrorMessage(code: VoteFailureCode): string {
  switch (code) {
    case "invalid":
      return "Choose one of the four coming flavours.";
    case "repeat":
      return "You've already voted from this browser.";
    case "rate":
      return "Too many vote attempts. Please wait and try again.";
    case "unconfigured":
      return "Votes aren't being recorded yet. Your vote was not saved.";
    case "rejected":
    case "network":
      return "Your vote was not saved. Please try again.";
  }
}

export function createRateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return function limited(key: string, now = Date.now()) {
    const recent = (hits.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return true;
    }
    recent.push(now);
    hits.set(key, recent);
    return false;
  };
}

/** Best-effort. Each server instance has its own memory. */
export const voteRateLimited = createRateLimiter(8, 10 * 60 * 1000);

function staleScript(raw: string, error: string | undefined): boolean {
  if (raw.includes("doPost") || raw.includes("Script function not found")) {
    return true;
  }
  return error !== undefined && STALE_SCRIPT_ERRORS.has(error);
}

export async function recordFlavourVote(attempt: VoteAttempt): Promise<VoteResult> {
  if (!isComingFlavorId(attempt.flavourId)) {
    return { ok: false, code: "invalid", error: voteErrorMessage("invalid") };
  }
  if (attempt.alreadyVoted) {
    return { ok: false, code: "repeat", error: voteErrorMessage("repeat") };
  }
  if (attempt.rateLimited) {
    return { ok: false, code: "rate", error: voteErrorMessage("rate") };
  }
  const webhookUrl = attempt.webhookUrl?.trim();
  if (!webhookUrl) {
    return {
      ok: false,
      code: "unconfigured",
      error: voteErrorMessage("unconfigured"),
    };
  }

  const flavour = comingFlavorById(attempt.flavourId);
  if (!flavour || !isComingFlavorId(flavour.id)) {
    return { ok: false, code: "invalid", error: voteErrorMessage("invalid") };
  }

  try {
    const res = await (attempt.fetchImpl ?? fetch)(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "vote",
        flavourId: flavour.id,
        secret: attempt.secret,
      }),
      redirect: "follow",
    });
    const raw = await res.text();
    let body: { ok?: boolean; error?: string } | null = null;
    try {
      body = JSON.parse(raw) as { ok?: boolean; error?: string };
    } catch {
      body = null;
    }

    if (!res.ok || !body?.ok) {
      const code = staleScript(raw, body?.error) ? "unconfigured" : "rejected";
      return { ok: false, code, error: voteErrorMessage(code) };
    }

    return { ok: true, flavourId: flavour.id };
  } catch {
    return { ok: false, code: "network", error: voteErrorMessage("network") };
  }
}
