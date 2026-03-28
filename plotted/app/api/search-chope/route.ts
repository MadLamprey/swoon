import { NextResponse } from "next/server";
import { runTinyFishAgent, safeParseCandidates } from "@/lib/tinyfish";
import type { CandidateStop, SearchResultsResponse } from "@/types";

export async function POST(request: Request) {
  try {
    const { area, time, pax, budget } = (await request.json()) as {
      area?: string;
      time?: string;
      pax?: number;
      budget?: number;
    };

    if (
      !area ||
      !time ||
      typeof pax !== "number" ||
      typeof budget !== "number" ||
      !process.env.TINYFISH_API_KEY
    ) {
      return NextResponse.json<SearchResultsResponse>({ results: [] });
    }

    const raw = await runTinyFishAgent(
      `https://www.chope.co/singapore-restaurants?area=${encodeURIComponent(area)}&pax=${pax}`,
      `Find available restaurants near '${area}' in Singapore for ${pax} people around '${time}'. For each result extract: name, cuisine type, price per person in SGD, available reservation times, address. Only include under ${Math.floor(
        budget / pax,
      )} SGD per person. Return as JSON array of 3-5 options.`,
    );

    const results: CandidateStop[] = safeParseCandidates(raw).map((result) => ({
      ...result,
      kind: "restaurant",
      source: "chope",
    }));

    return NextResponse.json<SearchResultsResponse>({ results });
  } catch (error) {
    console.error("search-chope route failed", error);
    return NextResponse.json<SearchResultsResponse>({ results: [] });
  }
}
