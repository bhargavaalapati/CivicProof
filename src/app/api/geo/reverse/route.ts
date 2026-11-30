import { NextResponse } from "next/server";
import { isValidGlobalCoordinates, resolveMunicipalAuthority } from "@/lib/domain/locality";

interface NominatimReverse {
  display_name?: string;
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
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));

  if (!isValidGlobalCoordinates(lat, lng)) {
    return NextResponse.json({ error: "Invalid latitude or longitude." }, { status: 400 });
  }

  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lng));
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "CivicProof/2.0 (citizen-civic-evidence-app)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Reverse geocoding unavailable." }, { status: 502 });
    }

    const data = (await res.json()) as NominatimReverse;
    const addr = data.address ?? {};
    const city = addr.city || addr.town || addr.village || addr.county || addr.state || "";
    const areaOrWard = addr.suburb || addr.neighbourhood || addr.city_district || "";
    const streetAddress =
      addr.road || (data.display_name ? data.display_name.split(",").slice(0, 2).join(", ").trim() : "");
    const authority = resolveMunicipalAuthority(city, areaOrWard);

    return NextResponse.json({
      displayName: data.display_name ?? "",
      city,
      areaOrWard,
      streetAddress,
      authority,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not resolve street name right now; you may type city and street manually." },
      { status: 504 }
    );
  }
}