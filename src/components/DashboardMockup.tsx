const STAT_CARDS = [
  { color: '#8d0b0b',          label: 'Miles this week', val: '18.4', unit: 'mi', progress: 0.74 },
  { color: 'rgb(139,92,246)',  label: 'Runs logged',     val: '47',   unit: ''   },
  { color: 'rgb(249,115,22)', label: 'Best pace',        val: '7:42', unit: '/mi' },
  { color: 'rgb(16,185,129)', label: 'Longest run',      val: '12.1', unit: 'mi' },
  { color: 'rgb(20,184,166)', label: 'Total time',       val: '28.3', unit: 'hr' },
];

const PLAN_ROWS = [
  { dot: 'bg-emerald-500', day: 'MON', text: 'Easy 4 mi — recovery pace, keep HR low' },
  { dot: 'bg-orange-500',  day: 'WED', text: 'Tempo 3 mi — threshold effort, comfortably hard' },
  { dot: 'bg-[#8d0b0b]',  day: 'SAT', text: 'Long 8 mi — aerobic base, conversational pace' },
];

// Simplified calendar for June 2026 (starts Monday)
const CAL_DAYS = ['S','M','T','W','T','F','S'];
const CAL_CELLS = [
  null, 1, 2, 3, 4, 5, 6,
  7, 8, 9, 10, 11, 12, 13,
  14, 15, 16, 17, 18, 19, 20,
  21, 22, 23, 24, 25, 26, 27,
  28, 29, 30, null, null, null, null,
];
// Plan dots: Mon=1, Wed=3, Sat=6 → dates in week of June 22
const PLAN_DATES = new Set([23, 25, 28]); // Mon/Wed/Sat of that week

