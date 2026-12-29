import Link from 'next/link';
import { cookies } from 'next/headers';
import { QrCode } from 'lucide-react';
import { OrderStatusClient } from '@/components/OrderStatusClient';

export const dynamic = 'force-dynamic';

const TABLE_COOKIE_NAME = 'cafe_table_token';

export default function CleanOrderStatusPage({
  params,
}: {
  params: { orderId: string };
}) {
  const token = cookies().get(TABLE_COOKIE_NAME)?.value;

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 anim-fade-in">
        <div className="w-full max-w-sm liquid-glass rounded-[2rem] p-7 text-center anim-modal-in">
          <QrCode className="w-10 h-10 text-zinc-900 mx-auto mb-3" />
          <h1 className="font-bold text-base text-zinc-950">
            Sesi Meja Berakhir
          </h1>
          <p className="text-xs text-zinc-600 mt-1.5">
            Silakan scan ulang kode QR di meja Anda untuk melihat status
            pesanan.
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

  return <OrderStatusClient token={token} orderId={params.orderId} />;
}
