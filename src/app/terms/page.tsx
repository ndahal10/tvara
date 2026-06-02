import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service — Tvara',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <nav className="flex items-center justify-between px-8 py-6 border-b border-white/10">
        <Link href="/">
          <img src="/logo.png" alt="Tvara" className="h-10 w-auto invert mix-blend-screen" />
        </Link>
        <Link href="/login" className="text-white/50 hover:text-white text-sm transition-colors">
          Sign in
        </Link>
      </nav>

      <div className="max-w-2xl mx-auto px-8 py-16">
        <h1 className="font-display text-5xl uppercase tracking-tight mb-2">Terms of Service</h1>
        <p className="text-white/40 text-sm mb-12">Last updated: June 2, 2026</p>

        <div className="space-y-10 text-white/70 text-sm leading-relaxed">

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">1. Acceptance</h2>
            <p>By accessing or using Tvara, you agree to these terms. If you do not agree, do not use the service.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">2. Access</h2>
            <p>Tvara is currently invite-only. Access is granted at our sole discretion. We reserve the right to approve, reject, or revoke access at any time without notice or explanation.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">3. Your Account</h2>
            <p>You are responsible for maintaining the security of your account credentials. You must not share your account or allow others to access the service under your credentials.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">4. Acceptable Use</h2>
            <p>You agree not to:</p>
            <ul className="mt-3 space-y-1.5 list-disc list-inside">
              <li>Attempt to reverse-engineer, scrape, or abuse the service</li>
              <li>Submit false or misleading data</li>
              <li>Use the service for any unlawful purpose</li>
              <li>Attempt to gain unauthorized access to other users&apos; data</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">5. Health Disclaimer</h2>
            <p>Tvara provides AI-generated training suggestions for informational purposes only. It is not a substitute for professional medical or coaching advice. Consult a qualified professional before beginning any training program, especially if you have a medical condition or injury history.</p>
            <p className="mt-3">You assume full responsibility for any physical activity undertaken based on Tvara&apos;s suggestions.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">6. Service Availability</h2>
            <p>We provide Tvara on an &ldquo;as-is&rdquo; basis. We make no guarantees of uptime, accuracy, or fitness for a particular purpose. We may modify, suspend, or discontinue the service at any time.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">7. Your Data</h2>
            <p>You retain ownership of the data you submit to Tvara. By using the service, you grant us a limited license to process your data solely for the purpose of providing the service. See our <Link href="/privacy" className="text-[#2200CC] hover:text-blue-400 transition-colors">Privacy Policy</Link> for details.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">8. Limitation of Liability</h2>
            <p>To the fullest extent permitted by law, Tvara and its operators shall not be liable for any indirect, incidental, or consequential damages arising from your use of the service.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">9. Changes</h2>
            <p>We may update these terms from time to time. Continued use of the service after changes constitutes acceptance of the updated terms.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">10. Contact</h2>
            <p>Questions? Reach us through the <Link href="/#contact" className="text-[#2200CC] hover:text-blue-400 transition-colors">contact form</Link> on our website.</p>
          </section>

        </div>
      </div>

      <footer className="border-t border-white/10 py-8 px-8">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <img src="/logo.png" alt="Tvara" className="h-6 w-auto invert mix-blend-screen opacity-60" />
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="text-white/30 hover:text-white/60 text-xs transition-colors">Privacy</Link>
            <span className="text-white/20 text-xs">© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
