'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function LandingNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <>
      {/* Overlay — sits below the nav bar, above page content */}
      {open && (
        <div className="fixed inset-0 z-40 bg-black flex flex-col items-center justify-center gap-10">
          {[
            { label: 'About',          href: '/#about' },
            { label: 'Request Access', href: '/login?mode=signup' },
            { label: 'Sign In',        href: '/login' },
          ].map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              onClick={() => setOpen(false)}
              className="font-display text-white uppercase tracking-tight leading-none hover:text-[#8d0b0b] transition-colors duration-200"
              style={{ fontSize: 'clamp(40px, 8vw, 88px)' }}
            >
              {label}
            </Link>
          ))}
        </div>
      )}

      {/* Nav bar — always on top of the overlay */}
      <nav className="animate-slide-down fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-5">
        <Link href="/" onClick={() => setOpen(false)}>
          <img src="/logo.png" alt="Tvara" className="h-16 w-auto" />
        </Link>

        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="flex flex-col justify-center gap-[9px] p-3 cursor-pointer"
        >
          <span className={`block w-10 h-[3px] transition-all duration-300 origin-center ${open ? 'bg-white rotate-45 translate-y-3' : 'bg-[#1a0a0a]'}`} />
          <span className={`block w-10 h-[3px] transition-all duration-300 ${open ? 'bg-white opacity-0' : 'bg-[#1a0a0a]'}`} />
          <span className={`block w-10 h-[3px] transition-all duration-300 origin-center ${open ? 'bg-white -rotate-45 -translate-y-3' : 'bg-[#1a0a0a]'}`} />
        </button>
      </nav>
    </>
  );
}
