import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About — Tvara',
  description: 'Why Tvara exists — the story behind the app.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#F5F0E4]">

      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-6">
        <Link href="/">
          <img src="/logo.png" alt="Tvara" className="h-10 w-auto" />
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-[#1a0a0a]/50 hover:text-[#1a0a0a] text-sm font-medium tracking-wide transition-colors">
            Sign in
          </Link>
          <Link
            href="/login?mode=signup"
            className="bg-[#2200CC] text-white text-sm font-semibold tracking-wider px-5 py-2 hover:bg-[#1a00aa] transition-colors"
          >
            Request Access
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-8 md:px-16 pt-16 pb-24 max-w-7xl mx-auto">
        <h1 className="font-display text-[#1a0a0a] text-[clamp(64px,10vw,140px)] leading-none tracking-tight uppercase mb-16">
          WHY<br />TVARA<br />EXISTS
        </h1>

        <div className="grid md:grid-cols-2 gap-12 md:gap-24 max-w-5xl">
          <div className="space-y-6 text-[#1a0a0a]/70 text-lg leading-relaxed">
            <p>
              Tvara started with a 10K. No training, no base fitness — just a race entry and the assumption that any app would figure out the rest.
            </p>
            <p>
              They didn&apos;t. Every app started at 2 miles when I couldn&apos;t run one. None of them asked how the run actually felt. They had a plan, and I was expected to fit it — regardless of how my body was responding, what week I was having, or whether I was building up or breaking down.
            </p>
          </div>
          <div className="space-y-6 text-[#1a0a0a]/70 text-lg leading-relaxed">
            <p>
              So I built something that works the other way around. Tvara adapts to where you are — not where a generic plan assumes you should be. It asks how you feel after every run. It adjusts. It meets you at mile one and stays with you through the finish line.
            </p>
            <p className="text-[#1a0a0a] font-semibold">
              For beginners finding their first mile. For serious runners who want real insight into their training. One place that actually grows with you.
            </p>
          </div>
        </div>
      </section>

      {/* Principles */}
      <section className="bg-[#2200CC] px-8 md:px-16 py-24">
        <div className="max-w-7xl mx-auto">
          <h2 className="font-display text-white text-[clamp(40px,6vw,80px)] leading-none uppercase mb-16">
            WHAT WE BELIEVE
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                number: '01',
                title: 'Plans should fit people',
                body: 'Not the other way around. Generic plans are built for an average runner who doesn\'t exist. Your plan should be built for you.',
              },
              {
                number: '02',
                title: 'Feeling is data',
                body: 'Heart rate and pace tell part of the story. How you actually felt on that run tells the rest. Tvara captures both.',
              },
              {
                number: '03',
                title: 'Consistency beats intensity',
                body: 'The best training plan is one you can stick to. Tvara keeps you in the sustainable zone — building fitness without breaking you down.',
              },
            ].map(({ number, title, body }) => (
              <div key={number} className="border-t border-white/20 pt-6">
                <span className="text-white/30 text-xs font-bold tracking-[0.3em] uppercase">{number}</span>
                <h3 className="font-display text-white text-2xl uppercase mt-3 mb-3">{title}</h3>
                <p className="text-white/60 text-sm leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-8 md:px-16 py-24 max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-end justify-between gap-8">
        <h2 className="font-display text-[#1a0a0a] text-[clamp(40px,6vw,80px)] leading-none uppercase">
          READY TO<br />START?
        </h2>
        <div className="flex flex-col items-start gap-4">
          <Link
            href="/login?mode=signup"
            className="bg-[#2200CC] text-white text-sm font-semibold tracking-widest uppercase px-10 py-4 hover:bg-[#1a00aa] transition-colors"
          >
            Request Access
          </Link>
          <p className="text-[#1a0a0a]/40 text-xs tracking-wide">Invite-only. Every application is reviewed personally.</p>
          <a href="mailto:tvara.app@gmail.com" className="text-[#1a0a0a]/40 hover:text-[#1a0a0a]/70 text-xs tracking-wide transition-colors">
            tvara.app@gmail.com
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1a0a0a]/10 py-8 px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <img src="/logo.png" alt="Tvara" className="h-6 w-auto opacity-30" />
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="text-[#1a0a0a]/30 hover:text-[#1a0a0a]/60 text-xs transition-colors">Privacy</Link>
            <Link href="/terms" className="text-[#1a0a0a]/30 hover:text-[#1a0a0a]/60 text-xs transition-colors">Terms</Link>
            <span className="text-[#1a0a0a]/20 text-xs">© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
