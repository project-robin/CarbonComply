import { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service - CarbonComply",
  description: "Terms of Service for CarbonComply carbon compliance platform",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="mb-8">
          <Link href="/">
            <Button variant="ghost" className="pl-0">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-6">Terms of Service</h1>
          <p className="text-slate-600 mb-6">Last updated: February 7, 2026</p>

          <div className="prose prose-slate max-w-none">
            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">1. Acceptance of Terms</h2>
            <p className="text-slate-600 mb-4">
              By accessing or using CarbonComply, you agree to be bound by these Terms of Service.
              If you do not agree to these terms, please do not use our platform.
            </p>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">2. Description of Service</h2>
            <p className="text-slate-600 mb-4">
              CarbonComply provides carbon accounting and compliance tools for Indian exporters,
              including:
            </p>
            <ul className="list-disc list-inside text-slate-600 mb-4 space-y-2">
              <li>Carbon emission calculations based on official emission factors</li>
              <li>CBAM-compliant report generation</li>
              <li>Data storage and management</li>
              <li>Compliance tracking and reminders</li>
            </ul>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">3. User Accounts</h2>
            <p className="text-slate-600 mb-4">
              You are responsible for maintaining the confidentiality of your account credentials
              and for all activities that occur under your account. You agree to notify us
              immediately of any unauthorized use.
            </p>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">4. Data Accuracy</h2>
            <p className="text-slate-600 mb-4">
              You are solely responsible for the accuracy of data you input into the platform.
              CarbonComply uses official emission factors (CEA India, IPCC 2006) for calculations,
              but the accuracy of results depends on the accuracy of your input data.
            </p>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">5. Compliance Disclaimer</h2>
            <p className="text-slate-600 mb-4">
              While we strive to ensure our reports comply with current regulations, you are
              responsible for verifying that generated reports meet your specific compliance
              requirements. We recommend consulting with verification bodies for official submissions.
            </p>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">6. Subscription and Billing</h2>
            <p className="text-slate-600 mb-4">
              Some features require a paid subscription. You agree to pay all fees in accordance
              with the pricing displayed at the time of purchase. Subscriptions automatically
              renew unless cancelled.
            </p>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">7. Limitation of Liability</h2>
            <p className="text-slate-600 mb-4">
              CarbonComply shall not be liable for any indirect, incidental, special,
              consequential, or punitive damages arising from your use of the platform.
            </p>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">8. Governing Law</h2>
            <p className="text-slate-600 mb-4">
              These Terms shall be governed by and construed in accordance with the laws of
              India, without regard to conflict of law principles.
            </p>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">9. Contact Information</h2>
            <p className="text-slate-600">
              For questions about these Terms, please contact us at:
              <br />
              Email: legal@carboncomply.io
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
