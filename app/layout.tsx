import type { Metadata } from 'next';
import {
  Bricolage_Grotesque,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from 'next/font/google';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-bricolage',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  title: 'Crowdshift — Hand-Drawn Crowd Arcade Game',
  description:
    'A hand-drawn comic crowd arcade game where choosing Niko, Fyodor, or Aleftina transforms how the swarming crowd reacts.',
  openGraph: {
    title: 'Crowdshift — Hand-Drawn Crowd Arcade Game',
    description:
      'Pick Niko, Fyodor, or Aleftina and reshape a living ink-drawn crowd across escalating arcade survival waves.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Crowdshift — Hand-Drawn Crowd Arcade Game',
    description:
      'Pick Niko, Fyodor, or Aleftina and reshape a living ink-drawn crowd across escalating arcade survival waves.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#FAF8F3] text-[#141414]">
        {children}
      </body>
    </html>
  );
}
