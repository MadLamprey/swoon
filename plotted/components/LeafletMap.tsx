"use client";

import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { ItineraryActivity, ItineraryRestaurant } from "@/types";

type LeafletMapProps = {
  activity: ItineraryActivity;
  restaurant: ItineraryRestaurant;
  travelTime: string;
};

type FitBoundsProps = {
  positions: [number, number][];
};

function createStopIcon(label: string) {
  return L.divIcon({
    className: "swoon-stop-icon",
    html: `<div class="flex h-10 w-10 items-center justify-center rounded-full border border-white/50 bg-[#ffbed6] text-sm font-bold text-[#35162f] shadow-[0_10px_25px_rgba(35,17,38,0.35)]">${label}</div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

function FitBounds({ positions }: FitBoundsProps) {
  const map = useMap();

  useEffect(() => {
    if (positions.length < 2) return;
    const bounds = L.latLngBounds(positions);
    map.fitBounds(bounds, { padding: [70, 70] });
  }, [map, positions]);

  return null;
}

export function LeafletMap({ activity, restaurant, travelTime }: LeafletMapProps) {
  const positions = useMemo<[number, number][]>(
    () => [
      [activity.lat, activity.lng],
      [restaurant.lat, restaurant.lng],
    ],
    [activity.lat, activity.lng, restaurant.lat, restaurant.lng],
  );

  const activityIcon = useMemo(() => createStopIcon("A"), []);
  const restaurantIcon = useMemo(() => createStopIcon("B"), []);

  return (
    <div className="relative h-full min-h-[520px] overflow-hidden rounded-[2rem] border border-white/15 bg-black/20 shadow-[0_30px_90px_rgba(35,17,38,0.28)]">
      <MapContainer
        center={[1.3521, 103.8198]}
        zoom={12}
        zoomControl
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds positions={positions} />
        <Polyline
          positions={positions}
          pathOptions={{ color: "#ffdf8c", weight: 5, opacity: 0.95, dashArray: "8 10" }}
        />
        <Marker position={positions[0]} icon={activityIcon}>
          <Tooltip direction="top" offset={[0, -16]} opacity={1} permanent>
            {activity.name}
          </Tooltip>
        </Marker>
        <Marker position={positions[1]} icon={restaurantIcon}>
          <Tooltip direction="top" offset={[0, -16]} opacity={1} permanent>
            {restaurant.name}
          </Tooltip>
        </Marker>
      </MapContainer>

      <div className="absolute left-6 top-6 z-[500] rounded-full bg-[#35162f]/72 px-4 py-2 text-sm text-pink-50 backdrop-blur">
        {travelTime || "Travel time pending"}
      </div>

      <div className="absolute bottom-6 left-6 z-[500] rounded-2xl bg-[#35162f]/72 px-4 py-3 font-mono text-xs leading-6 text-pink-50/85 backdrop-blur">
        Swoon map · OpenStreetMap
      </div>
    </div>
  );
}
