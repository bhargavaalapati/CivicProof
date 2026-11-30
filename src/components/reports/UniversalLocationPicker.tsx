"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { resolveMunicipalAuthority } from "@/lib/domain/locality";
import { Building2, Crosshair, Loader2, MapPin, Search } from "lucide-react";

const LeafletMapCanvas = dynamic(
  () => import("./LeafletMapCanvas").then((m) => m.LeafletMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 sm:h-72 w-full rounded-xl border border-slate-200 bg-slate-100 animate-pulse flex items-center justify-center text-xs text-slate-500">
        Loading OpenStreetMap...
      </div>
    ),
  }
);

export interface LocationValue {
  lat: number;
  lng: number;
  city: string;
  area_or_ward: string;
  street_address: string;
}

interface SearchHit {
  id: string;
  displayName: string;
  lat: number;
  lng: number;
  city: string;
  areaOrWard: string;
  streetAddress: string;
}

export function UniversalLocationPicker({
  value,
  onChange,
}: {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
}) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchHit[]>([]);
  const [resolvingPin, setResolvingPin] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  const authority = resolveMunicipalAuthority(value.city, value.area_or_ward);

  async function reverseResolve(lat: number, lng: number) {
    setResolvingPin(true);
    setGeoNotice(null);
    // Update coordinates immediately so the map feels instant
    onChange({ ...value, lat, lng });

    try {
      const res = await fetch(`/api/geo/reverse?lat=${lat}&lng=${lng}`);
      const data = await res.json();
      if (res.ok) {
        onChange({
          lat,
          lng,
          city: data.city || value.city,
          area_or_ward: data.areaOrWard || value.area_or_ward,
          street_address: data.streetAddress || value.street_address,
        });
      }
    } catch {
      setGeoNotice("Offline or slow lookup — coordinates saved; you can edit city & street manually.");
    } finally {
      setResolvingPin(false);
    }
  }

  async function handleSearch() {
    if (query.trim().length < 3) {
      setGeoNotice("Enter at least 3 characters (e.g., 'Madhapur Hyderabad' or 'MVP Colony Visakhapatnam').");
      return;
    }
    setSearching(true);
    setGeoNotice(null);
    try {
      const res = await fetch(`/api/geo/search?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setGeoNotice(data.error || "Could not search that street right now.");
        setResults([]);
        return;
      }
      const hits = (data.results ?? []) as SearchHit[];
      setResults(hits);
      if (hits.length === 0) {
        setGeoNotice("No matching streets found. Try a broader area name or click directly on the map.");
      }
    } catch {
      setGeoNotice("Network error during street search. You can click the map or enter details manually.");
    } finally {
      setSearching(false);
    }
  }

  function handleSelectHit(hit: SearchHit) {
    onChange({
      lat: hit.lat,
      lng: hit.lng,
      city: hit.city || value.city,
      area_or_ward: hit.areaOrWard,
      street_address: hit.streetAddress,
    });
    setResults([]);
    setQuery(hit.displayName);
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      setGeoNotice("GPS geolocation is not supported in this browser. Click the map instead.");
      return;
    }
    setLocatingGps(true);
    setGeoNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingGps(false);
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        reverseResolve(lat, lng);
      },
      () => {
        setLocatingGps(false);
        setGeoNotice("Location permission declined or unavailable. Search a street or click the map instead.");
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-blue-700" aria-hidden="true" />
          Choose Street &amp; Exact Spot (Any City)
        </span>
        <button
          type="button"
          onClick={handleUseGps}
          disabled={locatingGps}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 text-xs font-semibold hover:bg-blue-100 disabled:opacity-50"
        >
          {locatingGps ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
          {locatingGps ? "Locating..." : "Use My Location"}
        </button>
      </div>

      {/* Street Search Bar */}
      <div className="flex gap-2">
        <input
          type="search"
          aria-label="Search street, ward, or city"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSearch();
            }
          }}
          placeholder="Search street, area, or city (e.g., Gachibowli Hyderabad, MVP Colony)..."
          className="flex-1 min-h-[44px] rounded-xl border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 shrink-0"
        >
          {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          Search
        </button>
      </div>

      {/* Search Results Dropdown */}
      {results.length > 0 && (
        <ul className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-sm max-h-52 overflow-y-auto">
          {results.map((hit) => (
            <li key={hit.id}>
              <button
                type="button"
                onClick={() => handleSelectHit(hit)}
                className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-blue-50 text-slate-800 transition-colors"
              >
                <span className="font-semibold block">{hit.streetAddress || hit.areaOrWard || hit.city}</span>
                <span className="text-slate-500 line-clamp-1">{hit.displayName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {geoNotice && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          {geoNotice}
        </p>
      )}

      {/* Interactive OpenStreetMap Canvas */}
      <LeafletMapCanvas lat={value.lat} lng={value.lng} onSelectPosition={reverseResolve} />

      <p className="text-[11px] text-slate-500">
        {resolvingPin
          ? "Resolving street name for dropped pin..."
          : "Tip: Click anywhere on the map or drag the blue pin to refine the exact road spot."}
      </p>

      {/* Editable Address + Coordinate Fields (Always works offline too) */}
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="city" className="block text-xs font-medium text-slate-700 mb-1">
            City / Town *
          </label>
          <input
            id="city"
            required
            minLength={2}
            maxLength={100}
            value={value.city}
            onChange={(e) => onChange({ ...value, city: e.target.value })}
            placeholder="e.g., Hyderabad, Visakhapatnam, Bengaluru"
            className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor="area_or_ward" className="block text-xs font-medium text-slate-700 mb-1">
            Area / Locality / Ward
          </label>
          <input
            id="area_or_ward"
            maxLength={140}
            value={value.area_or_ward}
            onChange={(e) => onChange({ ...value, area_or_ward: e.target.value })}
            placeholder="e.g., Madhapur, MVP Colony, Indiranagar"
            className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="street_address" className="block text-xs font-medium text-slate-700 mb-1">
          Street / Road Name
        </label>
        <input
          id="street_address"
          maxLength={240}
          value={value.street_address}
          onChange={(e) => onChange({ ...value, street_address: e.target.value })}
          placeholder="e.g., 100 Feet Road near Metro Pillar 42"
          className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="lat" className="block text-xs text-slate-600 mb-1">
            Latitude (-90 to 90)
          </label>
          <input
            id="lat"
            type="number"
            step="0.00001"
            min={-90}
            max={90}
            required
            value={value.lat}
            onChange={(e) => onChange({ ...value, lat: Number(e.target.value) })}
            className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm font-mono"
          />
        </div>
        <div>
          <label htmlFor="lng" className="block text-xs text-slate-600 mb-1">
            Longitude (-180 to 180)
          </label>
          <input
            id="lng"
            type="number"
            step="0.00001"
            min={-180}
            max={180}
            required
            value={value.lng}
            onChange={(e) => onChange({ ...value, lng: Number(e.target.value) })}
            className="w-full min-h-[44px] rounded-lg border border-slate-300 px-3 text-sm font-mono"
          />
        </div>
      </div>

      {/* Authority Routing Provenance Box */}
      <div
        className={`rounded-xl border p-3 text-xs flex items-start gap-2.5 ${
          authority.matched
            ? "bg-slate-50 border-slate-200 text-slate-800"
            : "bg-amber-50 border-amber-200 text-amber-950"
        }`}
      >
        <Building2 className="w-4 h-4 shrink-0 mt-0.5 text-slate-600" aria-hidden="true" />
        <div>
          <span className="font-semibold block">
            Suggested Civic Authority: {authority.authorityName}
          </span>
          <span className="text-[11px] opacity-80">
            {authority.matched
              ? `Directory reference verified ${authority.verifiedDate} • Independent prototype (does not auto-submit).`
              : "This town/area is not yet in our verified municipal directory — CivicProof will still generate a complete general Evidence Packet."}
          </span>
        </div>
      </div>
    </div>
  );
}