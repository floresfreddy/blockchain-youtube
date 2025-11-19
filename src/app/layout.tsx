import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'BlockTube - Decentralized Video Platform',
  description: 'A decentralized YouTube clone with P2P streaming and blockchain',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <nav className="navbar">
          <div className="nav-container">
            <a href="/" className="logo">
              📺 BlockTube
            </a>
            <div className="nav-links">
              <a href="/">Home</a>
              <a href="/upload">Upload</a>
              <a href="/stats">Network Stats</a>
            </div>
          </div>
        </nav>
        <main className="main-content">{children}</main>
        <footer className="footer">
          <p>BlockTube - Decentralized Video Platform | Powered by Blockchain & P2P</p>
        </footer>
      </body>
    </html>
  );
}
