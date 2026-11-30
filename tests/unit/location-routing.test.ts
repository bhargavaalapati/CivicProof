import { describe, it, expect } from "vitest";
import { resolveMunicipalAuthority, isValidGlobalCoordinates } from "@/lib/domain/locality";

describe("CivicProof Sprint 8 — Universal Location & Authority Routing", () => {
  it("resolves known Indian municipal authorities accurately", () => {
    const ghmc = resolveMunicipalAuthority("Hyderabad", "Madhapur");
    expect(ghmc.matched).toBe(true);
    expect(ghmc.id).toBe("ghmc-hyd");

    const gvmc = resolveMunicipalAuthority("Visakhapatnam", "MVP Colony");
    expect(gvmc.matched).toBe(true);
    expect(gvmc.id).toBe("gvmc-vizag");

    const bbmp = resolveMunicipalAuthority("Bengaluru", "Indiranagar");
    expect(bbmp.matched).toBe(true);
    expect(bbmp.id).toBe("bbmp-blr");
  });

  it("falls back honestly to Unknown local authority for unmapped towns", () => {
    const unknown = resolveMunicipalAuthority("Anakapalle", "Main Road");
    expect(unknown.matched).toBe(false);
    expect(unknown.id).toBe("unknown-authority");
    expect(unknown.authorityName).toMatch(/Unknown local authority/i);
  });

  it("validates global coordinate ranges safely", () => {
    expect(isValidGlobalCoordinates(17.4483, 78.3915)).toBe(true);
    expect(isValidGlobalCoordinates(-91, 78.3)).toBe(false);
    expect(isValidGlobalCoordinates(17.4, 181)).toBe(false);
    expect(isValidGlobalCoordinates(Number.NaN, 78.3)).toBe(false);
  });
});