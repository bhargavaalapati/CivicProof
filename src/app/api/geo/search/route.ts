import { NextResponse } from "next/server";
import { resolveMunicipalAuthority } from "@/lib/domain/locality";

interface NominatimItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    road?: string;
    suburb?: string;
    neighbourhood?: string;
    city_district?: string;
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state?: string;
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 3 || q.length > 140) {
    return NextResponse.json(
      { error: "Enter at least 3 characters to search a street or locality." },
      { status: 400 }
    );
  }

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", q);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "5");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "CivicProof/2.0 (citizen-civic-evidence-app)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Geocoding service temporarily unavailable." }, { status: 502 });
    }

    const raw = (await res.json()) as NominatimItem[];
    const results = raw.map((item) => {
      const addr = item.address ?? {};
      const city = addr.city || addr.town || addr.village || addr.county || addr.state || "";
      const areaOrWard = addr.suburb || addr.neighbourhood || addr.city_district || "";
      const streetAddress = addr.road || item.display_name.split(",").slice(0, 2).join(", ").trim();
      const authority = resolveMunicipalAuthority(city, areaOrWard);

      return {
        id: String(item.place_id),
        displayName: item.display_name,
        lat: Number(Number(item.lat).toFixed(5)),
        lng: Number(Number(item.lon).toFixed(5)),
        city,
        areaOrWard,
        streetAddress,
        authority,
      };
    });

    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { error: "Street search timed out. You can still click directly on the map or enter coordinates manually." },
      { status: 504 }
    );
  }
}