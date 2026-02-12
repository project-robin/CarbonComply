"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Compass, Database, Gauge, MapPinned, Radar, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { getUserFacingErrorMessage } from "@/lib/user-facing-errors.mjs";

type ReadinessBand = "low" | "medium" | "high";

type MatchResult = {
  id: string;
  country: string;
  buyerCluster: string;
  productCategory: string;
  cbamExposure: "high" | "medium" | "low";
  annualDemandTonnes: number;
  marginBand: string;
  buyerType: string;
  score: number;
  confidenceBand: "low" | "medium" | "high";
  complianceActions: string[];
  riskFlags: string[];
  fitBreakdown: {
    productMatch: number;
    hsMatch: number;
    readinessContribution: number;
    certificationScore: number;
    logisticsScore: number;
    capacityScore: number;
  };
};

type MatchResponse = {
  profile: {
    companyName: string;
    productCategory: string;
    hsCode: string;
    annualExportTonnes: number;
    cbamReadiness: ReadinessBand;
    certifications: string[];
    preferredPort: string;
    targetMarkets: string[];
  };
  matches: MatchResult[];
  dataProvenance: {
    mode: string;
    stale: boolean;
    reason: string | null;
    asOf: string | null;
    generatedAt: string | null;
    sourceCount: number;
    sourceNames: string[];
  };
  generatedAt: string;
  note: string;
};

type ProfileForm = {
  companyName: string;
  productCategory: string;
  hsCode: string;
  annualExportTonnes: string;
  cbamReadiness: ReadinessBand;
  preferredPort: "west" | "east" | "south" | "north";
  targetMarkets: string;
  certifications: string[];
};

const productOptions = [
  { value: "steel", label: "Steel" },
  { value: "aluminium", label: "Aluminium" },
  { value: "cement", label: "Cement & Clinker" },
  { value: "fertilizers", label: "Fertilizers" },
  { value: "chemicals", label: "Chemicals" },
  { value: "ceramics", label: "Ceramics" },
];

const certificationOptions = ["ISO14064", "EPD", "LCA"];

const readinessOptions: Array<{ value: ReadinessBand; label: string; helper: string }> = [
  { value: "low", label: "Low", helper: "Ad hoc records, no structured reporting rhythm yet." },
  { value: "medium", label: "Medium", helper: "Periodic tracking in place, partial evidence quality." },
  { value: "high", label: "High", helper: "Audit-ready data model, repeatable month-close process." },
];

const countryAccent: Record<string, string> = {
  Germany: "from-sky-300 to-teal-300",
  Italy: "from-amber-300 to-orange-300",
  Netherlands: "from-cyan-300 to-blue-300",
  France: "from-indigo-300 to-violet-300",
  Spain: "from-yellow-300 to-amber-300",
  Belgium: "from-lime-300 to-emerald-300",
  Sweden: "from-blue-300 to-cyan-300",
  Poland: "from-rose-300 to-red-300",
  Czechia: "from-slate-300 to-zinc-300",
  Austria: "from-pink-300 to-rose-300",
};

const confidenceBadge: Record<string, string> = {
  high: "bg-emerald-100 text-emerald-800 border-emerald-300",
  medium: "bg-amber-100 text-amber-800 border-amber-300",
  low: "bg-rose-100 text-rose-800 border-rose-300",
};

