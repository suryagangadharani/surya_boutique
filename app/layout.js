import './style.css';
import { LanguageProvider } from '../components/LanguageProvider';

export const metadata = {
  title: 'Surya Boutique | Royal Bridal Maggam Work & Custom Designs — Jangareddygudem',
  description:
    'Discover bespoke bridal Maggam hand embroidery, computer embroidery, designer blouses, custom ethnic dresses and tailoring at Surya Boutique, Jangareddygudem, Andhra Pradesh.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Noto+Sans+Telugu:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
