import { NextResponse } from "next/server";
import type {
  CandidateStop,
  ItineraryActivity,
  ItineraryRestaurant,
  ParsedPrompt,
  SwoonItinerary,
} from "@/types";

type CoordinateBody = {
  parsed_prompt?: ParsedPrompt;
  lemon8_results?: CandidateStop[];
  klook_results?: CandidateStop[];
  chope_results?: CandidateStop[];
};

type LatLng = { lat: number; lng: number };

const SINGAPORE_COORDS: Record<string, LatLng> = {
  singapore: { lat: 1.3521, lng: 103.8198 },
  "tiong bahru": { lat: 1.2852, lng: 103.8263 },
  "city hall": { lat: 1.2932, lng: 103.8523 },
  "marina bay": { lat: 1.2834, lng: 103.8607 },
  "clarke quay": { lat: 1.2906, lng: 103.8460 },
  "robertson quay": { lat: 1.2906, lng: 103.8386 },
  "telok ayer": { lat: 1.2815, lng: 103.8484 },
  "keong saik": { lat: 1.2802, lng: 103.8435 },
};

function extractJson(content: string): SwoonItinerary | null {
  try {
    return JSON.parse(content) as SwoonItinerary;
  } catch {
    return null;
  }
}

function parseTimeToken(token: string | undefined, fallbackHour: number): number {
  if (!token) return fallbackHour * 60;
  const normalized = token.toLowerCase();
  const match = normalized.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/);

  if (!match) {
    return fallbackHour * 60;
  }

  let hour = Number(match[1]);
  const minute = Number(match[2] ?? "0");
  const meridiem = match[3];

  if (meridiem === "pm" && hour < 12) hour += 12;
  if (meridiem === "am" && hour === 12) hour = 0;

  return hour * 60 + minute;
}

function coordsForStop(stop: CandidateStop, fallbackArea: string): LatLng {
  if (typeof stop.lat === "number" && typeof stop.lng === "number") {
    return { lat: stop.lat, lng: stop.lng };
  }

  const haystack = `${stop.address ?? ""} ${stop.area ?? ""} ${fallbackArea}`.toLowerCase();
  const areaMatch = Object.keys(SINGAPORE_COORDS).find((area) => haystack.includes(area));

  return areaMatch ? SINGAPORE_COORDS[areaMatch] : SINGAPORE_COORDS.singapore;
}

function toActivity(stop: CandidateStop, fallbackArea: string): ItineraryActivity {
  const coords = coordsForStop(stop, fallbackArea);

  return {
    name: stop.name,
    description: stop.description,
    price_per_person: stop.price_per_person ?? 0,
    start_time: stop.time_options?.[0] ?? "7:00 PM",
    duration: stop.duration ?? "1.5 hours",
    address: stop.address ?? stop.area ?? fallbackArea,
    source: stop.source === "lemon8" ? "lemon8" : "klook",
    booking_url: stop.booking_url ?? "#",
    lat: coords.lat,
    lng: coords.lng,
  };
}

function toRestaurant(stop: CandidateStop, fallbackArea: string): ItineraryRestaurant {
  const coords = coordsForStop(stop, fallbackArea);
  const cuisine =
    typeof stop.metadata?.cuisine === "string"
      ? stop.metadata.cuisine
      : typeof stop.metadata?.cuisine_type === "string"
        ? stop.metadata.cuisine_type
        : "Restaurant";

  return {
    name: stop.name,
    cuisine,
    description: stop.description,
    price_per_person: stop.price_per_person ?? 0,
    reservation_time: stop.time_options?.[0] ?? "9:00 PM",
    address: stop.address ?? stop.area ?? fallbackArea,
    source: "chope",
    booking_url: stop.booking_url ?? "#",
    lat: coords.lat,
    lng: coords.lng,
  };
}

function fallbackItinerary(message: string): SwoonItinerary {
  return {
    status: "fallback",
    activity: null,
    restaurant: null,
    total_cost: 0,
    travel_time_between: "",
    why_this_works: "",
    fallback_message: message,
  };
}

function scorePair(
  activity: CandidateStop,
  restaurant: CandidateStop,
  parsedPrompt: ParsedPrompt,
): number {
  const totalCost = ((activity.price_per_person ?? 0) + (restaurant.price_per_person ?? 0)) * parsedPrompt.pax;
  const budgetScore = totalCost <= parsedPrompt.budget ? 30 : -100;
  const vibeWords = parsedPrompt.vibe.toLowerCase().split(/\s+/).filter(Boolean);
  const combinedText = `${activity.description} ${restaurant.description} ${activity.name} ${restaurant.name}`.toLowerCase();
  const vibeScore = vibeWords.reduce(
    (score, word) => (combinedText.includes(word) ? score + 4 : score),
    0,
  );
  const areaText = `${activity.area ?? ""} ${activity.address ?? ""} ${restaurant.area ?? ""} ${restaurant.address ?? ""}`.toLowerCase();
  const proximityScore = areaText.includes(parsedPrompt.area.toLowerCase()) ? 25 : 10;
  const activityEnd = parseTimeToken(activity.time_options?.[0], 19) + 90;
  const dinnerStart = parseTimeToken(restaurant.time_options?.[0] ?? parsedPrompt.time, 21);
  const timeScore = activityEnd + 30 <= dinnerStart ? 25 : -20;
  const sourceScore = activity.source === "klook" ? 12 : 4;

  return budgetScore + vibeScore + proximityScore + timeScore + sourceScore;
}

