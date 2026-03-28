import type { ParsedPrompt, SwoonItinerary } from "@/types";

export const STARTER_PROMPTS = [
  "Artsy and chill, dinner after, Tiong Bahru, tonight $100 for two",
  "Romantic evening, nice food, Marina Bay area, Saturday 8pm, $150 for two",
  "Fun and casual, drinks and food, Clarke Quay, Friday 9pm, $80 for two",
] as const;

export const DEMO_ITINERARIES: Record<string, SwoonItinerary> = {
  artsy: {
    status: "ok",
    activity: {
      name: "Wheel & Wedge Pottery Workshop",
      description: "A warm, beginner-friendly wheel-throwing class with soft lighting and a relaxed studio pace.",
      price_per_person: 28,
      start_time: "7:00 PM",
      duration: "1.5 hours",
      address: "8 Rodyk St, Singapore 238216",
      source: "klook",
      booking_url: "https://www.klook.com",
      lat: 1.2897,
      lng: 103.8394,
    },
    restaurant: {
      name: "Olivia Restaurant & Lounge",
      cuisine: "European",
      description: "Comforting modern plates in a polished but low-pressure room that still feels date-night worthy.",
      price_per_person: 42,
      reservation_time: "9:15 PM",
      address: "55 Keong Saik Rd, Singapore 089158",
      source: "chope",
      booking_url: "https://www.chope.co",
      lat: 1.2798,
      lng: 103.8432,
    },
    total_cost: 140,
    travel_time_between: "11 min by car",
    why_this_works:
      "You get a tactile, creative activity first, then slide into a stylish but easygoing dinner nearby. The whole night feels intimate without feeling overly formal.",
  },
  romantic: {
    status: "ok",
    activity: {
      name: "Singapore Flyer Night Ride",
      description: "Skyline views, slow movement, and a built-in sense of occasion before dinner by the bay.",
      price_per_person: 32,
      start_time: "7:15 PM",
      duration: "45 minutes",
      address: "30 Raffles Ave, Singapore 039803",
      source: "klook",
      booking_url: "https://www.klook.com",
      lat: 1.2893,
      lng: 103.8631,
    },
    restaurant: {
      name: "Publico Ristorante",
      cuisine: "Italian",
      description: "A riverside Italian spot with candlelit energy and enough buzz to feel special without becoming stiff.",
      price_per_person: 39,
      reservation_time: "8:30 PM",
      address: "1 Nanson Rd, Singapore 238909",
      source: "chope",
      booking_url: "https://www.chope.co",
      lat: 1.2899,
      lng: 103.8396,
    },
    total_cost: 142,
    travel_time_between: "13 min by car",
    why_this_works:
      "The skyline ride creates a memorable opening moment, and dinner keeps the mood polished and romantic while staying comfortably under a mid-range budget.",
  },
  chill: {
    status: "ok",
    activity: {
      name: "Arcade Club Social Pass",
      description: "A playful, low-stakes activity with enough energy to feel fun without turning the night into a full-on party.",
      price_per_person: 18,
      start_time: "8:00 PM",
      duration: "1 hour",
      address: "3B River Valley Rd, Singapore 179021",
      source: "klook",
      booking_url: "https://www.klook.com",
      lat: 1.2899,
      lng: 103.8450,
    },
    restaurant: {
      name: "Super Loco Robertson Quay",
      cuisine: "Mexican",
      description: "Casual riverfront dining with bright flavors, drinks, and enough movement around you to keep the night lively.",
      price_per_person: 21,
      reservation_time: "9:30 PM",
      address: "The Quayside, 60 Robertson Quay, Singapore 238252",
      source: "chope",
      booking_url: "https://www.chope.co",
      lat: 1.2906,
      lng: 103.8386,
    },
    total_cost: 78,
    travel_time_between: "6 min by car",
    why_this_works:
      "It stays playful, affordable, and easy to say yes to. You get a little activity, a quick transfer, and a relaxed dinner by the river without stretching the budget.",
  },
};

export function selectDemoItinerary(vibe: string): SwoonItinerary {
  const normalized = vibe.toLowerCase();

  if (normalized.includes("artsy") || normalized.includes("creative")) {
    return DEMO_ITINERARIES.artsy;
  }

  if (
    normalized.includes("romantic") ||
    normalized.includes("special") ||
    normalized.includes("anniversary")
  ) {
    return DEMO_ITINERARIES.romantic;
  }

  return DEMO_ITINERARIES.chill;
}

export function buildDemoItinerary(parsed: ParsedPrompt): SwoonItinerary {
  const selected = selectDemoItinerary(parsed.vibe);

  return {
    ...selected,
    total_cost:
      ((selected.activity?.price_per_person ?? 0) +
        (selected.restaurant?.price_per_person ?? 0)) *
      parsed.pax,
  };
}
