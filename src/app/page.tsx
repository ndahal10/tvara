import Link from 'next/link';
import LandingNav from '@/components/LandingNav';

export default function LandingPage() {
  return (
    <div className="bg-white">

      <LandingNav />

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative h-screen min-h-[600px] bg-[#e7e3dd] overflow-hidden">

        {/* Hero text */}
        <div className="relative z-10 h-full flex flex-col justify-center px-12 md:px-20">
          <div className="flex w-full justify-between items-end">
            <div className="animate-slide-in-left delay-200">
              <h1 className="font-display text-[#8d0b0b] text-[clamp(80px,14vw,200px)] leading-none tracking-tight">TRAIN</h1>
              <p className="text-[#1a0a0a]/50 text-sm font-bold tracking-[0.4em] uppercase mt-1">Smart</p>
            </div>
            <div className="animate-slide-in-right delay-200 text-right">
              <h1 className="font-display text-[#8d0b0b] text-[clamp(80px,14vw,200px)] leading-none tracking-tight">RUN</h1>
              <p className="text-[#1a0a0a]/50 text-sm font-bold tracking-[0.4em] uppercase mt-1">Better</p>
            </div>
          </div>
          <div className="animate-fade-up delay-500 flex justify-center mt-10">
            <Link href="/login?mode=signup" className="bg-[#8d0b0b] text-white text-sm font-semibold tracking-widest uppercase px-12 py-3 hover:bg-[#6b0808] transition-colors">
              REQUEST ACCESS
            </Link>
          </div>
        </div>

        <p className="animate-fade-in delay-700 absolute bottom-8 right-10 z-10 text-[#1a0a0a]/40 text-xs font-semibold tracking-[0.2em] uppercase text-right">
          Train Smarter. Race Faster.<br />Built around your body, not a generic plan.
        </p>
      </section>

      {/* ── What is Tvara ────────────────────────────────────────────────────── */}
      <section className="px-8 md:px-16 py-28 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row gap-16 md:gap-24 items-start">
          <div className="md:w-1/2">
            <p className="text-[#8d0b0b] text-xs font-bold tracking-[0.3em] uppercase mb-4">What it is</p>
            <h2 className="font-display text-black text-[clamp(36px,5vw,64px)] leading-none uppercase tracking-tight">
              YOUR PLAN.<br />YOUR PACE.<br />YOUR DATA.
            </h2>
          </div>
          <div className="md:w-1/2 flex flex-col gap-6 pt-2">
            <p className="text-black/60 text-lg leading-relaxed">
              Tvara is an AI running coach that adapts after every run. Unlike generic apps that put you on a fixed schedule, Tvara rebuilds your training plan from your actual data each time you log a workout.
            </p>
            <p className="text-black/60 text-lg leading-relaxed">
              It tracks pace, heart rate, distance — and how you actually felt. Because how you felt is data too.
            </p>
            <div className="flex flex-col gap-3 pt-2">
              {[
                'Personalized weekly training plans',
                'VDOT-based race time predictions',
                'Training zones built from your runs',
                'Adapts when life gets in the way',
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#8d0b0b] flex-shrink-0" />
                  <span className="text-black/70 text-sm font-medium">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────────── */}
      <section className="bg-[#e7e3dd] px-8 md:px-16 py-28">
        <div className="max-w-7xl mx-auto">
          <p className="text-[#8d0b0b] text-xs font-bold tracking-[0.3em] uppercase mb-4">How it works</p>
          <h2 className="font-display text-[#1a0a0a] text-[clamp(36px,5vw,64px)] leading-none uppercase tracking-tight mb-16">
            THREE STEPS.<br />ZERO GUESSWORK.
          </h2>
          <div className="grid md:grid-cols-3 gap-8 md:gap-12">
            {[
              {
                step: '01',
                title: 'Log your run',
                body: 'After each workout, enter your distance, time, heart rate, and how you felt on a 1–5 scale. Takes under a minute.',
              },
              {
                step: '02',
                title: 'AI analyzes your history',
                body: 'Tvara processes your full training history — pace trends, effort levels, recovery patterns — and rebuilds your plan around where you actually are.',
              },
              {
                step: '03',
                title: 'Get your updated plan',
                body: 'A fresh weekly plan lands instantly: the right distances, the right intensities, the right rest days. Updated every time you log.',
              },
            ].map(({ step, title, body }) => (
              <div key={step} className="border-t-2 border-[#1a0a0a]/10 pt-8">
                <span className="font-display text-[#8d0b0b] text-4xl leading-none">{step}</span>
                <h3 className="text-[#1a0a0a] font-bold text-lg uppercase tracking-wide mt-4 mb-3">{title}</h3>
                <p className="text-[#1a0a0a]/60 text-sm leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Built for ────────────────────────────────────────────────────────── */}
      <section className="px-8 md:px-16 py-28 max-w-7xl mx-auto">
        <p className="text-[#8d0b0b] text-xs font-bold tracking-[0.3em] uppercase mb-4">Who it&apos;s for</p>
        <h2 className="font-display text-black text-[clamp(36px,5vw,64px)] leading-none uppercase tracking-tight mb-16">
          BUILT FOR<br />EVERY RUNNER.
        </h2>
        <div className="grid md:grid-cols-2 gap-6">
          {[
            {
              label: 'Beginners',
              desc: 'Never ran before? Tvara meets you at mile one. No arbitrary starting points — just a plan that fits where you are right now.',
              img: '/pic1.jpeg',
            },
            {
              label: 'Serious runners',
              desc: 'Already training consistently? Get race predictions, training zones, and a coach that notices when you\'re overreaching before your body does.',
              img: '/pic3.jpeg',
            },
          ].map(({ label, desc, img }) => (
            <div key={label} className="group relative overflow-hidden bg-black aspect-[4/3]">
              <img src={img} alt={label} className="absolute inset-0 w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 scale-105 group-hover:scale-100" />
              <div className="absolute inset-0 bg-black/50 group-hover:bg-black/40 transition-colors duration-500" />
              <div className="absolute bottom-0 left-0 p-8">
                <h3 className="font-display text-white text-3xl uppercase mb-2">{label}</h3>
                <p className="text-white/70 text-sm leading-relaxed max-w-xs">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── About / Story ────────────────────────────────────────────────────── */}
      <section id="about" className="bg-[#e7e3dd] px-8 md:px-16 py-28">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-16 md:gap-24 items-start">
          <div className="md:w-2/5 flex-shrink-0">
            <p className="text-[#8d0b0b] text-xs font-bold tracking-[0.3em] uppercase mb-4">Our story</p>
            <h2 className="font-display text-[#1a0a0a] text-[clamp(36px,5vw,64px)] leading-none uppercase tracking-tight">
              WHY<br />TVARA<br />EXISTS
            </h2>
          </div>
          <div className="md:w-3/5 flex flex-col gap-6 text-[#1a0a0a]/70 text-lg leading-relaxed pt-2">
            <p>
              Tvara started with a 10K. No training, no base fitness — just a race entry and the assumption that any app would figure out the rest.
            </p>
            <p>
              They didn&apos;t. Every app started at 2 miles when I couldn&apos;t run one. None of them asked how the run actually felt. They had a plan, and I was expected to fit it.
            </p>
            <p>
              So I built something that works the other way around. Tvara adapts to where you are — not where a generic plan assumes you should be. For beginners finding their first mile. For serious runners who want real insight. One place that grows with you.
            </p>
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────────── */}
      <section className="bg-[#8d0b0b] px-8 md:px-16 py-28">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-end justify-between gap-12">
          <div>
            <p className="text-white/50 text-xs font-bold tracking-[0.3em] uppercase mb-4">Invite only</p>
            <h2 className="font-display text-white text-[clamp(48px,7vw,96px)] leading-none uppercase tracking-tight">
              READY TO<br />START?
            </h2>
          </div>
          <div className="flex flex-col items-start gap-4">
            <Link
              href="/login?mode=signup"
              className="bg-white text-[#8d0b0b] text-sm font-semibold tracking-widest uppercase px-12 py-4 hover:bg-white/90 transition-colors"
            >
              REQUEST ACCESS
            </Link>
            <p className="text-white/40 text-xs tracking-wide">Every application reviewed personally.</p>
            <a href="mailto:tvara.app@gmail.com" className="text-white/40 hover:text-white/70 text-xs tracking-wide transition-colors">
              tvara.app@gmail.com
            </a>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer className="bg-black border-t border-white/10 py-8 px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <img src="/logo.png" alt="Tvara" className="h-5 w-auto opacity-50" />
          <div className="flex items-center gap-6">
            <a href="mailto:tvara.app@gmail.com" className="text-white/30 hover:text-white/60 text-xs transition-colors">tvara.app@gmail.com</a>
            <Link href="/privacy" className="text-white/30 hover:text-white/60 text-xs transition-colors">Privacy</Link>
            <Link href="/terms" className="text-white/30 hover:text-white/60 text-xs transition-colors">Terms</Link>
            <span className="text-white/20 text-xs">© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
