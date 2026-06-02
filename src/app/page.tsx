import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="bg-black">

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative h-screen min-h-[600px] overflow-hidden">
        <img
          src="/pic3.jpeg"
          alt="Runner crossing the finish line"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/50" />

        {/* Nav */}
        <nav className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-8 py-6">
          <span className="text-white text-xl font-bold tracking-widest uppercase">PaceWise</span>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-white text-sm font-medium tracking-wider border border-white/40 px-4 md:px-5 py-2 hover:bg-white/10 transition-colors"
            >
              LOGIN
            </Link>
            <Link
              href="/login?mode=signup"
              className="bg-white text-black text-sm font-semibold tracking-wider px-4 md:px-5 py-2 hover:bg-white/90 transition-colors"
            >
              SIGN UP
            </Link>
            {/* Hidden on mobile — users can scroll to the contact section */}
            <a
              href="#contact"
              className="hidden md:inline-block text-white text-sm font-medium tracking-wider border border-white/40 px-5 py-2 hover:bg-white/10 transition-colors"
            >
              CONTACT
            </a>
          </div>
        </nav>

        {/* Hero text + CTA grouped and vertically centered */}
        <div className="relative z-10 h-full flex flex-col justify-center px-12 md:px-20">
          <div className="flex w-full justify-between items-end">
            <div>
              <h1 className="font-display text-white text-[clamp(80px,14vw,200px)] leading-none tracking-tight">
                TRAIN
              </h1>
              <p className="text-white/80 text-sm font-bold tracking-[0.4em] uppercase mt-1">Smart</p>
            </div>
            <div className="text-right">
              <h1 className="font-display text-white text-[clamp(80px,14vw,200px)] leading-none tracking-tight">
                RUN
              </h1>
              <p className="text-white/80 text-sm font-bold tracking-[0.4em] uppercase mt-1">Better</p>
            </div>
          </div>

          {/* Primary CTA */}
          <div className="flex justify-center mt-10">
            <Link
              href="/login?mode=signup"
              className="bg-white text-black text-sm font-semibold tracking-widest uppercase px-12 py-3 hover:bg-white/90 transition-colors"
            >
              GET STARTED
            </Link>
          </div>
        </div>

        {/* Tagline */}
        <p className="absolute bottom-8 right-10 z-10 text-white/75 text-xs font-semibold tracking-[0.2em] uppercase text-right">
          Data-driven training that adapts<br />to your body — not a generic plan.
        </p>
      </section>

      {/* ── What can PaceWise do for you ─────────────────────────────────────── */}
      <section className="bg-[#2200CC] py-24 px-8 md:px-16">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-16">
          <div className="flex-1">
            <h2 className="font-display text-white text-[clamp(48px,7vw,96px)] leading-[0.95] tracking-tight uppercase text-balance">
              WHAT CAN<br />PACEWISE<br />DO FOR YOU
            </h2>
          </div>

          <div className="flex-1 space-y-4 w-full">
            <div className="group bg-[#F5F0E4] hover:bg-[#1a00aa] flex gap-4 p-4 transition-all duration-300 cursor-pointer hover:scale-[1.02] hover:shadow-xl">
              <div className="w-20 h-20 flex-shrink-0 overflow-hidden">
                <img
                  src="/pic1.jpeg"
                  alt="Runners in motion"
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-300"
                />
              </div>
              <div>
                <h3 className="font-bold text-[#1a0a0a] group-hover:text-white text-base mb-1 uppercase tracking-wide transition-colors duration-300">Adaptive</h3>
                <p className="text-sm text-gray-700 group-hover:text-white/80 leading-snug text-pretty transition-colors duration-300">
                  Personalized weekly guidance that evolves as your fitness&nbsp;changes.
                </p>
              </div>
            </div>

            <div className="group bg-[#F5F0E4] hover:bg-[#1a00aa] flex gap-4 p-4 transition-all duration-300 cursor-pointer hover:scale-[1.02] hover:shadow-xl">
              <div className="w-20 h-20 flex-shrink-0 overflow-hidden">
                <img
                  src="/pic3.jpeg"
                  alt="Race finish line"
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-300"
                />
              </div>
              <div>
                <h3 className="font-bold text-[#1a0a0a] group-hover:text-white text-base mb-1 uppercase tracking-wide transition-colors duration-300">Sustainable</h3>
                <p className="text-sm text-gray-700 group-hover:text-white/80 leading-snug text-pretty transition-colors duration-300">
                  Build endurance safely, reduce injury risk, and train smarter over&nbsp;time.
                </p>
              </div>
            </div>

            {/* Predictive uses pic1 (grayscale) until a clean replacement for pic2 is available */}
            <div className="group bg-[#F5F0E4] hover:bg-[#1a00aa] flex gap-4 p-4 transition-all duration-300 cursor-pointer hover:scale-[1.02] hover:shadow-xl">
              <div className="w-20 h-20 flex-shrink-0 overflow-hidden">
                <img
                  src="/pic1.jpeg"
                  alt="Training data"
                  className="w-full h-full object-cover object-bottom grayscale group-hover:grayscale-0 transition-all duration-300"
                />
              </div>
              <div>
                <h3 className="font-bold text-[#1a0a0a] group-hover:text-white text-base mb-1 uppercase tracking-wide transition-colors duration-300">Predictive</h3>
                <p className="text-sm text-gray-700 group-hover:text-white/80 leading-snug text-pretty transition-colors duration-300">
                  VDOT race predictions and training zones built from your actual&nbsp;runs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Community ────────────────────────────────────────────────────────── */}
      <section className="bg-black py-20 px-8 md:px-16">
        <div className="max-w-4xl mx-auto">
          <div className="aspect-square rounded-full overflow-hidden">
            <img
              src="/pic1.jpeg"
              alt="Runners in the community"
              className="w-full h-full object-cover grayscale"
            />
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-12 flex flex-col md:flex-row items-start md:items-end justify-between gap-8">
          <div>
            <h2 className="font-display text-white text-[clamp(36px,6vw,80px)] leading-none uppercase whitespace-nowrap mb-6">
              JOIN THE COMMUNITY
            </h2>
            <Link
              href="/login"
              className="inline-block bg-[#2200CC] text-white text-sm font-semibold tracking-widest uppercase px-10 py-3 hover:bg-[#1a00aa] transition-colors"
            >
              GET STARTED
            </Link>
          </div>
          <p className="text-white/50 text-xs font-semibold tracking-[0.2em] uppercase text-left md:text-right">
            Discover your potential&nbsp;/ Meet your starting&nbsp;point<br />
            Progression without&nbsp;guesswork
          </p>
        </div>
      </section>

      {/* ── Contact ──────────────────────────────────────────────────────────── */}
      <section id="contact" className="flex flex-col md:flex-row min-h-[560px]">
        <div className="flex-1 bg-[#2200CC] flex items-center justify-center p-16">
          <h2 className="font-display text-white text-[clamp(56px,8vw,112px)] leading-none uppercase">
            LET'S<br />CONNECT
          </h2>
        </div>

        <div className="flex-1 bg-[#F5F0E4] flex items-center justify-center p-12 md:p-16">
          <form className="w-full max-w-md space-y-5">
            <div>
              <label className="block text-[#1a0a0a] text-sm font-semibold mb-2">Name</label>
              <input
                type="text"
                className="w-full bg-white border border-[#d4cfc6] px-4 py-3 text-[#1a0a0a] text-sm focus:outline-none focus:border-[#2200CC] transition-colors"
              />
            </div>
            <div>
              <label className="block text-[#1a0a0a] text-sm font-semibold mb-2">Email</label>
              <input
                type="email"
                className="w-full bg-white border border-[#d4cfc6] px-4 py-3 text-[#1a0a0a] text-sm focus:outline-none focus:border-[#2200CC] transition-colors"
              />
            </div>
            <div>
              <label className="block text-[#1a0a0a] text-sm font-semibold mb-2">Message</label>
              <textarea
                rows={4}
                className="w-full bg-white border border-[#d4cfc6] px-4 py-3 text-[#1a0a0a] text-sm focus:outline-none focus:border-[#2200CC] transition-colors resize-none"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-[#2D0A0A] text-white py-4 text-sm font-semibold tracking-widest uppercase hover:bg-[#3d1010] transition-colors"
            >
              Send
            </button>
          </form>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer className="bg-black border-t border-white/10 py-8 px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span className="text-white/30 text-xs tracking-widest uppercase">PaceWise</span>
          <span className="text-white/20 text-xs">© 2026</span>
        </div>
      </footer>

    </div>
  );
}
