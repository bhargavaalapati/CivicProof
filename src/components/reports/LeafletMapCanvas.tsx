// src/components/reports/LeafletMapCanvas.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ExternalLink, Layers, Map as MapIcon, Satellite } from "lucide-react";

type MapStyle = "satellite" | "streets" | "osm";

interface LeafletMapCanvasProps {
  lat: number;
  lng: number;
  onSelectPosition: (lat: number, lng: number) => void;
}

const CIVIC_PIN_ICON = L.divIcon({
  className: "civicproof-map-pin",
  html: `<div style="width:36px;height:46px;display:flex;align-items:center;justify-content:center;cursor:grab;">
    <svg width="36" height="46" viewBox="0 0 36 46" fill="none" xmlns="http://www.w3.org/2000/svg"
      style="width:36px;height:46px;max-width:none;display:block;filter:drop-shadow(0 4px 8px rgba(15,23,42,0.55));">
      <path d="M18 2C9.16 2 2 9.16 2 18C2 30.2 18 44 18 44C18 44 34 30.2 34 18C34 9.16 26.84 2 18 2Z"
        fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2.5"/>
      <circle cx="18" cy="18" r="6.5" fill="#FFFFFF"/>
      <circle cx="18" cy="18" r="2.8" fill="#1D4ED8"/>
    </svg>
  </div>`,
  iconSize: [36, 46],
  iconAnchor: [18, 46],
});

function populateTileLayers(group: L.LayerGroup, style: MapStyle) {
  group.clearLayers();

  if (style === "satellite") {
    // High-resolution aerial satellite tiles (no API key required)
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Imagery &copy; Esri, Maxar, Earthstar Geographics",
        maxNativeZoom: 18,
        maxZoom: 20,
      }
    ).addTo(group);

    // Keyless Esri road lines & place labels overlaid on satellite (Hybrid style)
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
      {
        maxNativeZoom: 18,
        maxZoom: 20,
        zIndex: 440,
      }
    ).addTo(group);

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Labels &copy; Esri",
        maxNativeZoom: 18,
        maxZoom: 20,
        zIndex: 450,
      }
    ).addTo(group);
    return;
  }

  if (style === "streets") {
    // Clean street basemap via Esri World Street Map (no API key required)
    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri &mdash; OpenStreetMap contributors",
        maxNativeZoom: 18,
        maxZoom: 20,
      }
    ).addTo(group);
    return;
  }

  // Standard OpenStreetMap (detailed local building & shop labels, no API key)
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(group);
}

export function LeafletMapCanvas({
  lat,
  lng,
  onSelectPosition,
}: LeafletMapCanvasProps) {
  const [mapStyle, setMapStyle] = useState<MapStyle>("satellite");
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const initialCoordsRef = useRef({ lat, lng });
  const callbackRef = useRef(onSelectPosition);

  useEffect(() => {
    callbackRef.current = onSelectPosition;
  }, [onSelectPosition]);

  // Initialize Leaflet map + draggable pin once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const { lat: initLat, lng: initLng } = initialCoordsRef.current;

    const map = L.map(el, {
      center: [initLat, initLng],
      zoom: 17,
      zoomControl: true,
    });

    const layerGroup = L.layerGroup().addTo(map);
    populateTileLayers(layerGroup, "satellite");

    const marker = L.marker([initLat, initLng], {
      draggable: true,
      icon: CIVIC_PIN_ICON,
      autoPan: true,
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      callbackRef.current(Number(pos.lat.toFixed(5)), Number(pos.lng.toFixed(5)));
    });

    map.on("click", (ev: L.LeafletMouseEvent) => {
      const nextLat = Number(ev.latlng.lat.toFixed(5));
      const nextLng = Number(ev.latlng.lng.toFixed(5));
      marker.setLatLng([nextLat, nextLng]);
      callbackRef.current(nextLat, nextLng);
    });

    mapRef.current = map;
    layerGroupRef.current = layerGroup;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Swap basemap tiles live without resetting zoom or pin position
  useEffect(() => {
    if (!layerGroupRef.current) return;
    populateTileLayers(layerGroupRef.current, mapStyle);
  }, [mapStyle]);

  // Keep marker & viewport in sync when coordinates change via search, GPS, or numeric input
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const current = markerRef.current.getLatLng();
    if (Math.abs(current.lat - lat) > 0.00001 || Math.abs(current.lng - lng) > 0.00001) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.flyTo([lat, lng], Math.max(mapRef.current.getZoom(), 17), {
        duration: 0.6,
      });
    }
  }, [lat, lng]);

  return (
    <div className="space-y-2">
      <div className="relative isolate rounded-xl border border-slate-300 overflow-hidden bg-slate-900">
        <div
          ref={containerRef}
          aria-label="Interactive street and satellite map selector"
          className="h-72 sm:h-80 w-full"
        />

        <div
          role="group"
          aria-label="Map layer view"
          className="absolute top-2.5 right-2.5 z-[1000] inline-flex rounded-lg bg-white/95 backdrop-blur border border-slate-300 p-0.5 shadow-md text-xs font-semibold"
        >
          <button
            type="button"
            onClick={() => setMapStyle("satellite")}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-colors ${
              mapStyle === "satellite"
                ? "bg-slate-900 text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Satellite className="w-3.5 h-3.5" aria-hidden="true" />
            Satellite
          </button>
          <button
            type="button"
            onClick={() => setMapStyle("streets")}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-colors ${
              mapStyle === "streets"
                ? "bg-slate-900 text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Streets
          </button>
          <button
            type="button"
            onClick={() => setMapStyle("osm")}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md transition-colors ${
              mapStyle === "osm"
                ? "bg-slate-900 text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            OSM
          </button>
        </div>

        <a
          href={`https://www.google.com/maps?q=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-7 left-2.5 z-[1000] inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/95 backdrop-blur border border-slate-300 text-[11px] font-semibold text-slate-800 shadow-sm hover:bg-white"
        >
          Verify in Google Maps <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}