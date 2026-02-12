import { auth } from "@clerk/nextjs/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Leaf,
  FileText,
  BarChart3,
  Globe,
  Shield,
  Check,
  ArrowRight,
  Factory,
  Award,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LANDING_PRICING_FEATURES } from "@/lib/product-config.mjs";

export default async function LandingPage() {
  const { userId } = await auth();
  if (userId) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Navbar */}
      <nav className="border-b bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <Leaf className="h-8 w-8 text-emerald-600" />
              <span className="text-xl font-bold text-slate-900">CarbonComply</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/sign-in" className="text-slate-600 hover:text-slate-900">
                Sign In
              </Link>
              <Button asChild>
                <Link href="/sign-up">Get Started Free</Link>
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <Badge className="mb-4 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
            Official CEA & IPCC Emission Factors
          </Badge>
          <h1 className="text-5xl md:text-6xl font-bold text-slate-900 mb-6">
            CBAM-Ready Carbon Data for
            <span className="text-emerald-600"> Indian Exporters</span>
          </h1>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto mb-8">
            Calculate emissions using official CEA India and IPCC 2006 factors.
            Generate verifier-ready data packages for CBAM compliance.
            BRSR Section B workflows are currently on the roadmap.
            Free plan available. No credit card required.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="gap-2" asChild>
              <Link href="/sign-up">
                Start Free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="#methodology">View Methodology</Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
            <div className="p-6 bg-white rounded-lg shadow-sm">
              <div className="text-3xl font-bold text-emerald-600">0.710</div>
              <div className="text-slate-600">kg CO₂/kWh</div>
              <div className="text-xs text-slate-500">CEA India FY 2024-25</div>
            </div>
            <div className="p-6 bg-white rounded-lg shadow-sm">
              <div className="text-3xl font-bold text-emerald-600">IPCC 2006</div>
              <div className="text-slate-600">Fuel Factors</div>
              <div className="text-xs text-slate-500">Official Guidelines</div>
            </div>
            <div className="p-6 bg-white rounded-lg shadow-sm">
              <div className="text-3xl font-bold text-emerald-600">Verifier</div>
              <div className="text-slate-600">Ready Reports</div>
              <div className="text-xs text-slate-500">TÜV, BV, SGS Compatible</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">How CBAM Compliance Works</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              We help Indian manufacturers prepare verified emissions data that EU importers can use for CBAM declarations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: "1", title: "Collect Data", desc: "Upload electricity bills, fuel invoices, material receipts" },
              { step: "2", title: "Calculate", desc: "Automatic calculation using CEA & IPCC official factors" },
              { step: "3", title: "Verify", desc: "Optional third-party verification by accredited bodies" },
              { step: "4", title: "Deliver", desc: "Provide CBAM-ready data package to your EU importer" },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-slate-600 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Official Standards & Methodology</h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Built on internationally recognized standards for credible, auditable carbon accounting
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <Globe className="h-10 w-10 text-emerald-600 mb-2" />
                <CardTitle>CEA India Factors</CardTitle>
                <CardDescription>
                  Official Central Electricity Authority emission factors. National grid factor: 0.710 kg CO₂/kWh (FY 2024-25).
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Factory className="h-10 w-10 text-emerald-600 mb-2" />
                <CardTitle>IPCC 2006 Guidelines</CardTitle>
                <CardDescription>
                  Fuel combustion emission factors from IPCC Guidelines for National Greenhouse Gas Inventories.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Award className="h-10 w-10 text-emerald-600 mb-2" />
                <CardTitle>Verification Ready</CardTitle>
                <CardDescription>
                  Generate auditor-ready documentation. Partner with TÜV, Bureau Veritas, SGS for verification.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <FileText className="h-10 w-10 text-emerald-600 mb-2" />
                <CardTitle>CBAM Data Package</CardTitle>
                <CardDescription>
                  Provide your EU importer with verified embedded emissions data per CBAM Regulation requirements.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <Shield className="h-10 w-10 text-emerald-600 mb-2" />
                <CardTitle>BRSR Roadmap</CardTitle>
                <CardDescription>
                  BRSR Section B support is planned. We will publish availability and rollout dates in-product.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <BarChart3 className="h-10 w-10 text-emerald-600 mb-2" />
                <CardTitle>Uncertainty Tracking</CardTitle>
                <CardDescription>
                  Track emission factor uncertainties per source. Calculate total uncertainty for verification.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Methodology Section */}
      <section id="methodology" className="py-20 px-4 bg-slate-50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Our Methodology</h2>
            <p className="text-slate-600">Transparent, standards-based calculations you can trust</p>
          </div>

          <Card>
            <CardContent className="pt-6">
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">Scope 1: Direct Emissions</h3>
                  <p className="text-slate-600 text-sm">
                    Fuel combustion emissions calculated using IPCC 2006 default emission factors.
                    Formula: Fuel Quantity × NCV × Emission Factor
                  </p>
                </div>
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-slate-900 mb-2">Scope 2: Indirect Emissions (Electricity)</h3>
                  <p className="text-slate-600 text-sm">
                    Location-based method using CEA India Weighted Average Emission Factor (WAEF): 0.710 kg CO₂/kWh (FY 2024-25).
                    Source: CO2 Baseline Database for the Indian Power Sector, Version 21.0 (Nov 2025)
                  </p>
                </div>
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-slate-900 mb-2">Scope 3: Value Chain Emissions</h3>
                  <p className="text-slate-600 text-sm">
                    Materials: Industry EPDs (World Steel, IAI, PlasticsEurope).
                    Transport: India GHG Program factors.
                    Waste: DEFRA 2024 conversion factors.
                  </p>
                </div>
                <div className="border-t pt-4">
                  <h3 className="font-semibold text-slate-900 mb-2">Global Warming Potential</h3>
                  <p className="text-slate-600 text-sm">
                    IPCC AR5 (Fifth Assessment Report) 100-year GWP values
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Simple Pricing</h2>
            <p className="text-slate-600">Start free. Upgrade for verification-ready reports.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Free Plan */}
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="text-xl">Free</CardTitle>
                <div className="text-3xl font-bold text-slate-900">₹0</div>
                <CardDescription>Forever free</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {LANDING_PRICING_FEATURES.free.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-emerald-600" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button className="w-full mt-6" variant="outline" asChild>
                  <Link href="/sign-up">Get Started</Link>
                </Button>
              </CardContent>
            </Card>

            {/* Exporter Plan */}
            <Card className="border-emerald-600 ring-2 ring-emerald-600">
              <CardHeader>
                <Badge className="w-fit mb-2 bg-emerald-100 text-emerald-800">Most Popular</Badge>
                <CardTitle className="text-xl">Exporter</CardTitle>
                <div className="text-3xl font-bold text-slate-900">₹2,999</div>
                <CardDescription>per month</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {LANDING_PRICING_FEATURES.exporter.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-emerald-600" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button className="w-full mt-6" asChild>
                  <Link href="/sign-up">Start Free Trial</Link>
                </Button>
              </CardContent>
            </Card>

            {/* Enterprise Plan */}
            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="text-xl">Enterprise</CardTitle>
                <div className="text-3xl font-bold text-slate-900">₹9,999</div>
                <CardDescription>per month</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {LANDING_PRICING_FEATURES.enterprise.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-emerald-600" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button className="w-full mt-6" variant="outline" asChild>
                  <Link href="/sign-up">Contact Sales</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Verification Partners */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Verification Partners</h2>
          <p className="text-slate-600 mb-8">
            Connect with accredited verification bodies for CBAM assurance workflows
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            {["TÜV SÜD", "Bureau Veritas", "SGS India", "UL India", "Intertek"].map((partner) => (
              <div key={partner} className="px-6 py-3 bg-white rounded-lg shadow-sm border">
                <span className="font-medium text-slate-700">{partner}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-emerald-900">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Prepare for CBAM 2026
          </h2>
          <p className="text-emerald-100 mb-8">
            EU importers need verified emissions data from January 1, 2026.
            Start collecting and calculating now with official CEA & IPCC factors.
          </p>
          <Button size="lg" variant="secondary" asChild>
            <Link href="/sign-up">Create Free Account</Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-2 mb-4">
            <Leaf className="h-6 w-6 text-emerald-600" />
            <span className="text-lg font-bold text-white">CarbonComply</span>
          </div>
          <p className="text-sm">
            CBAM-ready carbon accounting for Indian manufacturing exporters.
            Using official CEA India and IPCC 2006 emission factors.
          </p>
          <div className="border-t border-slate-800 mt-8 pt-8 text-sm">
            © 2026 CarbonComply. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
