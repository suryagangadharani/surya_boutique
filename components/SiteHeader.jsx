'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SuryaLogo } from './SuryaLogo';
import { FloralCornerOrnament, InstagramIcon, WhatsAppIcon } from './Ornaments';
import { buildWhatsAppLink, DEFAULT_CATEGORIES, DEFAULT_SETTINGS, toSlug } from '../lib/defaults';

export function SiteHeader({ categories = DEFAULT_CATEGORIES, settings = DEFAULT_SETTINGS, compact = false }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const whatsappHref = buildWhatsAppLink(settings.whatsapp_number);
  const instagramHref = settings.instagram_url || 'https://www.instagram.com/Surya_Boutique_Jrg/';
  const tagline = settings.header_tagline || 'BRIDAL WEAR • MAGGAM WORK • CUSTOM DESIGNS';

  const visibleCategories = (categories && categories.length ? categories : DEFAULT_CATEGORIES).filter(
    (c) => c.visible !== false
  );

  return (
    <>
      <header className="sb-header">
        <div className="sb-silk-overlay" aria-hidden="true" />
        {/* Traditional golden floral ornaments on both sides */}
        <FloralCornerOrnament side="left" className="sb-header-floral sb-header-floral-left" />
        <FloralCornerOrnament side="right" className="sb-header-floral sb-header-floral-right" />

        <div className="sb-header-inner">
          {/* Top Navigation Row */}
          <div className="sb-header-top">
            {/* Left: Golden Hamburger Menu Button */}
            <button
              type="button"
              className="sb-hamburger-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
            >
              <span />
              <span />
              <span />
            </button>

            {/* Right: Social Icons + Gold-bordered Admin Login */}
            <div className="sb-header-actions">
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
              <Link href="/admin/login" className="sb-admin-pill">
                <svg viewBox="0 0 24 24" fill="currentColor" className="sb-icon-user" aria-hidden="true">
                  <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.33 0-10 1.67-10 5v3h20v-3c0-3.33-6.67-5-10-5z" />
                </svg>
                <span>Admin Login</span>
              </Link>
            </div>
          </div>

          {/* Centerpiece Creative Sunrise Logo */}
          <div className={`sb-header-brand ${compact ? 'sb-header-brand-compact' : ''}`}>
            <Link href="/" className="sb-logo-link" aria-label="Surya Boutique Home">
              <SuryaLogo size={compact ? 'sm' : 'md'} />
            </Link>
            <p className="sb-header-tagline">{tagline}</p>
          </div>
        </div>

        {/* Curved Golden Bottom Border */}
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

      {/* Slide-out Royal Navigation Drawer */}
      {menuOpen && (
        <div className="sb-drawer-backdrop" onClick={() => setMenuOpen(false)}>
          <aside
            className="sb-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Boutique Navigation Menu"
          >
            <div className="sb-drawer-head">
              <SuryaLogo size="sm" />
              <button
                type="button"
                className="sb-drawer-close"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                ×
              </button>
            </div>

            <nav className="sb-drawer-nav">
              <Link href="/" className="sb-drawer-link" onClick={() => setMenuOpen(false)}>
                Home
              </Link>
              {visibleCategories.map((cat) => (
                <Link
                  key={cat.id || cat.name}
                  href={`/category/${cat.slug || toSlug(cat.name)}`}
                  className="sb-drawer-link"
                  onClick={() => setMenuOpen(false)}
                >
                  {cat.name}
                </Link>
              ))}
              <Link href="/#latest-designs" className="sb-drawer-link" onClick={() => setMenuOpen(false)}>
                Latest Designs
              </Link>
              <Link href="/#about-us" className="sb-drawer-link" onClick={() => setMenuOpen(false)}>
                About Us
              </Link>
              <Link href="/#contact-us" className="sb-drawer-link" onClick={() => setMenuOpen(false)}>
                Contact Us
              </Link>
              <div className="sb-drawer-divider" />
              <Link
                href="/admin/login"
                className="sb-drawer-link sb-drawer-admin"
                onClick={() => setMenuOpen(false)}
              >
                Admin Login
              </Link>
            </nav>

            <div className="sb-drawer-footer">
              <p>{settings.location || 'Jangareddygudem, Andhra Pradesh'}</p>
              <p>Ph: {settings.phone || '8500441833'}</p>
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
