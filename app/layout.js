import './globals.css';
import { Shell } from '@/lib/ui';

export const metadata = { title: 'BLEKI STORE', description: 'Toko produk digital Indonesia' };

export default function Layout({ children }) {
  return (<html lang="id"><body><Shell>{children}</Shell></body></html>);
}
