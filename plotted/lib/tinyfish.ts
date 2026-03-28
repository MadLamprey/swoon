import type { CandidateStop } from "@/types";

type UnknownRecord = Record<string, unknown>;

function toNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const match = value.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
    if (match) {
      const parsed = Number(match[0]);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return undefined;
}

function toStringArray(value: unknown): string[] | undefined {
  if (Array.isArray(value)) {
    const items = value.map((item) => String(item).trim()).filter(Boolean);
    return items.length > 0 ? items : undefined;
  }

  if (typeof value === "string" && value.trim()) {
    return value
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return undefined;
}

function pickString(record: UnknownRecord, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return undefined;
}

export async function runTinyFishAgent(url: string, goal: string): Promise<string> {
  const response = await fetch("https://agent.tinyfish.ai/v1/automation/run-sse", {
    method: "POST",
    headers: {
      "X-API-Key": process.env.TINYFISH_API_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, goal }),
  });

  if (!response.ok || !response.body) {
    throw new Error(`TinyFish request failed with status ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let result = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);

    for (const line of chunk.split("\n")) {
      if (!line.startsWith("data: ")) continue;

      try {
        const data = JSON.parse(line.slice(6)) as UnknownRecord;
        if (typeof data.result === "string") result = data.result;
        if (typeof data.output === "string") result = data.output;
      } catch {
        continue;
      }
    }
  }

  return result;
}

export function safeParseCandidates(raw: string): CandidateStop[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? normalizeCandidates(parsed) : [];
  } catch {
    return [];
  }
}

export function normalizeCandidate(
  value: unknown,
  defaults: Pick<CandidateStop, "kind" | "source">,
): CandidateStop | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as UnknownRecord;
  const name = pickString(record, ["name", "title", "venue", "restaurant"]);
  const description =
    pickString(record, ["description", "summary", "vibe_description", "vibe"]) ??
    "A strong match for the requested vibe.";

  if (!name) {
    return null;
  }

  const area = pickString(record, ["area", "location", "district", "neighborhood"]);
  const address = pickString(record, ["address", "full_address"]);
  const bookingUrl = pickString(record, ["booking_url", "url", "link"]);
  const duration = pickString(record, ["duration", "length"]);
  const price =
    toNumber(record.price_per_person) ??
    toNumber(record.price) ??
    toNumber(record.estimated_price_per_person) ??
    toNumber(record.price_range);
  const timeOptions = toStringArray(
    record.time_options ?? record.available_times ?? record.available_time_slots,
  );
  const lat = toNumber(record.lat ?? record.latitude);
  const lng = toNumber(record.lng ?? record.longitude);

  return {
    name,
    kind: defaults.kind,
    description,
    area,
    address,
    price_per_person: price,
    time_options: timeOptions,
    duration,
    booking_url: bookingUrl,
    source: defaults.source,
    lat,
    lng,
    metadata: record,
  };
}

export function normalizeCandidates(values: unknown[]): CandidateStop[] {
  return values.filter(Boolean).flatMap((value) => {
    if (!value || typeof value !== "object") {
      return [];
    }

    const record = value as UnknownRecord;
    const source =
      record.source === "lemon8" || record.source === "klook" || record.source === "chope"
        ? record.source
        : "lemon8";
    const kind =
      record.kind === "venue" || record.kind === "activity" || record.kind === "restaurant"
        ? record.kind
        : source === "chope"
          ? "restaurant"
          : source === "klook"
            ? "activity"
            : "venue";

    const candidate = normalizeCandidate(value, { kind, source });
    return candidate ? [candidate] : [];
  });
}
