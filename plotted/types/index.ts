export interface ParsedPrompt {
  vibe: string;
  area: string;
  time: string;
  budget: number;
  pax: number;
  search_query: string;
}

export interface CandidateStop {
  name: string;
  kind: "venue" | "activity" | "restaurant";
  description: string;
  area?: string;
  address?: string;
  price_per_person?: number;
  time_options?: string[];
  duration?: string;
  booking_url?: string;
  source: "lemon8" | "klook" | "chope";
  lat?: number;
  lng?: number;
  metadata?: Record<string, unknown>;
}

export interface ItineraryActivity {
  name: string;
  description: string;
  price_per_person: number;
  start_time: string;
  duration: string;
  address: string;
  source: "klook" | "lemon8";
  booking_url: string;
  lat: number;
  lng: number;
}

export interface ItineraryRestaurant {
  name: string;
  cuisine: string;
  description?: string;
  price_per_person: number;
  reservation_time: string;
  address: string;
  source: "chope";
  booking_url: string;
  lat: number;
  lng: number;
}

export interface SwoonItinerary {
  status: "ok" | "fallback";
  activity: ItineraryActivity | null;
  restaurant: ItineraryRestaurant | null;
  total_cost: number;
  travel_time_between: string;
  why_this_works: string;
  fallback_message?: string;
}

export interface SearchResultsResponse {
  results: CandidateStop[];
}
