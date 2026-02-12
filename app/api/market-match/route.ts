import { NextResponse } from "next/server";
import { findMarketMatchesWithMetadata, normalizeMarketProfile } from "@/lib/market-match-engine.mjs";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const profile = normalizeMarketProfile(payload || {});
    const { matches, provenance } = findMarketMatchesWithMetadata(profile, { limit: 6 });

    return NextResponse.json({
      profile,
      matches,
      dataProvenance: provenance,
      generatedAt: new Date().toISOString(),
      note: "Opportunity scoring is directional and should be validated with commercial due diligence.",
    });
  } catch {
    return NextResponse.json(
      {
        message: "Could not process market match request. Please review your profile fields and retry.",
      },
      { status: 400 }
    );
  }
}
