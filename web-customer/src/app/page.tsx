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
      <div className="w-full max-w-md bg-white rounded-3xl shadow-sm border border-espresso-100 p-8 text-center">
        <div className="w-16 h-16 rounded-2xl bg-espresso-900 text-amber-200 flex items-center justify-center mx-auto mb-5">
          <Coffee className="w-8 h-8" />
        </div>

        <h1 className="text-2xl font-bold text-espresso-900">
          {process.env.NEXT_PUBLIC_APP_NAME || 'Cafe All-in-One'}
        </h1>
        <p className="text-sm text-espresso-600 mt-2">
          Scan QR Code yang tersedia di meja Anda untuk melihat menu dan memesan
          langsung tanpa install aplikasi.
        </p>

        <div className="mt-6 p-4 rounded-2xl bg-espresso-50 border border-espresso-100 flex items-center gap-3 text-left">
          <QrCode className="w-10 h-10 text-espresso-700 shrink-0" />
          <div className="text-xs text-espresso-700 leading-relaxed">
            Arahkan kamera HP Anda ke stiker QR meja, lalu buka tautan{' '}
            <span className="font-semibold">/m/&#123;token-meja&#125;</span>.
          </div>
        </div>

        <form onSubmit={handleOpenTable} className="mt-6 text-left">
          <label
            htmlFor="table-token"
            className="block text-xs font-semibold uppercase tracking-wide text-espresso-600 mb-2"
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
              className="flex-1 rounded-xl border border-espresso-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-espresso-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-espresso-900 text-white text-sm font-semibold hover:bg-espresso-800 transition flex items-center gap-1"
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
