import { NextResponse } from "next/server";
import type { ParsedPrompt } from "@/types";

const SYSTEM_PROMPT = `You are a planning assistant. Extract structured intent from a natural language evening plan request.
Return ONLY a JSON object with no markdown:
{
  "vibe": string,
  "area": string,
  "time": string,
  "budget": number,
  "pax": number,
  "search_query": string
}`;

function fallbackPrompt(prompt: string): ParsedPrompt {
  const segments = prompt
    .split(",")
    .map((segment) => segment.trim())
    .filter(Boolean);
  const budgetMatch = prompt.match(/\$?(\d{2,4})/);
  const paxMatch =
    prompt.match(/\bfor\s+(\d+)\b/i) ??
    prompt.match(/\b(\d+)\s+(people|pax|persons)\b/i) ??
    prompt.match(/\bcouple\b/i);
  const nearMatch = prompt.match(/\bnear\s+([^,]+)|\bin\s+([^,]+)/i);
  const timeMatch = prompt.match(
    /\b(today|tonight|tomorrow|friday|saturday|sunday|monday|tuesday|wednesday|thursday)\b(?:\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?)?/i,
  );
  const areaSegment = segments.find((segment, index) => {
    if (index === 0) return false;

    const lower = segment.toLowerCase();
    return (
      !/\$|\bfor\s+\d+\b|\b(today|tonight|tomorrow|friday|saturday|sunday|monday|tuesday|wednesday|thursday)\b/i.test(
        lower,
      ) &&
      !/\bdinner\b|\bfood\b|\bdrinks\b|\bafter\b/.test(lower)
    );
  });

  const pax =
    paxMatch?.[1] ? Number(paxMatch[1]) : prompt.toLowerCase().includes("couple") ? 2 : 2;
  const area = (nearMatch?.[1] ?? nearMatch?.[2] ?? areaSegment ?? "Singapore").trim();
  const time = (timeMatch?.[0] ?? "Tonight 8pm").trim();
  const budget = budgetMatch ? Number(budgetMatch[1]) : 120;
  const vibe = segments[0] || "chill evening";

  return {
    vibe,
    area,
    time,
    budget,
    pax,
    search_query: `${vibe} ${area}`.trim(),
  };
}

function parseStructuredPrompt(content: string): ParsedPrompt | null {
  try {
    const parsed = JSON.parse(content) as Partial<ParsedPrompt>;
    if (
      typeof parsed.vibe !== "string" ||
      typeof parsed.area !== "string" ||
      typeof parsed.time !== "string" ||
      typeof parsed.budget !== "number" ||
      typeof parsed.pax !== "number" ||
      typeof parsed.search_query !== "string"
    ) {
      return null;
    }

    return {
      vibe: parsed.vibe,
      area: parsed.area,
      time: parsed.time,
      budget: parsed.budget,
      pax: parsed.pax,
      search_query: parsed.search_query,
    };
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const { prompt } = (await request.json()) as { prompt?: string };

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(fallbackPrompt(prompt));
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      console.error("OpenAI parse prompt failed", await response.text());
      return NextResponse.json(fallbackPrompt(prompt));
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content ?? "";
    const parsed = parseStructuredPrompt(content);

    return NextResponse.json(parsed ?? fallbackPrompt(prompt));
  } catch (error) {
    console.error("parse-prompt route failed", error);
    return NextResponse.json({ error: "Unable to parse prompt" }, { status: 500 });
  }
}
