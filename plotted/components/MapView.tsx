"use client";

import dynamic from "next/dynamic";
import type { ItineraryActivity, ItineraryRestaurant } from "@/types";

type MapViewProps = {
  activity: ItineraryActivity | null;
  restaurant: ItineraryRestaurant | null;
  travelTime: string;
};

const DynamicLeafletMap = dynamic(
  () => import("@/components/LeafletMap").then((module) => module.LeafletMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[520px] items-center justify-center rounded-[2rem] border border-white/15 bg-white/10 p-10 text-center text-pink-50/75 shadow-[0_30px_90px_rgba(35,17,38,0.2)]">
        Loading Swoon map...
      </div>
    ),
  },
);

export function MapView({ activity, restaurant, travelTime }: MapViewProps) {
  if (!activity || !restaurant) {
    return (
      <div className="flex h-full min-h-[520px] items-center justify-center rounded-[2rem] border border-dashed border-white/10 bg-white/4 p-10 text-center text-stone-500">
        Once we find a matched activity and dinner pairing, the route will appear here.
      </div>
    );
  }

  return (
    <DynamicLeafletMap
      activity={activity}
      restaurant={restaurant}
      travelTime={travelTime}
    />
  );
}
