import Link from 'next/link';
import LandingNav from '@/components/LandingNav';
import Reveal from '@/components/Reveal';
import DashboardMockup from '@/components/DashboardMockup';

const TICKER_ITEMS = [
  'Adaptive weekly plans',
  'VDOT-based predictions',
  'Strava sync',
  'Training zones',
  'Built for every runner',
  'Adjusts after every run',
  'Heart rate tracking',
  'Race time estimates',
];

const FEATURES = [
  {
    n: '01',
    title: 'Log your run',
    body: 'Enter distance, time, heart rate, and how you felt on a 1–5 scale. Takes under a minute.',
  },
  {
    n: '02',
    title: 'Your plan rebuilds itself',
    body: 'Tvara processes your full training history — pace trends, effort levels, recovery — and rebuilds your week around where you actually are.',
  },
  {
    n: '03',
    title: 'Get race predictions',
    body: 'Your VDOT score, training zones, and 5K / 10K / half marathon times update automatically as your fitness improves.',
  },
  {
    n: '04',
    title: 'Adapts to real life',
    body: "Missed a week? Had a hard race? Tvara notices and adjusts. No more grinding through a plan that stopped fitting.",
  },
];

const PROOF_STATS = [
  { val: 'Daily',  label: 'Plan updates'      },
  { val: 'VDOT',  label: 'Race predictions'   },
  { val: '100%',  label: 'Adaptive training'  },
  { val: 'Invite',label: 'Only access'        },
];

