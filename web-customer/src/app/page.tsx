'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Coffee, QrCode, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const [token, setToken] = useState('');

  const handleOpenTable = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = token.trim();
    if (!trimmed) return;
    router.push(`/m/${encodeURIComponent(trimmed)}`);
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md liquid-glass rounded-[2rem] p-8 text-center anim-modal-in">
        <div className="w-16 h-16 rounded-2xl liquid-glass-dark text-white flex items-center justify-center mx-auto mb-5">
          <Coffee className="w-8 h-8" />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          {process.env.NEXT_PUBLIC_APP_NAME || 'Cafe All-in-One'}
        </h1>
        <p className="text-sm text-zinc-600 mt-2">
          Scan QR Code yang tersedia di meja Anda untuk melihat menu dan memesan
          langsung tanpa install aplikasi.
        </p>

        <div className="mt-6 p-4 rounded-2xl bg-black/[0.03] border border-black/[0.07] flex items-center gap-3 text-left">
          <QrCode className="w-10 h-10 text-zinc-900 shrink-0" />
          <div className="text-xs text-zinc-700 leading-relaxed">
            Arahkan kamera HP Anda ke stiker QR meja, lalu buka tautan{' '}
            <span className="font-semibold text-zinc-950">
              /m/&#123;token-meja&#125;
            </span>
            .
          </div>
        </div>

        <form onSubmit={handleOpenTable} className="mt-6 text-left">
          <label
            htmlFor="table-token"
            className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2"
          >
            Atau masukkan token meja (mode uji coba)
          </label>
          <div className="flex gap-2">
            <input
              id="table-token"
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Contoh: 9301bf64cf6a16ef..."
              className="flex-1 rounded-2xl bg-white/75 border border-black/10 px-3.5 py-2.5 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-2xl liquid-glass-dark text-white text-sm font-semibold hover:bg-zinc-800 active:scale-[0.98] transition-all duration-150 flex items-center gap-1"
            >
              Buka
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
