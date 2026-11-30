import { z } from "zod";
import { CONFIGURED_LOCALITY, ExternalStatusSchema, IssueCategorySchema } from "./contracts";

export interface AuthorityRoute {
  id: string;
  authorityName: string;
  portalUrl: string;
  verifiedDate: string;
  matched: boolean;
}

const CURATED_AUTHORITIES: Array<{
  id: string;
  cityKeywords: string[];
  authorityName: string;
  portalUrl: string;
  verifiedDate: string;
}> = [
  {
    id: "gvmc-vizag",
    cityKeywords: ["visakhapatnam", "vizag", "mvp colony", "gajuwaka", "madhurawada"],
    authorityName: "Greater Visakhapatnam Municipal Corporation (GVMC)",
    portalUrl: "https://www.gvmc.gov.in",
    verifiedDate: "2026-11-20",
  },
  {
    id: "ghmc-hyd",
    cityKeywords: ["hyderabad", "secunderabad", "cyberabad", "gachibowli", "madhapur", "kukatpally"],
    authorityName: "Greater Hyderabad Municipal Corporation (GHMC)",
    portalUrl: "https://www.ghmc.gov.in",
    verifiedDate: "2026-11-20",
  },
  {
    id: "bbmp-blr",
    cityKeywords: ["bengaluru", "bangalore", "whitefield", "indiranagar", "koramangala"],
    authorityName: "Bruhat Bengaluru Mahanagara Palike (BBMP)",
    portalUrl: "https://bbmp.gov.in",
    verifiedDate: "2026-11-20",
  },
  {
    id: "gcc-chn",
    cityKeywords: ["chennai", "adyar", "velachery", "anna nagar"],
    authorityName: "Greater Chennai Corporation (GCC)",
    portalUrl: "https://chennaicorporation.gov.in",
    verifiedDate: "2026-11-20",
  },
  {
    id: "bmc-mum",
    cityKeywords: ["mumbai", "andheri", "bandra", "dadar"],
    authorityName: "Brihanmumbai Municipal Corporation (BMC)",
    portalUrl: "https://portal.mcgm.gov.in",
    verifiedDate: "2026-11-20",
  },
  {
    id: "mcd-del",
    cityKeywords: ["new delhi", "delhi", "dwarka", "rohini"],
    authorityName: "Municipal Corporation of Delhi (MCD)",
    portalUrl: "https://mcdonline.nic.in",
    verifiedDate: "2026-11-20",
  },
];

/**
 * Deterministic authority resolver. Never fabricates a portal: falls back to
 * "Unknown authority" when a city/town is outside the curated directory.
 */
export function resolveMunicipalAuthority(city: string, areaOrWard = ""): AuthorityRoute {
  const haystack = `${city} ${areaOrWard}`.toLowerCase();
  const hit = CURATED_AUTHORITIES.find((entry) =>
    entry.cityKeywords.some((kw) => haystack.includes(kw))
  );

  if (hit) {
    return {
      id: hit.id,
      authorityName: hit.authorityName,
      portalUrl: hit.portalUrl,
      verifiedDate: hit.verifiedDate,
      matched: true,
    };
  }

  return {
    id: "unknown-authority",
    authorityName: "Unknown local authority — general citizen evidence packet",
    portalUrl: "",
    verifiedDate: "unverified",
    matched: false,
  };
}

/**
 * Kept for backwards-compatibility checks on original Ward 18 pilot boundaries.
 */
export function isWithinWard18(lat: number, lng: number): boolean {
  const { minLat, maxLat, minLng, maxLng } = CONFIGURED_LOCALITY.bounds;
  return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
}

export function isValidGlobalCoordinates(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export const CreateReportInputSchema = z.object({
  category: IssueCategorySchema,
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(140),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(1000),
  lat: z.coerce
    .number()
    .refine((v) => Number.isFinite(v) && v >= -90 && v <= 90, "Latitude must be between -90 and 90."),
  lng: z.coerce
    .number()
    .refine((v) => Number.isFinite(v) && v >= -180 && v <= 180, "Longitude must be between -180 and 180."),
  city: z.string().trim().min(2, "Please provide a city or town name.").max(100),
  area_or_ward: z.string().trim().max(140).optional().default(""),
  street_address: z.string().trim().max(240).optional().default(""),
  landmark: z.string().trim().max(120).optional().default(""),
  external_ref_id: z.string().trim().max(60).optional().default(""),
  external_status: ExternalStatusSchema.optional().default("unknown"),
  ai_consent_acknowledged: z
    .boolean()
    .refine((v) => v === true, "Please acknowledge the AI processing notice before uploading."),
});

export type CreateReportInput = z.infer<typeof CreateReportInputSchema>;