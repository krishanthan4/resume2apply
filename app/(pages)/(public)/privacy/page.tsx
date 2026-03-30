import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      <nav className="border-b border-slate-100 sticky top-0 bg-white/80 backdrop-blur-md z-50">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors">
            <ArrowLeft size={16} />
            Back to Home
          </Link>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-6 md:py-5">
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-900 mb-4">
          Privacy Policy
        </h1>
        <p className="text-slate-500 font-medium mb-12">
          Last updated: March 30, 2026
        </p>

        <div className="space-y-12">
          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">1. Introduction</h2>
            <p className="text-slate-600 leading-relaxed">
              Welcome to Resume2Apply. We are committed to protecting your personal information and your right to privacy. If you have any questions or concerns about our policy, or our practices with regards to your personal information, please contact us.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">2. Information We Collect</h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              We collect personal information that you voluntarily provide to us when registering on the platform, expressing an interest in obtaining information about us or our products and services, or otherwise contacting us.
            </p>
            <ul className="list-disc pl-6 space-y-4 text-slate-600 mb-8">
              <li><strong>Personal Data:</strong> Name, email address, password, and professional history (for resume generation).</li>
              <li><strong>Credentials:</strong> If you connect your Gmail or Outlook account, we store necessary OAuth tokens to send emails on your behalf. These tokens are stored securely and encrypted.</li>
              <li><strong>Usage Data:</strong> Information about your interactions with the platform.</li>
            </ul>

            <div className="bg-slate-50 p-6 rounded-xl border border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Google API Scope Disclosure</h3>
              <p className="text-slate-600 text-sm mb-4 leading-relaxed">
                Resume2Apply request access to the following Google API scopes to provide core platform functionality:
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px] border-collapse">
                  <thead className="text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-3 py-2 border-b border-slate-200">API / Scope</th>
                      <th className="px-3 py-2 border-b border-slate-200">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-600">
                    <tr>
                      <td className="px-3 py-3 font-mono text-[11px]">.../auth/userinfo.email</td>
                      <td className="px-3 py-3">See your primary Google Account email address</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-3 font-mono text-[11px]">.../auth/userinfo.profile</td>
                      <td className="px-3 py-3">See your personal info, including any personal info you&apos;ve made publicly available</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-3 font-mono text-[11px]">openid</td>
                      <td className="px-3 py-3">Associate you with your personal info on Google</td>
                    </tr>
                    <tr className="bg-blue-100/30">
                      <td className="px-3 py-3 font-mono text-[11px] font-bold text-blue-700">.../auth/gmail.send (Sensitive)</td>
                      <td className="px-3 py-3 font-bold text-slate-900">Send email on your behalf</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">3. How We Use Your Information</h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              We use the information we collect or receive:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-slate-600">
              <li>To facilitate account creation and logon process.</li>
              <li>To provide the core services of the platform, such as resume generation and email scheduling.</li>
              <li>To manage user accounts and provide support.</li>
              <li>To monitor the performance and security of our services.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">4. Data Storage and Security</h2>
            <p className="text-slate-600 leading-relaxed">
              Your data is stored in your own MongoDB instance if you are self-hosting, or in our secure cloud database if using the hosted version. We implement a variety of security measures to maintain the safety of your personal information when you enter, submit, or access your personal information.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">5. Data Sharing, Transfer, and Disclosure</h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              We do not sell, trade, or otherwise transfer your personal information to outside parties. We only share, transfer, or disclose your data in the following limited circumstances:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-slate-600 mb-4">
              <li><strong>To Provide Services:</strong> We share data with trusted service providers who help us operate our platform (e.g., hosting providers like Vercel or database providers like MongoDB Atlas). These parties are bound by confidentiality agreements.</li>
              <li><strong>Legal Requirements:</strong> We may disclose information if required to do so by law or in response to valid requests by public authorities.</li>
              <li><strong>Business Transfers:</strong> If we are involved in a merger, acquisition, or asset sale, your personal information may be transferred as part of that transaction.</li>
            </ul>

            <div className="bg-blue-50/50 p-6 rounded-xl border border-blue-100 mt-6">
              <h3 className="text-lg font-bold text-blue-900 mb-3">Google Limited Use Disclosure</h3>
              <p className="text-slate-700 text-sm leading-relaxed mb-4">
                Regarding data obtained through Google OAuth, Resume2Apply strictly adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer" className="text-blue-700 font-semibold underline">Google API Services User Data Policy</a>, including the Limited Use requirements.
              </p>
              <ul className="list-disc pl-6 space-y-3 text-slate-700 text-[13px]">
                <li><strong>No Sharing/Transfer:</strong> We do not share, transfer, or disclose your Google user data to any third parties, except as strictly necessary to provide or improve the core features of our platform (e.g., sending emails via the Gmail API on your behalf), to comply with applicable laws, or as part of a merger or acquisition.</li>
                <li><strong>No Advertising:</strong> We do not use or transfer Google user data for serving advertisements, including retargeting, personalized, or interest-based advertising.</li>
                <li><strong>No Human Review:</strong> We do not allow humans to read your Google user data unless we have your affirmative agreement for specific messages, it is necessary for security purposes (e.g., investigating a bug or abuse), to comply with applicable laws, or for our internal operations and even then only when the data have been aggregated and anonymized.</li>
                <li><strong>No AI Model Training:</strong> We do **NOT** use Google user data to train, retrain, or fine-tune Artificial Intelligence (AI) or Machine Learning (ML) models.</li>
              </ul>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">6. Your Rights</h2>
            <p className="text-slate-600 leading-relaxed">
              Depending on your location, you may have certain rights regarding your personal information, including the right to access, correct, or delete your data. You can manage most of your data directly through the platform dashboard.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-slate-900 mb-4">7. Changes to This Policy</h2>
            <p className="text-slate-600 leading-relaxed">
              We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page.
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-100 py-12 bg-slate-50">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <p className="text-slate-500 text-sm">
            &copy; {new Date().getFullYear()} Resume2Apply. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
