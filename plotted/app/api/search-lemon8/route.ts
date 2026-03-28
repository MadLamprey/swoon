import { NextResponse } from "next/server";
import { runTinyFishAgent, safeParseCandidates } from "@/lib/tinyfish";
import type { CandidateStop, SearchResultsResponse } from "@/types";

export async function POST(request: Request) {
  try {
    const { search_query, vibe, area } = (await request.json()) as {
      search_query?: string;
      vibe?: string;
      area?: string;
    };

    if (!search_query || !vibe || !area || !process.env.TINYFISH_API_KEY) {
      return NextResponse.json<SearchResultsResponse>({ results: [] });
    }

    const raw = await runTinyFishAgent(
      `https://www.lemon8-app.com/search?query=${encodeURIComponent(search_query)}`,
      `Search Lemon8 for venues and cafes matching this vibe: '${vibe}' near '${area}' in Singapore. For each result extract: name, area/location, vibe description, features mentioned (plugs, wifi, aircon, quiet, seating), price range if mentioned, any quotes from posts. Return as a JSON array of objects. Find 3-5 places.`,
    );

    const results: CandidateStop[] = safeParseCandidates(raw).map((result) => ({
      ...result,
      kind: "venue",
      source: "lemon8",
    }));

    return NextResponse.json<SearchResultsResponse>({ results });
  } catch (error) {
    console.error("search-lemon8 route failed", error);
    return NextResponse.json<SearchResultsResponse>({ results: [] });
  }
}
