"use client";

import { useEffect, useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitFlavourVote, type VoteState } from "@/app/actions";
import { COMING_FLAVORS, comingFlavorById } from "@/lib/coming-flavors";
import { VOTE_STORAGE_KEY } from "@/lib/flavour-vote";

const initialState: VoteState = { success: false };

function VoteButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-terracotta px-6 text-sm font-bold text-cream transition duration-300 ease-in-out hover:bg-terracotta-dark disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? "Sending vote…" : "Vote for this flavour"}
    </button>
  );
}

export default function FlavourVote() {
  const [state, formAction] = useFormState(submitFlavourVote, initialState);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(VOTE_STORAGE_KEY);
    if (stored && comingFlavorById(stored)) setSavedId(stored);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!state.success || !state.flavourId) return;
    window.localStorage.setItem(VOTE_STORAGE_KEY, state.flavourId);
    setSavedId(state.flavourId);
  }, [state.success, state.flavourId]);

  const voted = comingFlavorById(savedId ?? "");

  return (
    <section id="flavours" className="px-5 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <h2 className="font-display text-4xl font-semibold tracking-tight text-terracotta-dark sm:text-5xl">
          New flavours coming soon
        </h2>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink/75">
          Four blends are already formulated and not on sale yet. Vote for the
          one you want released next. Black Forest Powerhouse is the flavour
          you can order above. Each serve is still two pouches.
        </p>

        {voted ? (
          <p
            className="mt-6 rounded-2xl border border-brown/15 bg-cream-card px-4 py-3 text-sm font-semibold text-terracotta-dark"
            role="status"
          >
            Vote recorded for {voted.name}. Thanks.
          </p>
        ) : (
          <form action={formAction} className="mt-8">
            <fieldset disabled={!ready}>
              <legend className="sr-only">Choose the next flavour</legend>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {COMING_FLAVORS.map((flavor) => (
                  <label
                    key={flavor.id}
                    className="flex cursor-pointer flex-col rounded-3xl border border-brown/15 bg-cream-card p-5 has-[:checked]:border-terracotta has-[:checked]:ring-2 has-[:checked]:ring-terracotta/40"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="inline-block rounded-full bg-cream-deep px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-ink/60">
                        Coming soon
                      </span>
                      <input
                        type="radio"
                        name="flavourId"
                        value={flavor.id}
                        required
                        className="mt-1 h-4 w-4 accent-terracotta"
                      />
                    </span>
                    <span className="mt-3 font-display text-xl font-semibold leading-tight text-terracotta-dark">
                      {flavor.name}
                    </span>
                    <span className="mt-3 text-xs font-bold uppercase tracking-widest text-terracotta">
                      Frozen fruit and veg pouch
                    </span>
                    <span className="mt-1 text-sm leading-relaxed text-ink/75">
                      {flavor.frozen.join(", ")}
                    </span>
                    <span className="mt-3 text-xs font-bold uppercase tracking-widest text-terracotta">
                      Dry powders and seeds pouch
                    </span>
                    <span className="mt-1 text-sm leading-relaxed text-ink/75">
                      {flavor.dry.join(", ")}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-6 flex flex-col items-start gap-3">
              <VoteButton />
              <p className="text-xs leading-relaxed text-ink/60">
                One vote from this browser. No email.
              </p>
              {state.error ? (
                <p className="text-sm font-semibold text-terracotta-dark" role="alert">
                  {state.error}
                </p>
              ) : null}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
