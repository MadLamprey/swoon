import { NextResponse } from "next/server";
import { runTinyFishAgent, safeParseCandidates } from "@/lib/tinyfish";
import type { CandidateStop, SearchResultsResponse } from "@/types";

export async function POST(request: Request) {
  try {
    const { search_query, area, budget, pax } = (await request.json()) as {
      search_query?: string;
      area?: string;
      budget?: number;
      pax?: number;
    };

    if (
      !search_query ||
      !area ||
      typeof budget !== "number" ||
      typeof pax !== "number" ||
      !process.env.TINYFISH_API_KEY
    ) {
      return NextResponse.json<SearchResultsResponse>({ results: [] });
    }

    const raw = await runTinyFishAgent(
      `https://www.klook.com/en-SG/search/?query=${encodeURIComponent(search_query)}`,
      `Find activities or experiences matching '${search_query}' near '${area}' in Singapore. For each result extract: name, description, price per person in SGD, duration, available time slots if visible, booking URL. Only include results under ${Math.floor(
        budget / pax,
      )} SGD per person. Return as JSON array of 3-5 options.`,
    );

    const results: CandidateStop[] = safeParseCandidates(raw).map((result) => ({
      ...result,
      kind: "activity",
      source: "klook",
    }));

    return NextResponse.json<SearchResultsResponse>({ results });
  } catch (error) {
    console.error("search-klook route failed", error);
    return NextResponse.json<SearchResultsResponse>({ results: [] });
  }
}
