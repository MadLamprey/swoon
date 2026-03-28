"use client";

const STEPS = [
  "Reading your vibe...",
  "Searching Lemon8, Klook, Chope...",
  "Coordinating your evening...",
  "Plotting the night...",
];

type LoadingStepsProps = {
  currentStep: number;
};

export function LoadingSteps({ currentStep }: LoadingStepsProps) {
  return (
    <div className="w-full max-w-3xl rounded-[2rem] border border-white/10 bg-white/6 p-8 backdrop-blur-xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.4em] text-pink-100/60">Swoon in progress</p>
          <h3 className="mt-2 text-2xl font-semibold text-white">Building a cute little night out</h3>
        </div>
        <div className="flex gap-1">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)] [animation-delay:0ms]" />
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)] [animation-delay:150ms]" />
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--accent)] [animation-delay:300ms]" />
        </div>
      </div>

      <div className="space-y-4">
        {STEPS.map((step, index) => {
          const completed = index < currentStep;
          const active = index === currentStep;

          return (
            <div
              key={step}
              className={`flex items-center gap-4 rounded-2xl border px-4 py-4 transition ${
                active
                  ? "border-[var(--accent)] bg-white/12"
                  : "border-white/10 bg-black/10"
              }`}
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                  completed
                    ? "bg-[var(--accent)] text-[#35162f]"
                    : active
                      ? "bg-pink-50 text-[#35162f]"
                      : "bg-white/10 text-pink-50/55"
                }`}
              >
                {completed ? "✓" : index + 1}
              </div>
              <p
                className={`text-base ${
                  active || completed ? "text-pink-50" : "text-pink-50/45"
                }`}
              >
                {step}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
