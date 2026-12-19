'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Loader2 } from 'lucide-react';
import { MenuBrowser } from '@/components/MenuBrowser';
import { fetchTableMenu } from '@/lib/api';
import { TableMenuResponse } from '@/lib/types';

export default function TableMenuPage({
  params,
}: {
  params: { token: string };
}) {
  const { token } = params;
  const [data, setData] = useState<TableMenuResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchTableMenu(token)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat menu untuk meja ini.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-espresso-700">
        <Loader2 className="w-7 h-7 animate-spin" />
        <p className="text-sm font-medium">Memuat menu meja...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-sm bg-white rounded-3xl border border-espresso-100 p-7 text-center shadow-sm">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-bold text-base text-espresso-900">
            Meja Tidak Ditemukan
          </h1>
          <p className="text-xs text-espresso-600 mt-1.5">
            {error || 'QR meja tidak valid atau sedang tidak aktif.'}
          </p>
          <Link
            href="/"
            className="inline-block mt-5 px-4 py-2 rounded-xl bg-espresso-900 text-white text-xs font-semibold"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return <MenuBrowser token={token} initialData={data} />;
}
