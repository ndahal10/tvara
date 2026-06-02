import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — Tvara',
};

export default function PrivacyPage() {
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
        <h1 className="font-display text-5xl uppercase tracking-tight mb-2">Privacy Policy</h1>
        <p className="text-white/40 text-sm mb-12">Last updated: June 2, 2026</p>

        <div className="space-y-10 text-white/70 text-sm leading-relaxed">

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">1. What We Collect</h2>
            <p>When you use Tvara, we collect:</p>
            <ul className="mt-3 space-y-1.5 list-disc list-inside">
              <li><strong className="text-white/90">Account data</strong> — name and email address provided during signup</li>
              <li><strong className="text-white/90">Profile data</strong> — age, gender, weight, fitness level, weekly mileage, injury history, and training availability</li>
              <li><strong className="text-white/90">Run data</strong> — distance, duration, pace, heart rate, cadence, and any notes you log</li>
              <li><strong className="text-white/90">Usage data</strong> — anonymized request logs (route, status code, response time) for service reliability</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">2. How We Use It</h2>
            <p>Your data is used exclusively to:</p>
            <ul className="mt-3 space-y-1.5 list-disc list-inside">
              <li>Generate and adapt your personalized training plans</li>
              <li>Compute race predictions and training zones</li>
              <li>Maintain your account and training history</li>
              <li>Diagnose and improve service reliability</li>
            </ul>
            <p className="mt-3">We do not sell your data, use it for advertising, or share it with third parties beyond the infrastructure providers listed below.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">3. Third-Party Services</h2>
            <p>We use the following infrastructure providers, each with their own privacy commitments:</p>
            <ul className="mt-3 space-y-1.5 list-disc list-inside">
              <li><strong className="text-white/90">Supabase</strong> — authentication and database hosting (EU/US data centers)</li>
              <li><strong className="text-white/90">Vercel</strong> — web application hosting and edge delivery</li>
              <li><strong className="text-white/90">Anthropic</strong> — AI inference for training plan generation; your run data and profile are sent to their API to generate plans</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">4. Data Retention</h2>
            <p>Your data is retained for as long as your account is active. You may request deletion of your account and all associated data at any time by contacting us. We will action deletion requests within 30 days.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">5. Cookies</h2>
            <p>We use a single session cookie set by Supabase Auth to keep you signed in. No tracking, advertising, or analytics cookies are used.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">6. Your Rights</h2>
            <p>Depending on your jurisdiction, you may have the right to access, correct, export, or delete your personal data. To exercise any of these rights, contact us at the address below.</p>
          </section>

          <section>
            <h2 className="text-white font-semibold text-base uppercase tracking-widest mb-3">7. Contact</h2>
            <p>Questions about this policy? Reach us through the <Link href="/#contact" className="text-[#2200CC] hover:text-blue-400 transition-colors">contact form</Link> on our website.</p>
          </section>

        </div>
      </div>

      <footer className="border-t border-white/10 py-8 px-8">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <img src="/logo.png" alt="Tvara" className="h-6 w-auto invert mix-blend-screen opacity-60" />
          <div className="flex items-center gap-6">
            <Link href="/terms" className="text-white/30 hover:text-white/60 text-xs transition-colors">Terms</Link>
            <span className="text-white/20 text-xs">© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
