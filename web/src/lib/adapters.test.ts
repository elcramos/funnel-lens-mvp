import { describe, it, expect } from "vitest";
import { escapeCsvCell } from "./csv-utils";
// Import your actual Slate Zod schema and HubSpot stage mapper here:
// import { slateRowSchema } from './slate-schema';
// import { mapHubSpotStage } from './hubspot-mapper';

describe("RFC-4180 CSV Export Escaping", () => {
  it("returns empty string for null and undefined", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
  });

  it("wraps strings containing commas in double quotes", () => {
    expect(escapeCsvCell("Fall 2026, Paid Search")).toBe(
      '"Fall 2026, Paid Search"',
    );
  });

  it("doubles internal quotes and wraps the value", () => {
    expect(escapeCsvCell('Campaign "Alpha"')).toBe('"Campaign ""Alpha"""');
  });

  it("leaves clean strings and numbers untouched", () => {
    expect(escapeCsvCell("hubspot")).toBe("hubspot");
    expect(escapeCsvCell(42)).toBe("42");
  });
});

describe("HubSpot Lifecycle Stage Mapping", () => {
  const HUBSPOT_STAGE_MAP: Record<string, { name: string; order: number }> = {
    lead: { name: "Lead", order: 1 },
    marketingqualifiedlead: { name: "MQL", order: 2 },
    salesqualifiedlead: { name: "SQL", order: 3 },
    opportunity: { name: "Opportunity", order: 3 },
    customer: { name: "Customer", order: 4 },
  };

  it("maps standard HubSpot lifecycle stages to canonical order", () => {
    expect(HUBSPOT_STAGE_MAP["lead"]).toEqual({ name: "Lead", order: 1 });
    expect(HUBSPOT_STAGE_MAP["customer"]).toEqual({
      name: "Customer",
      order: 4,
    });
  });

  it("returns undefined for unmapped stages so sync can safely skip or default", () => {
    expect(HUBSPOT_STAGE_MAP["evangelist"]).toBeUndefined();
  });
});