export default function LandingPage() {
  return (
    <div className="bg-white overflow-x-hidden">

      <LandingNav />

      {/* ── Hero ──────────────────────────────────────────────────────────────── */}
      <section className="relative h-screen min-h-[640px] bg-[#e7e3dd] overflow-hidden flex flex-col">
        <div className="flex-1 flex flex-col justify-center px-10 md:px-20">
          <p className="animate-fade-in text-[#8d0b0b] text-xs font-bold tracking-[0.4em] uppercase mb-8">
            Adaptive running coach
          </p>
          <div className="flex w-full justify-between items-end">
            <div className="animate-slide-in-left">
              <h1 className="font-display text-[#8d0b0b] text-[clamp(72px,12vw,180px)] leading-none tracking-tight">TRAIN</h1>
              <p className="text-[#1a0a0a]/40 text-xs font-bold tracking-[0.35em] uppercase mt-2">Smarter</p>
            </div>
            <div className="animate-slide-in-right text-right">
              <h1 className="font-display text-[#8d0b0b] text-[clamp(72px,12vw,180px)] leading-none tracking-tight">RUN</h1>
              <p className="text-[#1a0a0a]/40 text-xs font-bold tracking-[0.35em] uppercase mt-2">Faster</p>
            </div>
          </div>
          <div className="animate-fade-up flex justify-center mt-12 gap-4">
            <Link
              href="/login?mode=signup"
              className="bg-[#8d0b0b] text-white text-xs font-bold tracking-widest uppercase px-12 py-4 hover:bg-[#6b0808] transition-colors"
            >
              Request Access
            </Link>
            <Link
              href="/login"
              className="border border-[#1a0a0a]/20 text-[#1a0a0a]/60 text-xs font-bold tracking-widest uppercase px-10 py-4 hover:border-[#1a0a0a]/40 hover:text-[#1a0a0a] transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
        <p className="animate-fade-in absolute bottom-8 left-10 text-[#1a0a0a]/30 text-[11px] font-semibold tracking-[0.2em] uppercase">
          Built around your body, not a generic plan.
        </p>
      </section>

      {/* ── Scrolling ticker ────────────────────────────────────────────────── */}
      <div className="ticker-container bg-[#8d0b0b] py-3.5 overflow-hidden cursor-default">
        <div className="flex animate-ticker whitespace-nowrap">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
            <span key={i} className="inline-flex items-center gap-6 px-8 text-white/90 text-[11px] font-bold tracking-[0.25em] uppercase">
              {item}
              <span className="text-white/30">·</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── Social proof strip ──────────────────────────────────────────────── */}
      <div className="border-b border-black/[0.06] py-6 px-10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center gap-8 md:gap-14">
          {PROOF_STATS.map(({ val, label }) => (
            <div key={label} className="flex items-baseline gap-2.5">
              <span className="font-display text-[#8d0b0b] text-2xl leading-none">{val}</span>
              <span className="text-black/35 text-[10px] uppercase tracking-[0.2em]">{label}</span>
            </div>
          ))}
          <div className="ml-auto hidden md:block">
            <Link
              href="/login?mode=signup"
              className="text-[11px] font-bold text-[#8d0b0b] uppercase tracking-widest hover:opacity-60 transition-opacity"
            >
              Request access →
            </Link>
          </div>
        </div>
      </div>

      {/* ── What it is ──────────────────────────────────────────────────────── */}
      <section className="px-10 md:px-20 py-28 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row gap-20 items-start">
          <Reveal direction="left" className="md:w-5/12 flex-shrink-0">
            <p className="text-[#8d0b0b] text-[11px] font-bold tracking-[0.3em] uppercase mb-5">What it is</p>
            <h2 className="font-display text-black text-[clamp(40px,5vw,72px)] leading-none uppercase tracking-tight">
              YOUR PLAN.<br />YOUR PACE.<br />YOUR DATA.
            </h2>
          </Reveal>
          <Reveal direction="right" delay={100} className="md:w-7/12 flex flex-col gap-6 pt-2 md:pt-14">
            <p className="text-black/60 text-xl leading-relaxed">
              Tvara is a running coach that adapts after every run. Unlike generic apps that put you on a fixed schedule, Tvara rebuilds your training plan from your actual data each time you log a workout.
            </p>
            <p className="text-black/45 text-base leading-relaxed">
              It tracks pace, heart rate, distance, and how you actually felt. Because how you felt is data too.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                'Personalized weekly plans',
                'VDOT-based race predictions',
                'Training zones from your runs',
                'Adapts when life gets in the way',
              ].map((item) => (
                <div key={item} className="flex items-start gap-3 p-4 border border-black/[0.07]">
                  <div className="w-1 h-1 rounded-full bg-[#8d0b0b] flex-shrink-0 mt-1.5" />
                  <span className="text-black/55 text-sm font-medium leading-snug">{item}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Product preview ─────────────────────────────────────────────────── */}
      <section className="px-10 md:px-20 pb-28 max-w-7xl mx-auto">
        <Reveal direction="none">
          <div className="flex items-center justify-between mb-8">
            <p className="text-[#8d0b0b] text-[11px] font-bold tracking-[0.3em] uppercase">The dashboard</p>
            <Link href="/login" className="text-[11px] font-bold text-black/30 uppercase tracking-widest hover:text-black/60 transition-colors">
              Sign in to access →
            </Link>
          </div>
          <DashboardMockup />
        </Reveal>
      </section>

      {/* ── How it works ────────────────────────────────────────────────────── */}
      <section className="bg-[#e7e3dd] px-10 md:px-20 py-28">
        <div className="max-w-7xl mx-auto">
          <Reveal>
            <p className="text-[#8d0b0b] text-[11px] font-bold tracking-[0.3em] uppercase mb-5">How it works</p>
            <h2 className="font-display text-[#1a0a0a] text-[clamp(40px,5vw,72px)] leading-none uppercase tracking-tight mb-16">
              ZERO<br />GUESSWORK.
            </h2>
          </Reveal>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-px bg-[#1a0a0a]/10">
            {FEATURES.map(({ n, title, body }, i) => (
              <Reveal key={n} delay={i * 80} direction="up" className="bg-[#e7e3dd] p-8 flex flex-col gap-6">
                <span className="font-display text-[#8d0b0b] text-5xl leading-none">{n}</span>
                <div>
                  <h3 className="text-[#1a0a0a] font-bold text-sm uppercase tracking-[0.15em] mb-3">{title}</h3>
                  <p className="text-[#1a0a0a]/50 text-sm leading-relaxed">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Built for ───────────────────────────────────────────────────────── */}
      <section className="px-10 md:px-20 py-28 max-w-7xl mx-auto">
        <Reveal>
          <p className="text-[#8d0b0b] text-[11px] font-bold tracking-[0.3em] uppercase mb-5">Who it&apos;s for</p>
          <h2 className="font-display text-black text-[clamp(40px,5vw,72px)] leading-none uppercase tracking-tight mb-16">
            BUILT FOR<br />EVERY RUNNER.
          </h2>
        </Reveal>
        <div className="grid md:grid-cols-2 gap-4">
          {[
            {
              label: 'Beginners',
              desc: "Never ran before? Tvara meets you at mile one. No arbitrary starting points, just a plan that fits where you are right now.",
              img: '/pic1.jpeg',
              delay: 0,
            },
            {
              label: 'Serious runners',
              desc: "Already training consistently? Get race predictions, training zones, and a coach that notices when you're overreaching before your body does.",
              img: '/pic3.jpeg',
              delay: 100,
            },
          ].map(({ label, desc, img, delay }) => (
            <Reveal key={label} delay={delay} direction="up">
              <div className="group relative overflow-hidden bg-black aspect-[4/3]">
                <img
                  src={img}
                  alt={label}
                  className="absolute inset-0 w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 scale-105 group-hover:scale-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute bottom-0 left-0 p-8">
                  <h3 className="font-display text-white text-4xl uppercase leading-none mb-3">{label}</h3>
                  <p className="text-white/60 text-sm leading-relaxed max-w-xs">{desc}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Story ───────────────────────────────────────────────────────────── */}
      <section id="about" className="bg-[#e7e3dd] px-10 md:px-20 py-28">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-20 items-start">
          <Reveal direction="left" className="md:w-5/12 flex-shrink-0">
            <p className="text-[#8d0b0b] text-[11px] font-bold tracking-[0.3em] uppercase mb-5">Our story</p>
            <h2 className="font-display text-black text-[clamp(40px,5vw,72px)] leading-none uppercase tracking-tight">
              WHY<br />TVARA<br />EXISTS
            </h2>
          </Reveal>
          <Reveal direction="right" delay={100} className="md:w-7/12 flex flex-col gap-6 pt-2 md:pt-14">
            <p className="text-black/60 text-lg leading-relaxed">
              Tvara started with a 10K. No training, no base fitness. Just a race entry and the assumption that any app would figure out the rest.
            </p>
            <p className="text-black/40 text-lg leading-relaxed">
              They didn&apos;t. Every app assumed a starting point that wasn&apos;t there. None of them asked how the run actually felt. They had a plan, and you were expected to fit it.
            </p>
            <p className="text-black/40 text-lg leading-relaxed">
              Tvara was built to work the other way around. It adapts to where you are, not where a generic plan assumes you should be.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────────────── */}
      <section className="bg-[#8d0b0b] px-10 md:px-20 py-32">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-end justify-between gap-12">
          <Reveal direction="left">
            <p className="text-white/40 text-[11px] font-bold tracking-[0.3em] uppercase mb-5">Invite only</p>
            <h2 className="font-display text-white text-[clamp(56px,8vw,110px)] leading-none uppercase tracking-tight">
              READY TO<br />START?
            </h2>
          </Reveal>
          <Reveal direction="right" delay={100} className="flex flex-col items-start gap-5">
            <Link
              href="/login?mode=signup"
              className="bg-white text-[#8d0b0b] text-xs font-bold tracking-widest uppercase px-14 py-5 hover:bg-white/90 transition-colors"
            >
              Request Access
            </Link>
            <a
              href="mailto:tvara.app@gmail.com"
              className="text-white/35 hover:text-white/60 text-xs tracking-wide transition-colors"
            >
              tvara.app@gmail.com
            </a>
          </Reveal>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="bg-black border-t border-white/[0.06] py-8 px-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <img src="/logo.png" alt="Tvara" className="h-5 w-auto opacity-40" />
          <div className="flex items-center gap-6">
            <a href="mailto:tvara.app@gmail.com" className="text-white/25 hover:text-white/50 text-xs transition-colors">tvara.app@gmail.com</a>
            <Link href="/privacy" className="text-white/25 hover:text-white/50 text-xs transition-colors">Privacy</Link>
            <Link href="/terms" className="text-white/25 hover:text-white/50 text-xs transition-colors">Terms</Link>
            <span className="text-white/15 text-xs">© {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
