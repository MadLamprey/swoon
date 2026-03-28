"use client";

import { useState } from "react";

type SearchInputProps = {
  initialValue?: string;
  onSubmit: (prompt: string) => void;
  starterPrompts: readonly string[];
  disabled?: boolean;
};

export function SearchInput({
  initialValue = "",
  onSubmit,
  starterPrompts,
  disabled = false,
}: SearchInputProps) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!value.trim() || disabled) return;
    onSubmit(value.trim());
  };

  return (
    <div className="w-full max-w-4xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-[2.25rem] border border-white/15 bg-white/12 p-4 shadow-[0_30px_100px_rgba(32,10,38,0.32)] backdrop-blur-xl">
          <div className="mb-4 flex items-center gap-2 px-4 pt-2 font-mono text-xs uppercase tracking-[0.3em] text-pink-100/70">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-pink-300" />
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-200" />
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-white/70" />
            Love note to planner
          </div>
          <textarea
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Something chill and artsy, dinner after, near city hall, Saturday 8pm, $120 for two..."
            className="min-h-36 w-full resize-none bg-transparent p-4 text-lg leading-8 text-pink-50 outline-none placeholder:text-pink-100/38"
            disabled={disabled}
          />
          <div className="flex items-center justify-between border-t border-white/10 px-4 pt-4">
            <p className="max-w-xl text-sm text-pink-50/72">
              Describe the vibe. Swoon does the rest.
            </p>
            <button
              type="submit"
              disabled={disabled || !value.trim()}
              className="rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[#35162f] shadow-[0_10px_25px_rgba(255,190,214,0.28)] transition hover:bg-[var(--accent-strong)] hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-stone-700 disabled:text-stone-400"
            >
              Make me swoon →
            </button>
          </div>
        </div>
      </form>

      <div className="mt-6 flex flex-wrap gap-3">
        {starterPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={disabled}
            onClick={() => {
              setValue(prompt);
              onSubmit(prompt);
            }}
            className="rounded-full border border-white/15 bg-white/8 px-4 py-2 text-left text-sm text-pink-50/85 transition hover:border-[var(--accent)] hover:bg-white/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
