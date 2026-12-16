import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GIS Lowokwaru',
  description: 'Analisis kesesuaian lokasi usaha kafe/kuliner',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
