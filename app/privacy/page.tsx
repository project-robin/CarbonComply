import { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy - CarbonComply",
  description: "Privacy Policy for CarbonComply carbon compliance platform",
};

export default function PrivacyPage() {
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
          <h1 className="text-3xl font-bold text-slate-900 mb-6">Privacy Policy</h1>
          <p className="text-slate-600 mb-6">Last updated: February 7, 2026</p>

          <div className="prose prose-slate max-w-none">
            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">1. Introduction</h2>
            <p className="text-slate-600 mb-4">
              CarbonComply (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) is committed to protecting your privacy.
              This Privacy Policy explains how we collect, use, disclose, and safeguard your
              information when you use our carbon compliance platform.
            </p>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">2. Information We Collect</h2>
            <h3 className="text-lg font-medium text-slate-900 mt-6 mb-3">2.1 Personal Information</h3>
            <ul className="list-disc list-inside text-slate-600 mb-4 space-y-2">
              <li>Name and email address</li>
              <li>Company name and GST number</li>
              <li>Billing information</li>
              <li>Authentication credentials (managed by Clerk)</li>
            </ul>

            <h3 className="text-lg font-medium text-slate-900 mt-6 mb-3">2.2 Business Data</h3>
            <ul className="list-disc list-inside text-slate-600 mb-4 space-y-2">
              <li>Facility information (location, type)</li>
              <li>Activity data (electricity bills, fuel consumption, etc.)</li>
              <li>Carbon emission calculations</li>
              <li>Uploaded documents (invoices, bills)</li>
            </ul>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">3. How We Use Your Information</h2>
            <p className="text-slate-600 mb-4">We use the information we collect to:</p>
            <ul className="list-disc list-inside text-slate-600 mb-4 space-y-2">
              <li>Provide carbon accounting and compliance services</li>
              <li>Generate CBAM and other regulatory reports</li>
              <li>Communicate with you about your account and services</li>
              <li>Improve our platform and user experience</li>
              <li>Comply with legal obligations</li>
            </ul>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">4. Data Security</h2>
            <p className="text-slate-600 mb-4">
              We implement appropriate technical and organizational measures to protect your
              data, including encryption at rest and in transit, secure authentication via
              Clerk, and regular security audits.
            </p>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">5. Your Rights</h2>
            <p className="text-slate-600 mb-4">Under GDPR and other applicable laws, you have the right to:</p>
            <ul className="list-disc list-inside text-slate-600 mb-4 space-y-2">
              <li>Access your personal data</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Export your data</li>
              <li>Object to processing</li>
            </ul>

            <h2 className="text-xl font-semibold text-slate-900 mt-8 mb-4">6. Contact Us</h2>
            <p className="text-slate-600 mb-4">
              If you have questions about this Privacy Policy, please contact us at:
            </p>
            <p className="text-slate-600">Email: privacy@carboncomply.io</p>
          </div>
        </div>
      </div>
    </div>
  );
}