export default function DashboardMockup() {
  return (
    <div className="w-full shadow-2xl overflow-hidden border border-black/10 bg-white select-none">
      {/* Browser chrome */}
      <div className="bg-[#efefef] px-4 py-3 flex items-center gap-3 border-b border-black/[0.07]">
        <div className="flex gap-1.5 flex-shrink-0">
          <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
          <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
          <div className="w-3 h-3 rounded-full bg-[#28c840]" />
        </div>
        <div className="flex-1 mx-2">
          <div className="bg-white/80 rounded-sm px-3 py-1 text-[10px] text-black/35 font-mono max-w-xs">
            tvara.app/dashboard
          </div>
        </div>
      </div>

      {/* 3-panel layout */}
      <div className="flex h-[420px] bg-gray-50">

        {/* Left sidebar */}
        <div className="w-[130px] flex-shrink-0 flex flex-col bg-white border-r border-black/[0.07]">
          {/* Logo */}
          <div className="px-4 py-3 border-b border-black/[0.06]">
            <span className="text-[10px] font-bold tracking-[0.2em] text-black uppercase">Tvara</span>
          </div>
          {/* Greeting */}
          <div className="px-4 py-3 border-b border-black/[0.06]">
            <div className="text-[7px] text-black/30 uppercase tracking-wider mb-0.5">Good morning</div>
            <div className="text-[9px] font-semibold text-black">Alex Carter</div>
            <div className="mt-1.5 text-[6px] font-bold px-1.5 py-0.5 border border-[#8d0b0b]/30 text-[#8d0b0b] uppercase tracking-widest inline-block">Intermediate</div>
          </div>
          {/* Nav */}
          <nav className="flex-1 px-2 py-2 space-y-0.5">
            <div className="flex items-center gap-2 px-2 py-2 text-[8px] font-bold tracking-wider uppercase text-[#8d0b0b] bg-[#8d0b0b]/[0.06] border-l-2 border-[#8d0b0b]">
              <svg width="8" height="8" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="1" width="6" height="6" rx="0.5" /><rect x="9" y="1" width="6" height="6" rx="0.5" />
                <rect x="1" y="9" width="6" height="6" rx="0.5" /><rect x="9" y="9" width="6" height="6" rx="0.5" />
              </svg>
              Dashboard
            </div>
            <div className="flex items-center gap-2 px-2 py-2 text-[8px] font-bold tracking-wider uppercase text-black/35">
              <svg width="8" height="8" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="8" cy="8" r="6.5" /><path d="M8 5v3l2 2" />
              </svg>
              Log Run
            </div>
            <div className="flex items-center gap-2 px-2 py-2 text-[8px] font-bold tracking-wider uppercase text-black/35">
              <svg width="8" height="8" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="8" cy="5.5" r="2.5" /><path d="M2.5 13.5c0-2.485 2.462-4.5 5.5-4.5s5.5 2.015 5.5 4.5" />
              </svg>
              Profile
            </div>
          </nav>
          {/* Sign out */}
          <div className="px-4 py-3 border-t border-black/[0.06]">
            <div className="text-[7px] font-bold text-black/25 uppercase tracking-wider">Sign out</div>
          </div>
        </div>

        {/* Main scrollable area */}
        <div className="flex-1 overflow-hidden px-5 py-4 space-y-3 min-w-0">

          {/* Page header */}
          <div>
            <div className="text-[7px] font-bold text-black/30 uppercase tracking-[0.2em] mb-0.5">Sunday, June 22, 2026</div>
            <div className="text-sm font-bold text-black uppercase tracking-tight">Good morning, Alex</div>
          </div>

          {/* Stat cards */}
          <div className="grid grid-cols-5 gap-1.5">
            {STAT_CARDS.map((s) => (
              <div key={s.label} className="bg-white border border-black/[0.07] overflow-hidden">
                <div className="h-[3px]" style={{ backgroundColor: s.color }} />
                <div className="p-2">
                  <div className="text-[6px] text-black/40 uppercase tracking-wide mb-1">{s.label}</div>
                  <div className="text-xs font-bold text-black leading-none">
                    {s.val}
                    {s.unit && <span className="text-[7px] text-black/30 ml-0.5">{s.unit}</span>}
                  </div>
                  {s.progress != null && (
                    <div className="mt-1.5 h-0.5 bg-black/[0.06] rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${s.progress * 100}%`, backgroundColor: s.color }} />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Training plan */}
          <div className="bg-white border border-black/[0.07] p-3">
            <div className="text-[7px] font-bold text-black/40 uppercase tracking-[0.2em] mb-2">This week&apos;s plan</div>
            <div className="grid grid-cols-7 gap-1 mb-2.5">
              {['M','T','W','T','F','S','S'].map((d, i) => (
                <div key={i} className={`flex flex-col items-center py-1.5 border text-[6px] font-bold gap-0.5 ${i === 6 ? 'border-[#8d0b0b] bg-[#8d0b0b]/5 text-[#8d0b0b]' : 'border-black/[0.07] text-black/35'}`}>
                  {d}
                  <div className={`w-1 h-1 rounded-full ${i === 0 ? 'bg-emerald-500' : i === 2 ? 'bg-orange-500' : i === 5 ? 'bg-[#8d0b0b]' : i === 6 ? 'bg-black/10' : 'bg-transparent'}`} />
                </div>
              ))}
            </div>
            <div className="space-y-0">
              {PLAN_ROWS.map((r, i) => (
                <div key={i} className="flex items-start gap-2 py-1.5 border-b border-black/[0.05] last:border-0">
                  <span className="text-[6px] font-bold text-black/35 w-5 flex-shrink-0 mt-0.5 tracking-wider">{r.day}</span>
                  <div className={`mt-1 w-1 h-1 rounded-full flex-shrink-0 ${r.dot}`} />
                  <span className="text-[7px] text-black/55 leading-snug">{r.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-3 gap-1.5">
            {['Mileage', 'Avg Heart Rate', 'Avg Pace'].map((label, ci) => (
              <div key={label} className="bg-white border border-black/[0.07] p-2">
                <div className="text-[6px] font-bold text-black/40 uppercase tracking-wider mb-1.5">{label}</div>
                <div className="flex items-end gap-0.5 h-8">
                  {[40, 60, 45, 80, 55, 70, 50].map((h, i) => (
                    <div key={i} className="flex-1 rounded-sm"
                      style={{ height: `${h}%`, backgroundColor: ci === 1 ? '#ef4444' : '#8d0b0b', opacity: 0.7 + i * 0.04 }} />
                  ))}
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* Right panel */}
        <div className="w-[160px] flex-shrink-0 bg-white border-l border-black/[0.07] overflow-hidden">
          <div className="p-4 space-y-5">

            {/* Calendar */}
            <div>
              <div className="text-[7px] font-bold text-black/40 uppercase tracking-[0.2em] mb-2.5">Training Calendar</div>
              <div className="text-[8px] font-bold text-black mb-1.5">June 2026</div>
              <div className="grid grid-cols-7 mb-0.5">
                {CAL_DAYS.map((d, i) => (
                  <div key={i} className="text-center text-[6px] text-black/25 font-bold">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5">
                {CAL_CELLS.map((day, i) => {
                  if (!day) return <div key={i} className="h-5" />;
                  const isToday = day === 22;
                  const hasDot = PLAN_DATES.has(day);
                  return (
                    <div key={i} className="flex flex-col items-center h-5 justify-start">
                      <div className={`w-4 h-4 flex items-center justify-center text-[6px] rounded-full leading-none ${isToday ? 'bg-[#8d0b0b] text-white font-bold' : 'text-black/50 font-medium'}`}>
                        {day}
                      </div>
                      {hasDot && <div className="w-0.5 h-0.5 rounded-full bg-emerald-500 mt-px" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Race predictions */}
            <div>
              <div className="text-[7px] font-bold text-black/40 uppercase tracking-[0.2em] mb-2.5">Race Predictions</div>
              <div className="flex items-end gap-1.5 mb-2">
                <span className="text-2xl font-bold text-[#8d0b0b] leading-none">52.4</span>
                <div className="pb-0.5">
                  <div className="text-[6px] text-black/40 uppercase tracking-wider">VDOT</div>
                  <span className="text-[6px] font-bold px-1 py-0.5 bg-emerald-500/10 text-emerald-600 uppercase tracking-wider">high</span>
                </div>
              </div>
              {[['5K', '22:14', '7:09/mi'], ['10K', '46:10', '7:26/mi'], ['HALF', '1:42:30', '7:50/mi']].map(([race, time, pace]) => (
                <div key={race} className="flex items-baseline justify-between py-1 border-b border-black/[0.05] last:border-0">
                  <span className="text-[6px] font-bold text-black/35 tracking-widest">{race}</span>
                  <div className="text-right">
                    <span className="text-[9px] font-bold text-black">{time}</span>
                    <span className="text-[6px] text-black/30 ml-1">{pace}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Strava */}
            <div>
              <div className="text-[7px] font-bold text-black/40 uppercase tracking-[0.2em] mb-2">Strava</div>
              <div className="border border-black/15 py-1.5 flex items-center justify-center gap-1.5 text-[7px] font-bold text-black/40 uppercase tracking-wider">
                <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                Sync runs
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