export default function MarketMatchPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<MatchResponse | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    companyName: "",
    productCategory: "steel",
    hsCode: "",
    annualExportTonnes: "120000",
    cbamReadiness: "medium",
    preferredPort: "west",
    targetMarkets: "Germany, Italy, Netherlands",
    certifications: ["ISO14064"],
  });

  const topMatch = useMemo(() => result?.matches?.[0] ?? null, [result]);

  const toggleCertification = (value: string) => {
    setForm((prev) => {
      const hasValue = prev.certifications.includes(value);
      return {
        ...prev,
        certifications: hasValue
          ? prev.certifications.filter((item) => item !== value)
          : [...prev.certifications, value],
      };
    });
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch("/api/market-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: form.companyName,
          productCategory: form.productCategory,
          hsCode: form.hsCode,
          annualExportTonnes: Number(form.annualExportTonnes),
          cbamReadiness: form.cbamReadiness,
          preferredPort: form.preferredPort,
          certifications: form.certifications,
          targetMarkets: form.targetMarkets
            .split(",")
            .map((item) => item.trim())
            .filter((item) => item.length > 0),
        }),
      });

      if (!response.ok) {
        throw new Error("Market matching request failed.");
      }

      const payload = (await response.json()) as MatchResponse;
      setResult(payload);
      toast.success("Match scan complete", `Generated ${payload.matches.length} ranked opportunities.`);
    } catch (error: unknown) {
      toast.error(
        "Market Match failed",
        getUserFacingErrorMessage(error, "Unable to compute opportunities. Please retry.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#d9cfc2] bg-[#f7f2e8] p-6 md:p-8">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 22%, #f3d9a6 0, transparent 25%), radial-gradient(circle at 84% 14%, #cfe8de 0, transparent 22%), linear-gradient(112deg, rgba(78,81,96,0.06) 0%, rgba(78,81,96,0.0) 42%)",
        }}
      />
      <div className="relative z-10 space-y-6">
        <section className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#1f635b]/25 bg-[#1f635b]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1f635b]">
              <Radar className="h-3.5 w-3.5" />
              Phase Ticket: Market Match + Compliance Fit
            </p>
            <h1
              className="text-3xl leading-tight text-[#2f2a25] md:text-4xl"
              style={{ fontFamily: '"Iowan Old Style","Palatino Linotype","Book Antiqua",Palatino,serif' }}
            >
              Find EU buyer clusters that match your export profile and compliance maturity.
            </h1>
            <p className="max-w-3xl text-sm text-[#5a5248] md:text-base">
              This module fuses market attractiveness and CBAM readiness into one ranked queue.
              Use it to prioritize where to sell first and what to fix before outreach.
            </p>
          </div>

          <Card className="border-[#d9cfc2] bg-white/70 backdrop-blur">
            <CardContent className="pt-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-[#30544d]">
                  <Compass className="h-4 w-4" />
                  <p className="text-xs font-semibold uppercase tracking-[0.14em]">What this scan returns</p>
                </div>
                <ul className="space-y-2 text-sm text-[#4d4740]">
                  <li>Top-country opportunity ranking with confidence bands.</li>
                  <li>Compliance action list tailored to readiness gaps.</li>
                  <li>Risk flags before you commit to commercial outreach.</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
          <Card className="border-[#d9cfc2] bg-[#fffdf7]/90 shadow-[0_18px_45px_-24px_rgba(39,43,60,0.45)]">
            <CardContent className="pt-6">
              <form className="grid gap-4" onSubmit={onSubmit}>
                <div className="grid gap-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    placeholder="e.g., Zenith Metals Pvt Ltd"
                    value={form.companyName}
                    onChange={(event) => setForm((prev) => ({ ...prev, companyName: event.target.value }))}
                  />
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="productCategory">Primary Product</Label>
                    <select
                      id="productCategory"
                      className="h-10 rounded-md border border-[#d7cab8] bg-white px-3 text-sm"
                      value={form.productCategory}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, productCategory: event.target.value }))
                      }
                    >
                      {productOptions.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="hsCode">HS Code</Label>
                    <Input
                      id="hsCode"
                      placeholder="e.g., 7208"
                      value={form.hsCode}
                      onChange={(event) => setForm((prev) => ({ ...prev, hsCode: event.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="annualExportTonnes">Annual Export Capacity (Tonnes)</Label>
                    <Input
                      id="annualExportTonnes"
                      type="number"
                      min="0"
                      value={form.annualExportTonnes}
                      onChange={(event) =>
                        setForm((prev) => ({ ...prev, annualExportTonnes: event.target.value }))
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="preferredPort">Preferred Indian Port Region</Label>
                    <select
                      id="preferredPort"
                      className="h-10 rounded-md border border-[#d7cab8] bg-white px-3 text-sm"
                      value={form.preferredPort}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          preferredPort: event.target.value as ProfileForm["preferredPort"],
                        }))
                      }
                    >
                      <option value="west">West Coast</option>
                      <option value="south">South Coast</option>
                      <option value="east">East Coast</option>
                      <option value="north">Inland / Multimodal</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="targetMarkets">Target EU Markets (comma-separated)</Label>
                  <Input
                    id="targetMarkets"
                    value={form.targetMarkets}
                    onChange={(event) => setForm((prev) => ({ ...prev, targetMarkets: event.target.value }))}
                  />
                </div>

                <div className="grid gap-2">
                  <p className="text-sm font-medium text-[#2f2a25]">CBAM Readiness</p>
                  <div className="grid gap-2 md:grid-cols-3">
                    {readinessOptions.map((option) => {
                      const active = form.cbamReadiness === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          className={`rounded-xl border px-3 py-2 text-left transition ${
                            active
                              ? "border-[#1f635b] bg-[#1f635b]/10 shadow-sm"
                              : "border-[#d7cab8] bg-white hover:border-[#baa98f]"
                          }`}
                          onClick={() => setForm((prev) => ({ ...prev, cbamReadiness: option.value }))}
                        >
                          <p className="text-sm font-semibold text-[#2f2a25]">{option.label}</p>
                          <p className="mt-1 text-xs text-[#5d564d]">{option.helper}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-2">
                  <p className="text-sm font-medium text-[#2f2a25]">Available Certifications</p>
                  <div className="flex flex-wrap gap-2">
                    {certificationOptions.map((item) => {
                      const active = form.certifications.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? "border-[#0f6459] bg-[#0f6459] text-white"
                              : "border-[#d6c9b8] bg-white text-[#5a5248] hover:border-[#a6937c]"
                          }`}
                          onClick={() => toggleCertification(item)}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-1">
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="h-11 w-full bg-[#0f6459] text-white hover:bg-[#0a5048]"
                  >
                    {isLoading ? (
                      <>Running Opportunity Scan...</>
                    ) : (
                      <>
                        Generate Ranked Opportunities
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="border-[#d9cfc2] bg-[#1f2f33] text-slate-100">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.14em]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Launch Logic
                </p>
                <h2
                  className="text-2xl"
                  style={{ fontFamily: '"Iowan Old Style","Palatino Linotype","Book Antiqua",Palatino,serif' }}
                >
                  Compliance Fit first, then sales velocity.
                </h2>
                <p className="text-sm text-slate-300">
                  New exporters typically lose deals on documentation quality, not price. This scorer
                  prioritizes markets where your current evidence maturity can realistically win.
                </p>

                {topMatch ? (
                  <div className="rounded-2xl border border-white/20 bg-white/10 p-4">
                    <p className="text-xs uppercase tracking-[0.14em] text-slate-300">Top Match</p>
                    <p className="mt-1 text-lg font-semibold text-white">{topMatch.country}</p>
                    <p className="text-sm text-slate-200">{topMatch.buyerCluster}</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <p className="rounded-md bg-white/10 px-2 py-1">Score: {topMatch.score}</p>
                      <p className="rounded-md bg-white/10 px-2 py-1">Margin: {topMatch.marginBand}</p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-white/30 p-4 text-sm text-slate-300">
                    Run the scanner to see your first market recommendation and action plan.
                  </div>
                )}

                <p className="text-xs text-slate-400">
                  Signals are based on open trade patterns and compliance heuristics; validate with commercial outreach.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {result && (
          <section className="space-y-3">
            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                result.dataProvenance.mode === "generated_trade_dataset"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <p className="inline-flex items-center gap-1 font-semibold uppercase tracking-[0.12em]">
                <Database className="h-3.5 w-3.5" />
                Data provenance
              </p>
              <p className="mt-1">
                {result.dataProvenance.mode === "generated_trade_dataset"
                  ? "Using generated trade dataset from configured source files."
                  : "Using heuristic seed dataset. Connect generated trade data before production launch."}
              </p>
              <p className="mt-1 text-[11px] opacity-90">
                {result.dataProvenance.asOf
                  ? `As of ${new Date(result.dataProvenance.asOf).toLocaleDateString()}`
                  : "As of date unavailable"}
                {result.dataProvenance.sourceCount > 0
                  ? ` · Sources: ${result.dataProvenance.sourceNames.join(", ")}`
                  : ""}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <h2
                className="text-2xl text-[#2f2a25]"
                style={{ fontFamily: '"Iowan Old Style","Palatino Linotype","Book Antiqua",Palatino,serif' }}
              >
                Ranked Opportunity Queue
              </h2>
              <p className="text-xs text-[#6b6256]">Generated {new Date(result.generatedAt).toLocaleString()}</p>
            </div>
            <div className="grid gap-3">
              {result.matches.map((match) => (
                <Card key={match.id} className="border-[#d9cfc2] bg-white/90">
                  <CardContent className="pt-5">
                    <div className="grid gap-4 md:grid-cols-[1.2fr_1fr_1.2fr]">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-3 w-3 rounded-full bg-gradient-to-r ${
                              countryAccent[match.country] ?? "from-slate-300 to-slate-500"
                            }`}
                          />
                          <p className="text-lg font-semibold text-[#2f2a25]">{match.country}</p>
                        </div>
                        <p className="text-sm text-[#5a5248]">{match.buyerCluster}</p>
                        <p className="text-xs text-[#706658]">{match.buyerType}</p>
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="rounded-full border border-[#d8cbba] bg-[#f8f3ea] px-2 py-1">
                            Demand: {match.annualDemandTonnes.toLocaleString()} t
                          </span>
                          <span className="rounded-full border border-[#d8cbba] bg-[#f8f3ea] px-2 py-1">
                            CBAM: {match.cbamExposure}
                          </span>
                          <span className="rounded-full border border-[#d8cbba] bg-[#f8f3ea] px-2 py-1">
                            Margin: {match.marginBand}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#d8cbba] bg-[#faf6ed] p-3">
                        <div className="flex items-center gap-2 text-[#5f564a]">
                          <Gauge className="h-4 w-4" />
                          <p className="text-xs uppercase tracking-[0.12em]">Fit Score</p>
                        </div>
                        <p className="mt-1 text-3xl font-semibold text-[#1f635b]">{match.score}</p>
                        <p
                          className={`mt-2 inline-flex rounded-full border px-2 py-1 text-[11px] font-semibold ${
                            confidenceBadge[match.confidenceBand]
                          }`}
                        >
                          {match.confidenceBand.toUpperCase()} CONFIDENCE
                        </p>
                        <div className="mt-3 space-y-1 text-xs text-[#665e52]">
                          <p>Product fit: {match.fitBreakdown.productMatch}</p>
                          <p>HS fit: {match.fitBreakdown.hsMatch}</p>
                          <p>Readiness impact: {match.fitBreakdown.readinessContribution}</p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div>
                          <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#4e675f]">
                            <Sparkles className="h-3.5 w-3.5" />
                            Compliance actions
                          </p>
                          <ul className="mt-1 space-y-1 text-sm text-[#5a5248]">
                            {match.complianceActions.slice(0, 3).map((action) => (
                              <li key={action}>• {action}</li>
                            ))}
                          </ul>
                        </div>
                        {match.riskFlags.length > 0 && (
                          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2">
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-rose-700">
                              Watchouts
                            </p>
                            <ul className="mt-1 space-y-1 text-xs text-rose-700">
                              {match.riskFlags.map((risk) => (
                                <li key={risk}>• {risk}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#dccfbf] bg-white px-3 py-1 text-xs text-[#665f56]">
              <MapPinned className="h-3.5 w-3.5" />
              {result.note}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
