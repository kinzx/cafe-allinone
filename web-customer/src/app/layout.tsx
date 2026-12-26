import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_APP_NAME || 'Cafe All-in-One — QR Order',
  description: 'Pesan menu cafe langsung dari meja Anda tanpa install aplikasi.',
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('cafe_theme');var m=s==='dark'||s==='light'?s:window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';var r=document.documentElement;r.classList.toggle('dark',m==='dark');r.setAttribute('data-theme',m);r.style.colorScheme=m;}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={plusJakarta.className}>{children}</body>
    </html>
  );
}
