'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SuryaLogo } from './SuryaLogo';
import {
  FloralCornerOrnament,
  InstagramIcon,
  LanguageSwitchIcon,
  LoginDoorIcon,
  WhatsAppIcon,
} from './Ornaments';
import { buildWhatsAppLink, DEFAULT_CATEGORIES, DEFAULT_SETTINGS, toSlug } from '../lib/defaults';
import { getCategoryDisplayName } from '../lib/i18n';
import { useLanguage } from './LanguageProvider';

export function SiteHeader({
  categories = DEFAULT_CATEGORIES,
  settings = DEFAULT_SETTINGS,
  isHome = false,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { lang, t, toggleLanguage } = useLanguage();

  const whatsappHref = buildWhatsAppLink(settings.whatsapp_number);
  const instagramHref = settings.instagram_url || 'https://www.instagram.com/Surya_Boutique_Jrg/';
  const tagline = lang === 'te' ? t.headerTagline : settings.header_tagline || t.headerTagline;

  const visibleCategories = (categories && categories.length ? categories : DEFAULT_CATEGORIES).filter(
    (c) => c.visible !== false
  );

  return (
    <>
      {isHome ? (
        <header className="sb-header">
          <div className="sb-silk-overlay" aria-hidden="true" />
          <FloralCornerOrnament side="left" className="sb-header-floral sb-header-floral-left" />
          <FloralCornerOrnament side="right" className="sb-header-floral sb-header-floral-right" />

          <div className="sb-header-inner">
            <div className="sb-header-top">
              <button
                type="button"
                className="sb-hamburger-btn"
                onClick={() => setMenuOpen(true)}
                aria-label={t.menuOpenAria}
                aria-expanded={menuOpen}
              >
                <span />
                <span />
                <span />
              </button>

              <div className="sb-header-actions">
                <button
                  type="button"
                  className="sb-lang-btn"
                  onClick={toggleLanguage}
                  aria-label={t.langSwitchLabel}
                  title={t.langSwitchLabel}
                >
                  <LanguageSwitchIcon lang={lang} />
                </button>
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noreferrer"
                  className="sb-social-icon"
                  aria-label="Surya Boutique on Instagram"
                  title={settings.instagram_handle || '@Surya_Boutique_Jrg'}
                >
                  <InstagramIcon className="sb-icon-social" />
                </a>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="sb-social-icon"
                  aria-label="Contact Surya Boutique on WhatsApp"
                  title={`WhatsApp +91 ${settings.phone || '8500441833'}`}
                >
                  <WhatsAppIcon className="sb-icon-social" />
                </a>
              </div>
            </div>

            <div className="sb-header-brand">
              <Link href="/" className="sb-logo-link" aria-label="Surya Boutique Home">
                <SuryaLogo size="md" />
              </Link>
              <p className="sb-header-tagline">{tagline}</p>
            </div>
          </div>

          <svg
            className="sb-header-curve"
            viewBox="0 0 1440 46"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0,8 Q720,44 1440,8"
              fill="none"
              stroke="url(#headerGoldStroke)"
              strokeWidth="3.2"
            />
            <path
              d="M0,14 Q720,48 1440,14"
              fill="none"
              stroke="#FFD45C"
              strokeWidth="0.9"
              opacity="0.5"
            />
            <defs>
              <linearGradient id="headerGoldStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9B6E18" />
                <stop offset="25%" stopColor="#FFD45C" />
                <stop offset="50%" stopColor="#FFF2B2" />
                <stop offset="75%" stopColor="#FFD45C" />
                <stop offset="100%" stopColor="#9B6E18" />
              </linearGradient>
            </defs>
          </svg>
        </header>
      ) : (
        <header className="sb-compact-header">
          <div className="sb-compact-header-inner">
            <button
              type="button"
              className="sb-hamburger-btn sb-hamburger-compact"
              onClick={() => setMenuOpen(true)}
              aria-label={t.menuOpenAria}
              aria-expanded={menuOpen}
            >
              <span />
              <span />
              <span />
            </button>

            <Link href="/" className="sb-compact-brand">
              SURYA BOUTIQUE
            </Link>

            <div className="sb-header-actions">
              <button
                type="button"
                className="sb-lang-btn"
                onClick={toggleLanguage}
                aria-label={t.langSwitchLabel}
                title={t.langSwitchLabel}
              >
                <LanguageSwitchIcon lang={lang} />
              </button>
              <a
                href={instagramHref}
                target="_blank"
                rel="noreferrer"
                className="sb-social-icon"
                aria-label="Surya Boutique on Instagram"
                title={settings.instagram_handle || '@Surya_Boutique_Jrg'}
              >
                <InstagramIcon className="sb-icon-social-sm" />
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="sb-social-icon"
                aria-label="Contact Surya Boutique on WhatsApp"
                title={`WhatsApp +91 ${settings.phone || '8500441833'}`}
              >
                <WhatsAppIcon className="sb-icon-social-sm" />
              </a>
            </div>
          </div>
        </header>
      )}

      {/* Slide-out Royal Navigation Drawer */}
      {menuOpen && (
        <div className="sb-drawer-backdrop" onClick={() => setMenuOpen(false)}>
          <aside
            className="sb-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Boutique Navigation Menu"
          >
            <div className="sb-drawer-head">
              <span className="sb-drawer-title">SURYA BOUTIQUE</span>
              <button
                type="button"
                className="sb-drawer-close"
                onClick={() => setMenuOpen(false)}
                aria-label={t.menuCloseAria}
              >
                ×
              </button>
            </div>

            <nav className="sb-drawer-nav">
              <Link href="/" className="sb-drawer-link" onClick={() => setMenuOpen(false)}>
                {t.navHome}
              </Link>
              {visibleCategories.map((cat) => (
                <Link
                  key={cat.id || cat.name}
                  href={`/category/${cat.slug || toSlug(cat.name)}`}
                  className="sb-drawer-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {getCategoryDisplayName(cat, lang)}
                </Link>
              ))}
              <Link href="/#latest-designs" className="sb-drawer-link" onClick={() => setMenuOpen(false)}>
                {t.navLatest}
              </Link>
              <Link href="/#about-us" className="sb-drawer-link" onClick={() => setMenuOpen(false)}>
                {t.navAbout}
              </Link>
              <Link href="/#contact-us" className="sb-drawer-link" onClick={() => setMenuOpen(false)}>
                {t.navContact}
              </Link>

              <div className="sb-drawer-divider" />

              <div className="sb-drawer-login-row">
                <Link
                  href="/admin/login"
                  className="sb-drawer-login-icon"
                  onClick={() => setMenuOpen(false)}
                  aria-label={t.navSignInAria}
                  title={t.navSignInAria}
                >
                  <LoginDoorIcon className="sb-login-door-svg" />
                </Link>
              </div>
            </nav>

            <div className="sb-drawer-footer">
              <p>
                {lang === 'te'
                  ? settings.location_te || settings.location || 'జంగారెడ్డిగూడెం, ఆంధ్రప్రదేశ్'
                  : settings.location || 'Jangareddygudem, Andhra Pradesh'}
              </p>
              <p>
                {t.phoneLabel}: {settings.phone || '8500441833'}
              </p>
              <div className="sb-drawer-socials">
                <a href={instagramHref} target="_blank" rel="noreferrer" aria-label="Instagram">
                  <InstagramIcon className="sb-icon-social" />
                </a>
                <a href={whatsappHref} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                  <WhatsAppIcon className="sb-icon-social" />
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