function buildHeuristicItinerary(
  parsedPrompt: ParsedPrompt,
  lemon8Results: CandidateStop[],
  klookResults: CandidateStop[],
  chopeResults: CandidateStop[],
): SwoonItinerary {
  const activityPool = klookResults.length > 0 ? klookResults : lemon8Results;

  if (activityPool.length === 0 || chopeResults.length === 0) {
    return fallbackItinerary(
      "We couldn't find a perfect match — try adjusting your budget or area.",
    );
  }

  let bestPair:
    | { activity: CandidateStop; restaurant: CandidateStop; score: number }
    | null = null;

  for (const activity of activityPool) {
    for (const restaurant of chopeResults) {
      const score = scorePair(activity, restaurant, parsedPrompt);
      if (!bestPair || score > bestPair.score) {
        bestPair = { activity, restaurant, score };
      }
    }
  }

  if (!bestPair || bestPair.score < 0) {
    return fallbackItinerary(
      "We couldn't find a perfect match — try adjusting your budget or area.",
    );
  }

  const activity = toActivity(bestPair.activity, parsedPrompt.area);
  const restaurant = toRestaurant(bestPair.restaurant, parsedPrompt.area);
  const totalCost = (activity.price_per_person + restaurant.price_per_person) * parsedPrompt.pax;

  return {
    status: "ok",
    activity,
    restaurant,
    total_cost: totalCost,
    travel_time_between: "10-15 min by car",
    why_this_works: `This pairing keeps the night around ${parsedPrompt.area}, stays aligned with a ${parsedPrompt.vibe} mood, and lands dinner after the activity with enough breathing room to feel easy rather than rushed.`,
  };
}

async function openAiCoordinate(
  parsedPrompt: ParsedPrompt,
  lemon8Results: CandidateStop[],
  klookResults: CandidateStop[],
  chopeResults: CandidateStop[],
): Promise<SwoonItinerary | null> {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are a date night planning coordinator for Singapore. Pick the best combination of one activity and one restaurant.

Rules:
- Total cost (activity + dinner) must be under the budget
- Both stops should be geographically close (same area or nearby)
- Activity must end at least 30 minutes before dinner reservation
- Both must match the requested vibe
- Prefer Klook for activities; use Lemon8 venues as fallback if Klook results are weak
- If no valid combination exists, return status: "fallback"

For lat/lng: estimate based on Singapore address/area if not provided. Use known Singapore coordinates.

Return ONLY JSON:
{
  "status": "ok" | "fallback",
  "activity": { name, description, price_per_person, start_time, duration, address, source, booking_url, lat, lng } | null,
  "restaurant": { name, cuisine, description, price_per_person, reservation_time, address, source, booking_url, lat, lng } | null,
  "total_cost": number,
  "travel_time_between": string,
  "why_this_works": string,
  "fallback_message": string
}`,
        },
        {
          role: "user",
          content: JSON.stringify({
            parsed_prompt: parsedPrompt,
            lemon8_results: lemon8Results,
            klook_results: klookResults,
            chope_results: chopeResults,
          }),
        },
      ],
    }),
  });

  if (!response.ok) {
    console.error("OpenAI coordinate failed", await response.text());
    return null;
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const parsed = extractJson(data.choices?.[0]?.message?.content ?? "");
  return parsed;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CoordinateBody;
    const parsedPrompt = body.parsed_prompt;

    if (!parsedPrompt) {
      return NextResponse.json(
        { error: "parsed_prompt is required" },
        { status: 400 },
      );
    }

    const lemon8Results = Array.isArray(body.lemon8_results) ? body.lemon8_results : [];
    const klookResults = Array.isArray(body.klook_results) ? body.klook_results : [];
    const chopeResults = Array.isArray(body.chope_results) ? body.chope_results : [];

    const openAiResult = await openAiCoordinate(
      parsedPrompt,
      lemon8Results,
      klookResults,
      chopeResults,
    );

    if (openAiResult) {
      return NextResponse.json(openAiResult);
    }

    const heuristicResult = buildHeuristicItinerary(
      parsedPrompt,
      lemon8Results,
      klookResults,
      chopeResults,
    );

    return NextResponse.json(heuristicResult);
  } catch (error) {
    console.error("coordinate route failed", error);
    return NextResponse.json(
      fallbackItinerary("We couldn't find a perfect match — try adjusting your budget or area."),
    );
  }
}
