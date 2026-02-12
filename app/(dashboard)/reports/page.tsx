"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, useConvexAuth, useMutation, useQuery } from "@/components/convex-provider";
import { AlertCircle, CheckCircle, Download, FileSpreadsheet, FileText, Globe, Loader2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "@/components/ui/toast";
import {
  PLAN_LABELS,
  REPORT_DEFINITIONS,
  getReportAvailability,
  normalizePlan,
} from "@/lib/product-config.mjs";
import { getTotalEmissionsKg } from "@/lib/report-utils.mjs";
import { getUserFacingErrorMessage } from "@/lib/user-facing-errors.mjs";
import * as XLSX from "xlsx";
import type { Id } from "@/convex/_generated/dataModel";

const reportVisuals: Record<string, { icon: LucideIcon; color: string }> = {
  cbam: { icon: Globe, color: "bg-blue-100 text-blue-600" },
  "carbon-footprint": { icon: FileText, color: "bg-emerald-100 text-emerald-600" },
  brsr: { icon: FileSpreadsheet, color: "bg-amber-100 text-amber-600" },
};

type ReportType = "cbam" | "brsr" | "carbon-footprint";
type PlanType = "free" | "exporter" | "enterprise";
type CarbonExportFormat = "json" | "pdf" | "xlsx";

type CarbonExportPayload = {
  metadata: {
    reportId: string;
    reportType: string;
    artifactFormat: CarbonExportFormat;
    generatedAt: string;
    period: string;
    schemaVersion: string;
    artifactVersion: string;
    organization: {
      id: string;
      name: string;
    };
    factorSources: string[];
    methodology: string;
    dataQuality?: {
      orphanedActivityCount: number;
      orphanedFacilityIds: string[];
    };
  };
  summary: {
    organization: string;
    period: string;
    totalEmissionsKg: number;
    totalEmissionsTons: number;
    scope1Kg: number;
    scope2Kg: number;
    scope3Kg: number;
    facilityCount: number;
    activityCount: number;
  };
  facilities: Array<{
    name: string;
    location: string;
    state: string;
    type: string;
    emissionsKg: number;
    emissionsTons: number;
  }>;
  activities: Array<{
    facility: string;
    facilityId?: string;
    type: string;
    subType: string;
    description: string;
    quantity: number;
    unit: string;
    emissionFactor: number;
    emissionFactorSource: string;
    calculatedEmissionsKg: number;
    scope: string;
    period: string;
  }>;
  fileName: string;
};

type LegacyCarbonExportPayload = {
  summary?: {
    organization?: string;
    period?: string;
    totalEmissionsKg?: string | number;
    totalEmissionsTons?: string | number;
    scope1Kg?: string | number;
    scope2Kg?: string | number;
    scope3Kg?: string | number;
    facilityCount?: number;
    activityCount?: number;
  };
  facilities?: CarbonExportPayload["facilities"];
  activities?: CarbonExportPayload["activities"];
  fileName?: string;
};

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const MIN_PERIOD = "2000-01";

function isSupportedPeriod(period: string, maxPeriod: string): boolean {
  return PERIOD_PATTERN.test(period) && period >= MIN_PERIOD && period <= maxPeriod;
}

function escapePdfText(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)");
}

