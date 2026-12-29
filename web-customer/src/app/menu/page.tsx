import Link from 'next/link';
import { cookies } from 'next/headers';
import { AlertCircle, QrCode } from 'lucide-react';
import { MenuBrowser } from '@/components/MenuBrowser';
import { fetchTableMenu } from '@/lib/api';

export const dynamic = 'force-dynamic';

const TABLE_COOKIE_NAME = 'cafe_table_token';

export default async function CleanMenuPage({
  searchParams,
}: {
  searchParams: { invalid?: string };
}) {
  const cookieStore = cookies();
  const token = cookieStore.get(TABLE_COOKIE_NAME)?.value;

  if (!token || searchParams.invalid === '1') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 anim-fade-in">
        <div className="w-full max-w-sm liquid-glass rounded-[2rem] p-7 text-center anim-modal-in">
          {searchParams.invalid === '1' ? (
            <AlertCircle className="w-10 h-10 text-zinc-900 mx-auto mb-3" />
          ) : (
            <QrCode className="w-10 h-10 text-zinc-900 mx-auto mb-3" />
          )}
          <h1 className="font-bold text-base text-zinc-950">
            {searchParams.invalid === '1'
              ? 'QR Meja Tidak Valid'
              : 'Sesi Meja Belum Aktif'}
          </h1>
          <p className="text-xs text-zinc-600 mt-1.5">
            {searchParams.invalid === '1'
              ? 'Kode QR tidak ditemukan atau sudah diganti. Silakan scan ulang QR di meja Anda.'
              : 'Sesi meja berlaku selama 3 jam. Silakan scan kode QR yang tertera di meja Anda untuk mulai memesan.'}
          </p>
          <Link
            href="/"
            className="inline-block mt-5 px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold active:scale-[0.98] transition-all duration-150"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  let data;
  let errorMsg: string | null = null;
  try {
    data = await fetchTableMenu(token);
  } catch (err) {
    errorMsg =
      err instanceof Error ? err.message : 'Gagal memuat menu untuk meja ini.';
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 anim-fade-in">
        <div className="w-full max-w-sm liquid-glass rounded-[2rem] p-7 text-center anim-modal-in">
          <AlertCircle className="w-10 h-10 text-zinc-900 mx-auto mb-3" />
          <h1 className="font-bold text-base text-zinc-950">
            Meja Tidak Ditemukan
          </h1>
          <p className="text-xs text-zinc-600 mt-1.5">
            {errorMsg || 'QR meja tidak valid atau sudah tidak aktif.'}
          </p>
          <Link
            href="/"
            className="inline-block mt-5 px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold active:scale-[0.98] transition-all duration-150"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  return <MenuBrowser token={token} initialData={data} />;
}
