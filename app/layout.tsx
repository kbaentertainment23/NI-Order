import type { Metadata } from 'next';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: 'Katalog Kerajinan Nusantara',
  description: 'Sistem katalog dan pemesanan produk kerajinan tangan online terhubung ke WhatsApp.',
  icons: {
    icon: '/favicon.png',
    apple: '/favicon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        {/* Link icon / logo favicon website */}
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/favicon.png" />
        {/* Anda dapat menambahkan link favicon/logo eksternal tambahan di sini jika diperlukan, contoh: */}
        {/* <link rel="icon" href="https://domain-anda.com/logo.png" /> */}
      </head>
      <body suppressHydrationWarning className="bg-neutral-50 text-neutral-900 font-sans antialiased">
        {children}
      </body>
    </html>
  );
}

