"use client";

import type { ItineraryActivity, ItineraryRestaurant } from "@/types";

type ResultCardProps = {
  label: string;
  stop: ItineraryActivity | ItineraryRestaurant;
};

function sourceLabel(source: string) {
  if (source === "klook") return "Klook";
  if (source === "chope") return "Chope";
  return "Lemon8";
}

function buttonLabel(source: string) {
  if (source === "chope") return "Reserve on Chope →";
  if (source === "klook") return "Book on Klook →";
  return "View on Lemon8 →";
}

export function ResultCard({ label, stop }: ResultCardProps) {
  const time = "start_time" in stop ? stop.start_time : stop.reservation_time;
  const duration = "duration" in stop ? stop.duration : stop.cuisine;
  const description = stop.description || ("cuisine" in stop ? stop.cuisine : "");

  return (
    <article className="rounded-[2rem] border border-white/15 bg-white/10 p-6 shadow-[0_24px_70px_rgba(35,17,38,0.24)] backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between">
        <span className="rounded-full border border-white/15 bg-white/8 px-3 py-1 font-mono text-xs uppercase tracking-[0.2em] text-pink-100/75">
          {label}
        </span>
        <span className="rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-pink-50">
          {sourceLabel(stop.source)}
        </span>
      </div>

      <h3 className="text-2xl font-semibold text-white">{stop.name}</h3>

      <p className="mt-3 text-sm text-pink-50/82">
        {time} • {duration} • S${stop.price_per_person}/pax
      </p>

      <p className="mt-4 text-sm leading-7 text-pink-50/68">{description}</p>

      <a
        href={stop.booking_url}
        target="_blank"
        rel="noreferrer"
        className="mt-6 inline-flex rounded-full border border-[var(--accent)] bg-[var(--accent)]/10 px-4 py-2 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[#35162f]"
      >
        {buttonLabel(stop.source)}
      </a>
    </article>
  );
}