function createSimplePdfBlob(lines: string[]): Blob {
  const header = "%PDF-1.4\n";
  const textLines = lines
    .slice(0, 60)
    .map((line, index) => `BT /F1 11 Tf 40 ${780 - index * 12} Td (${escapePdfText(line)}) Tj ET`)
    .join("\n");

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    `5 0 obj << /Length ${textLines.length} >> stream\n${textLines}\nendstream endobj`,
  ];

  let body = "";
  const offsets: number[] = [0];
  let cursor = header.length;
  for (const object of objects) {
    offsets.push(cursor);
    body += `${object}\n`;
    cursor = header.length + body.length;
  }

  const xrefStart = header.length + body.length;
  const xref = [
    "xref",
    `0 ${objects.length + 1}`,
    "0000000000 65535 f ",
    ...offsets.slice(1).map((offset) => `${offset.toString().padStart(10, "0")} 00000 n `),
  ].join("\n");

  const trailer = `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return new Blob([`${header}${body}${xref}\n${trailer}`], { type: "application/pdf" });
}

function isLegacyFormatValidationError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error || "");
  return message.includes("extra field `format`");
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function handleDownloadJSON(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  downloadBlob(blob, filename);
}

function handleDownloadXML(xml: string, filename: string) {
  const blob = new Blob([xml], { type: "application/xml" });
  downloadBlob(blob, filename);
}

function handleDownloadXLSX(data: CarbonExportPayload, filename: string) {
  const workbook = XLSX.utils.book_new();

  const summaryRows = [
    { metric: "Organization", value: data.metadata.organization.name },
    { metric: "Organization ID", value: data.metadata.organization.id },
    { metric: "Period", value: data.summary.period },
    { metric: "Total Emissions (kg CO2e)", value: data.summary.totalEmissionsKg },
    { metric: "Total Emissions (t CO2e)", value: data.summary.totalEmissionsTons },
    { metric: "Scope 1 (kg CO2e)", value: data.summary.scope1Kg },
    { metric: "Scope 2 (kg CO2e)", value: data.summary.scope2Kg },
    { metric: "Scope 3 (kg CO2e)", value: data.summary.scope3Kg },
    { metric: "Facilities", value: data.summary.facilityCount },
    { metric: "Activities", value: data.summary.activityCount },
    { metric: "Methodology", value: data.metadata.methodology },
    { metric: "Schema Version", value: data.metadata.schemaVersion },
    { metric: "Artifact Version", value: data.metadata.artifactVersion },
    { metric: "Factor Sources", value: data.metadata.factorSources.join(" | ") || "Unspecified" },
    { metric: "Generated At", value: data.metadata.generatedAt },
  ];

  const summarySheet = XLSX.utils.json_to_sheet(summaryRows);
  const facilitiesSheet = XLSX.utils.json_to_sheet(data.facilities);
  const activitiesSheet = XLSX.utils.json_to_sheet(data.activities);

  XLSX.utils.book_append_sheet(workbook, summarySheet, "Summary");
  XLSX.utils.book_append_sheet(workbook, facilitiesSheet, "Facilities");
  XLSX.utils.book_append_sheet(workbook, activitiesSheet, "Activities");

  const workbookBinary = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([workbookBinary], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  downloadBlob(blob, filename);
}

async function handleDownloadPDF(data: CarbonExportPayload, filename: string) {
  const factorSources =
    data.metadata.factorSources.length > 0 ? data.metadata.factorSources.join(", ") : "Unspecified";
  const lines = [
    "GHG Protocol Report",
    `Organization: ${data.metadata.organization.name}`,
    `Organization ID: ${data.metadata.organization.id || "N/A"}`,
    `Period: ${data.summary.period}`,
    `Generated At: ${data.metadata.generatedAt}`,
    `Methodology: ${data.metadata.methodology}`,
    `Schema Version: ${data.metadata.schemaVersion}`,
    `Artifact Version: ${data.metadata.artifactVersion}`,
    `Total Emissions: ${data.summary.totalEmissionsTons.toFixed(4)} t CO2e`,
    `Scope 1: ${(data.summary.scope1Kg / 1000).toFixed(4)} t CO2e`,
    `Scope 2: ${(data.summary.scope2Kg / 1000).toFixed(4)} t CO2e`,
    `Scope 3: ${(data.summary.scope3Kg / 1000).toFixed(4)} t CO2e`,
    `Factor Sources: ${factorSources}`,
    `Facilities: ${data.facilities.length}`,
    ...data.facilities.slice(0, 12).map(
      (facility) =>
        `- ${facility.name} | ${facility.state} | ${facility.emissionsTons.toFixed(4)} t CO2e`
    ),
    `Activities: ${data.activities.length}`,
    ...data.activities.slice(0, 18).map(
      (activity) =>
        `- ${activity.facility} | ${activity.subType} | ${activity.quantity} ${activity.unit} | ${activity.calculatedEmissionsKg.toFixed(2)} kg CO2e`
    ),
  ];
  const blob = createSimplePdfBlob(lines);
  downloadBlob(blob, filename);
}

function withExtension(fileName: string, extension: string) {
  return fileName.replace(/\.[^.]+$/, `.${extension}`);
}

function normalizeCarbonPayload(
  payload: CarbonExportPayload | LegacyCarbonExportPayload,
  fallback: { reportId: string; period: string; format: CarbonExportFormat }
): CarbonExportPayload {
  const maybePayload = payload as CarbonExportPayload;
  if (maybePayload?.metadata?.schemaVersion && maybePayload?.summary && maybePayload?.fileName) {
    return maybePayload;
  }

  const legacyPayload = payload as LegacyCarbonExportPayload;
  const parseMetric = (value: string | number | undefined) => {
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };
  const activities = Array.isArray(legacyPayload.activities) ? legacyPayload.activities : [];
  const factorSources = [...new Set(
    activities
      .map((activity) => activity?.emissionFactorSource)
      .filter((source): source is string => typeof source === "string" && source.length > 0)
  )];

  return {
    metadata: {
      reportId: fallback.reportId,
      reportType: "carbon-footprint",
      artifactFormat: fallback.format,
      generatedAt: new Date().toISOString(),
      period: fallback.period,
      schemaVersion: "carboncomply-report/v1",
      artifactVersion: "2026.02.1",
      organization: {
        id: "",
        name: legacyPayload.summary?.organization || "Unknown Organization",
      },
      factorSources,
      methodology: "CEA v21.0 + IPCC 2006",
    },
    summary: {
      organization: legacyPayload.summary?.organization || "Unknown Organization",
      period: legacyPayload.summary?.period || fallback.period,
      totalEmissionsKg: parseMetric(legacyPayload.summary?.totalEmissionsKg),
      totalEmissionsTons: parseMetric(legacyPayload.summary?.totalEmissionsTons),
      scope1Kg: parseMetric(legacyPayload.summary?.scope1Kg),
      scope2Kg: parseMetric(legacyPayload.summary?.scope2Kg),
      scope3Kg: parseMetric(legacyPayload.summary?.scope3Kg),
      facilityCount:
        typeof legacyPayload.summary?.facilityCount === "number"
          ? legacyPayload.summary.facilityCount
          : (legacyPayload.facilities || []).length,
      activityCount:
        typeof legacyPayload.summary?.activityCount === "number"
          ? legacyPayload.summary.activityCount
          : activities.length,
    },
    facilities: legacyPayload.facilities || [],
    activities,
    fileName: legacyPayload.fileName || `Carbon_Report_${fallback.period}.${fallback.format}`,
  };
}

export default function ReportsPage() {
  const { isAuthenticated } = useConvexAuth();
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [generating, setGenerating] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const maxPeriod = new Date().toISOString().slice(0, 7);
  const hasValidPeriod = isSupportedPeriod(period, maxPeriod);

  const calculations = useQuery(
    api.activityData.getCalculations,
    isAuthenticated && hasValidPeriod ? { period } : "skip"
  );
  const org = useQuery(api.organizations.getCurrent, isAuthenticated ? {} : "skip") as
    | { plan?: string }
    | null
    | undefined;
  const createReport = useMutation(api.reports.create);
  const generateCBAMXML = useMutation(api.reports.generateCBAMXML);
  const generateExcelData = useMutation(api.reports.generateExcelData);

  const totalEmissionsKg = getTotalEmissionsKg(calculations);
  const isSummaryLoading = hasValidPeriod && totalEmissionsKg === null;
  const currentPlan = normalizePlan(org?.plan) as PlanType;

  const requestCarbonExportPayload = async (
    reportId: Id<"reports">,
    format: CarbonExportFormat
  ): Promise<CarbonExportPayload> => {
    try {
      const payload = (await generateExcelData({ reportId, format })) as CarbonExportPayload;
      return normalizeCarbonPayload(payload, { reportId, period, format });
    } catch (error: unknown) {
      if (!isLegacyFormatValidationError(error)) throw error;
      const payload = (await generateExcelData({ reportId })) as LegacyCarbonExportPayload;
      return normalizeCarbonPayload(payload, { reportId, period, format });
    }
  };

  const handleGenerateReport = async (type: ReportType, exportFormat?: CarbonExportFormat) => {
    if (!isAuthenticated) return;
    if (!hasValidPeriod) {
      const message = `Select a valid reporting period between ${MIN_PERIOD} and ${maxPeriod}.`;
      setError(message);
      toast.error("Invalid reporting period", message);
      return;
    }

    const report = REPORT_DEFINITIONS.find((item) => item.id === type);
    if (!report) return;

    const availability = getReportAvailability(report, currentPlan);
    if (!availability.enabled) {
      if (availability.reason === "plan-upgrade") {
        toast.info("Plan upgrade required", `${availability.ctaLabel} to access ${report.name}.`);
      } else {
        toast.info("Coming Soon", `${report.name} is not available yet.`);
      }
      return;
    }

    const generationKey = exportFormat ? `${type}:${exportFormat}` : type;
    setGenerating(generationKey);
    setError(null);

    try {
      const reportId = await createReport({ type, period });

      if (type === "cbam") {
        const { xml, fileName } = await generateCBAMXML({ reportId });
        handleDownloadXML(xml, fileName);
        toast.success("CBAM XML Generated", "Your CBAM XML package has been downloaded.");
      } else if (type === "carbon-footprint") {
        const format = exportFormat ?? "json";
        const exportData = await requestCarbonExportPayload(reportId, format);

        if (format === "json") {
          handleDownloadJSON(exportData, withExtension(exportData.fileName, "json"));
          toast.success("JSON Report Generated", "Your JSON report has been downloaded.");
        }

        if (format === "xlsx") {
          handleDownloadXLSX(exportData, withExtension(exportData.fileName, "xlsx"));
          toast.success("XLSX Report Generated", "Your XLSX workbook has been downloaded.");
        }

        if (format === "pdf") {
          await handleDownloadPDF(exportData, withExtension(exportData.fileName, "pdf"));
          toast.success("PDF Report Generated", "Your PDF report has been downloaded.");
        }
      } else if (type === "brsr") {
        toast.info("Coming Soon", "BRSR reporting will be available soon.");
      }
    } catch (err: unknown) {
      console.error("Error generating report:", err);
      const errorMessage = getUserFacingErrorMessage(
        err,
        "Failed to generate report. Please verify plan permissions and try again."
      );
      setError(errorMessage);
      toast.error("Report Generation Failed", errorMessage);
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="text-slate-600">Generate compliance-ready reports</p>
          <p className="text-xs text-slate-500 mt-1">Current plan: {PLAN_LABELS[currentPlan]}</p>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="period" className="text-sm text-slate-600">Period:</Label>
          <Input
            id="period"
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            min={MIN_PERIOD}
            max={maxPeriod}
            className="w-40"
          />
        </div>
      </div>

      {error && (
        <Card className="bg-red-50 border-red-200">
          <CardContent className="pt-6">
            <div className="flex items-start gap-4">
              <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-red-900">Error Generating Report</h3>
                <p className="text-sm text-red-800 mt-1">{error}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-emerald-50 border-emerald-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-emerald-900">Data Ready for Export</h3>
              <p className="text-sm text-emerald-800 mt-1">
                {!hasValidPeriod
                  ? `Select a period between ${MIN_PERIOD} and ${maxPeriod} to load reconciled totals.`
                  : isSummaryLoading
                  ? "Loading emissions summary..."
                  : `Your ${((totalEmissionsKg ?? 0) / 1000).toFixed(2)} t CO₂e emissions data is calculated using official CEA India and IPCC 2006 factors. Reports include full audit trail for third-party verification.`}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORT_DEFINITIONS.map((report) => {
          const visual = reportVisuals[report.id] ?? {
            icon: FileText,
            color: "bg-slate-100 text-slate-600",
          };
          const Icon = visual.icon;
          const availability = getReportAvailability(report, currentPlan);
          const supportedFormats = Array.isArray(report.supportedFormats)
            ? (report.supportedFormats as CarbonExportFormat[])
            : [];
          const isCarbonReport = report.id === "carbon-footprint";

          return (
            <Card key={report.id} className={!availability.enabled ? "opacity-80" : ""}>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className={`h-12 w-12 rounded-lg flex items-center justify-center ${visual.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{report.name}</h3>
                      {!report.implemented && (
                        <span className="text-xs px-2 py-0.5 bg-slate-100 rounded-full text-slate-500">
                          Coming Soon
                        </span>
                      )}
                      {report.minimumPlan !== "free" && (
                        <span className="text-xs px-2 py-0.5 bg-slate-100 rounded-full text-slate-500">
                          {PLAN_LABELS[report.minimumPlan as PlanType]}+
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 mt-1">{report.description}</p>
                    <div className="flex items-center gap-4 mt-3">
                      <span className="text-xs text-slate-400">Format: {report.format}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t">
                  {isCarbonReport && availability.enabled ? (
                    <div className="grid grid-cols-3 gap-2">
                      {supportedFormats.map((format) => {
                        const isGenerating = generating === `${report.id}:${format}`;
                        return (
                          <Button
                            key={format}
                            variant="outline"
                            disabled={isGenerating || generating !== null}
                            onClick={() => handleGenerateReport("carbon-footprint", format)}
                          >
                            {isGenerating ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                {format.toUpperCase()}
                              </>
                            ) : (
                              <>
                                <Download className="h-4 w-4 mr-2" />
                                {format.toUpperCase()}
                              </>
                            )}
                          </Button>
                        );
                      })}
                    </div>
                  ) : (
                    <Button
                      variant={availability.enabled ? "default" : "outline"}
                      className="w-full"
                      disabled={!availability.enabled || generating === report.id}
                      onClick={() => handleGenerateReport(report.id as ReportType)}
                    >
                      {generating === report.id ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4 mr-2" />
                          {availability.ctaLabel}
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Third-Party Verification</CardTitle>
          <CardDescription>Get your data verified by accredited bodies</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              All reports include complete audit trails with emission factor sources,
              calculation methodologies, and uncertainty analysis. Ready for verification by:
            </p>
            <div className="flex flex-wrap gap-2">
              {["TÜV SÜD", "Bureau Veritas", "SGS", "DNV", "Intertek"].map((verifier) => (
                <span
                  key={verifier}
                  className="px-3 py-1 bg-slate-100 rounded-full text-sm text-slate-600"
                >
                  {verifier}
                </span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
