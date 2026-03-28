"use client";

import { useEffect, useMemo, useState } from "react";
import { LoadingSteps } from "@/components/LoadingSteps";
import { MapView } from "@/components/MapView";
import { ResultCard } from "@/components/ResultCard";
import { SearchInput } from "@/components/SearchInput";
import { buildDemoItinerary, STARTER_PROMPTS } from "@/lib/demo-data";
import type {
  ParsedPrompt,
  SwoonItinerary,
  SearchResultsResponse,
} from "@/types";

type AppStep = "input" | "loading" | "result" | "error";

type HomePageClientProps = {
  isDemo: boolean;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${url}`);
  }

  return response.json() as Promise<T>;
}

export function HomePageClient({ isDemo }: HomePageClientProps) {
  const [step, setStep] = useState<AppStep>("input");
  const [loadingStep, setLoadingStep] = useState(0);
  const [prompt, setPrompt] = useState("");
  const [parsedPrompt, setParsedPrompt] = useState<ParsedPrompt | null>(null);
  const [itinerary, setItinerary] = useState<SwoonItinerary | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const budgetDelta = useMemo(() => {
    if (!parsedPrompt || !itinerary) return null;
    return parsedPrompt.budget - itinerary.total_cost;
  }, [itinerary, parsedPrompt]);

  useEffect(() => {
    if (step !== "loading") return;

    const interval = window.setInterval(() => {
      setLoadingStep((current) => (current < 3 ? current + 1 : current));
    }, 900);

    return () => window.clearInterval(interval);
  }, [step]);

  async function handleSubmit(nextPrompt: string) {
    try {
      setPrompt(nextPrompt);
      setErrorMessage(null);
      setItinerary(null);
      setParsedPrompt(null);
      setLoadingStep(0);
      setStep("loading");

      const parsed = await postJson<ParsedPrompt>("/api/parse-prompt", {
        prompt: nextPrompt,
      });
      setParsedPrompt(parsed);
      setLoadingStep(1);

      if (isDemo) {
        await sleep(1800);
        setItinerary(buildDemoItinerary(parsed));
        setLoadingStep(3);
        await sleep(300);
        setStep("result");
        return;
      }

      const [lemon8, klook, chope] = await Promise.all([
        postJson<SearchResultsResponse>("/api/search-lemon8", {
          search_query: parsed.search_query,
          vibe: parsed.vibe,
          area: parsed.area,
        }),
        postJson<SearchResultsResponse>("/api/search-klook", {
          search_query: parsed.search_query,
          area: parsed.area,
          budget: parsed.budget,
          pax: parsed.pax,
        }),
        postJson<SearchResultsResponse>("/api/search-chope", {
          area: parsed.area,
          time: parsed.time,
          pax: parsed.pax,
          budget: parsed.budget,
        }),
      ]);

      setLoadingStep(2);

      const coordinated = await postJson<SwoonItinerary>("/api/coordinate", {
        parsed_prompt: parsed,
        lemon8_results: lemon8.results,
        klook_results: klook.results,
        chope_results: chope.results,
      });

      setLoadingStep(3);
      await sleep(250);
      setItinerary(coordinated);
      setStep("result");
    } catch (error) {
      console.error(error);
      setErrorMessage("Something broke while planning your night. Try demo mode or another prompt.");
      setStep("error");
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[var(--bg)] text-[var(--foreground)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,190,214,0.38),transparent_26%),radial-gradient(circle_at_85%_18%,_rgba(255,233,165,0.28),transparent_24%),radial-gradient(circle_at_50%_100%,_rgba(255,255,255,0.16),transparent_28%),linear-gradient(135deg,#231126_0%,#3a1d43_42%,#16213a_100%)]" />
      <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.35)_1px,transparent_0)] [background-size:28px_28px]" />
      <div className="absolute -left-16 top-28 h-44 w-44 rounded-full bg-[var(--accent-soft)]/35 blur-3xl" />
      <div className="absolute right-10 top-18 h-52 w-52 rounded-full bg-[var(--accent)]/20 blur-3xl" />

      <section className="relative mx-auto flex min-h-screen max-w-[1500px] flex-col px-8 py-10">
        <header className="mb-12 flex items-center justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.45em] text-pink-100/70">Cute date planner</p>
            <h1 className="mt-3 text-5xl font-semibold tracking-[-0.08em] text-white md:text-6xl">
              Swoon
            </h1>
          </div>
          <div className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm text-pink-50 shadow-[0_10px_30px_rgba(0,0,0,0.18)]">
            {isDemo ? "Demo mode" : "Live mode"}
          </div>
        </header>

        {step === "input" || step === "loading" || step === "error" ? (
          <div className="flex flex-1 flex-col items-center justify-center pb-20">
            <div className="mb-12 max-w-3xl text-center">
              <p className="font-mono text-sm uppercase tracking-[0.35em] text-[var(--accent)]">
                Describe the vibe. Swoon does the rest.
              </p>
              <h2 className="mt-6 text-5xl font-semibold leading-tight tracking-[-0.06em] text-white">
                Sweet little date plans with flirty timing, smart picks, and a route already drawn.
              </h2>
            </div>

            <SearchInput
              initialValue={prompt}
              onSubmit={handleSubmit}
              starterPrompts={STARTER_PROMPTS}
              disabled={step === "loading"}
            />

            {step === "loading" ? (
              <div className="mt-10 w-full max-w-3xl">
                <LoadingSteps currentStep={loadingStep} />
              </div>
            ) : null}

            {step === "error" ? (
              <div className="mt-8 rounded-[1.5rem] border border-rose-200/30 bg-rose-300/12 px-5 py-4 text-sm text-rose-50 shadow-[0_20px_50px_rgba(0,0,0,0.18)]">
                {errorMessage}
              </div>
            ) : null}
          </div>
        ) : null}

        {step === "result" && itinerary ? (
          <div className="grid flex-1 grid-cols-[1.6fr_1fr] gap-8">
            <div className="min-h-[70vh]">
              <MapView
                activity={itinerary.activity}
                restaurant={itinerary.restaurant}
                travelTime={itinerary.travel_time_between}
              />
            </div>

            <div className="flex flex-col gap-6">
              <div className="rounded-[2rem] border border-white/15 bg-white/10 p-6 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.18)]">
                <p className="font-mono text-xs uppercase tracking-[0.35em] text-pink-100/65">Your vibe note</p>
                <p className="mt-3 text-lg leading-8 text-pink-50">{prompt}</p>
              </div>

              {itinerary.status === "fallback" ? (
                <div className="rounded-[2rem] border border-white/15 bg-white/10 p-6 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.18)]">
                  <p className="font-mono text-sm uppercase tracking-[0.3em] text-pink-100/65">Try again</p>
                  <h3 className="mt-4 text-2xl font-semibold text-white">
                    {itinerary.fallback_message ||
                      "We couldn't find a perfect match — try adjusting your budget or area."}
                  </h3>
                  <p className="mt-4 text-sm leading-7 text-pink-50/75">
                    Try nudging the budget up, picking a tighter area, or using one of the starter prompts below.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {STARTER_PROMPTS.map((starterPrompt) => (
                      <button
                        key={starterPrompt}
                        type="button"
                        onClick={() => handleSubmit(starterPrompt)}
                        className="rounded-full border border-white/15 bg-white/8 px-4 py-2 text-sm text-pink-50/85 transition hover:border-[var(--accent)] hover:bg-white/15 hover:text-white"
                      >
                        {starterPrompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {itinerary.activity ? <ResultCard label="Stop 1" stop={itinerary.activity} /> : null}
                  {itinerary.restaurant ? <ResultCard label="Stop 2" stop={itinerary.restaurant} /> : null}

                  <div className="rounded-[2rem] border border-white/15 bg-white/10 p-6 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.18)]">
                    <p className="font-mono text-xs uppercase tracking-[0.35em] text-pink-100/65">Why this works</p>
                    <p className="mt-4 text-sm leading-7 text-pink-50/88">{itinerary.why_this_works}</p>
                    {parsedPrompt ? (
                      <p className="mt-6 text-sm text-pink-50">
                        Total estimated spend: S${itinerary.total_cost} for {parsedPrompt.pax}{" "}
                        {parsedPrompt.pax === 1 ? "person" : "people"}
                        {budgetDelta !== null ? (
                          <>
                            {" "}
                            —{" "}
                            {budgetDelta >= 0
                              ? `S$${budgetDelta} under budget`
                              : `S$${Math.abs(budgetDelta)} over budget`}
                          </>
                        ) : null}
                      </p>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
