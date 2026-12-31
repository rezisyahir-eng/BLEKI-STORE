import './globals.css';
import { Shell } from '@/lib/ui';

export const metadata = { title: 'BLEKI STORE', description: 'Toko produk digital Indonesia' };

export default function Layout({ children }) {
  return (<html lang="id"><head>
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;600;700&display=swap" />
  </head><body><Shell>{children}</Shell></body></html>);
}
