'use client';

import { useState } from 'react';

type State = 'idle' | 'loading' | 'success' | 'error';

export default function ContactForm() {
  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [message, setMessage] = useState('');
  const [state, setState]     = useState<State>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('loading');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      });

      setState(res.ok ? 'success' : 'error');
    } catch {
      setState('error');
    }
  };

  if (state === 'success') {
    return (
      <div className="w-full max-w-md flex flex-col items-start gap-3">
        <p className="text-[#1a0a0a] text-2xl font-bold tracking-tight">Message sent.</p>
        <p className="text-[#1a0a0a]/60 text-sm leading-relaxed">
          Thanks for reaching out — we&apos;ll get back to you at <span className="font-medium">{email}</span>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md space-y-5">
      <div>
        <label className="block text-[#1a0a0a] text-sm font-semibold mb-2">Name</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-white border border-[#d4cfc6] px-4 py-3 text-[#1a0a0a] text-sm focus:outline-none focus:border-[#2200CC] transition-colors"
        />
      </div>
      <div>
        <label className="block text-[#1a0a0a] text-sm font-semibold mb-2">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full bg-white border border-[#d4cfc6] px-4 py-3 text-[#1a0a0a] text-sm focus:outline-none focus:border-[#2200CC] transition-colors"
        />
      </div>
      <div>
        <label className="block text-[#1a0a0a] text-sm font-semibold mb-2">Message</label>
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full bg-white border border-[#d4cfc6] px-4 py-3 text-[#1a0a0a] text-sm focus:outline-none focus:border-[#2200CC] transition-colors resize-none"
        />
      </div>

      {state === 'error' && (
        <p className="text-red-600 text-sm">Something went wrong — please try again.</p>
      )}

      <button
        type="submit"
        disabled={state === 'loading'}
        className="w-full bg-[#2D0A0A] disabled:opacity-50 text-white py-4 text-sm font-semibold tracking-widest uppercase hover:bg-[#3d1010] transition-colors"
      >
        {state === 'loading' ? 'Sending…' : 'Send'}
      </button>
    </form>
  );
}
