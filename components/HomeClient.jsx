'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  formatDesignCode,
  toSlug,
} from '../lib/defaults';
import { SiteHeader } from './SiteHeader';
import { HeroSlider } from './HeroSlider';
import { SiteFooter } from './SiteFooter';
import { CategoryIcon, LotusDividerOrnament, ServiceIcon } from './Ornaments';

const SERVICES = [
  { key: 'custom', label: 'Custom\nDesigns' },
  { key: 'stitching', label: 'Perfect\nStitching' },
  { key: 'quality', label: 'Premium\nQuality' },
  { key: 'delivery', label: 'On-Time\nDelivery' },
];

export function HomeClient({ initialData }) {
  const {
    designs = [],
    categories = DEFAULT_CATEGORIES,
    banners = DEFAULT_BANNERS,
    settings = DEFAULT_SETTINGS,
  } = initialData || {};

  const carouselRef = useRef(null);

  const visibleCategories = (categories && categories.length ? categories : DEFAULT_CATEGORIES).filter(
    (c) => c.visible !== false
  );

  // Restore scroll position when returning from Design Details page
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = sessionStorage.getItem('sb_scroll_/');
    if (saved) {
      const y = Number(saved);
      if (Number.isFinite(y) && y > 0) {
        requestAnimationFrame(() => {
          window.scrollTo({ top: y, behavior: 'auto' });
        });
      }
      sessionStorage.removeItem('sb_scroll_/');
    }
  }, []);

  function rememberScroll() {
    if (typeof window === 'undefined') return;
    sessionStorage.setItem('sb_scroll_/', String(window.scrollY));
  }

  function scrollCarousel(direction) {
    const el = carouselRef.current;
    if (!el) return;
    const step = Math.max(260, Math.floor(el.clientWidth * 0.72));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  return (
    <div className="sb-page-shell">
      <SiteHeader categories={visibleCategories} settings={settings} />

      <main className="sb-main">
        {/* 1. Royal Hero Banner Slider */}
        <HeroSlider banners={banners} settings={settings} />

        {/* 2. Floating Cream & Golden Service Highlights Panel */}
        <section className="sb-services-wrap" aria-label="Boutique Service Highlights">
          <div className="sb-container">
            <div className="sb-services-card">
              {SERVICES.map((svc, idx) => (
                <div key={svc.key} className="sb-service-item">
                  {idx > 0 && <span className="sb-service-divider" aria-hidden="true" />}
                  <div className="sb-service-content">
                    <ServiceIcon type={svc.key} className="sb-service-svg" />
                    <span className="sb-service-label">{svc.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Our Collections Section */}
        <section id="collections" className="sb-section sb-collections-section">
          <div className="sb-container">
            <div className="sb-ornamental-heading">
              <LotusDividerOrnament side="left" className="sb-heading-ornament" />
              <h2>Our Collections</h2>
              <LotusDividerOrnament side="right" className="sb-heading-ornament" />
            </div>

            <div className="sb-collections-grid">
              {visibleCategories.map((cat) => {
                const slug = cat.slug || toSlug(cat.name);
                return (
                  <Link
                    key={cat.id || cat.name}
                    href={`/category/${slug}`}
                    className="sb-collection-card"
                  >
                    <div className="sb-collection-media">
                      <img
                        src={cat.cover_image || '/images/cat-maggam.jpg'}
                        alt={cat.name}
                        loading="lazy"
                      />
                    </div>
                    <div className="sb-collection-labelbar">
                      <div className="sb-collection-icon-wrap">
                        <CategoryIcon iconKey={cat.icon_key || slug} className="sb-collection-svg" />
                      </div>
                      <span className="sb-collection-name">{cat.name}</span>
                      <span className="sb-collection-arrow" aria-hidden="true">
                        ›
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. Horizontal Craftsmanship Promotional Banner */}
        <section className="sb-section sb-craft-section" aria-label="Craftsmanship Showcase">
          <div className="sb-container">
            <div className="sb-craft-banner">
              <div className="sb-craft-left">
                <img
                  src={settings.craft_left_image || '/images/craft-mannequin.jpg'}
                  alt="Embroidered bridal couture gown on boutique mannequin"
                  loading="lazy"
                />
              </div>

              <div className="sb-craft-center">
                <h2>{settings.craft_title || 'Your Design ♦ Our Craftsmanship'}</h2>
                <p>{settings.craft_subtitle || 'Maggam Work | Computer Work | Stitching | Custom Designs'}</p>
              </div>

              <div className="sb-craft-right">
                <img
                  src={settings.craft_right_image || '/images/craft-tools.jpg'}
                  alt="Golden silk thread spools and tailor measuring tape"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 5. Latest Designs Carousel (Real PostgreSQL Designs Linking to Design Details) */}
        <section id="latest-designs" className="sb-section sb-latest-section">
          <div className="sb-container">
            <div className="sb-ornamental-heading">
              <LotusDividerOrnament side="left" className="sb-heading-ornament" />
              <h2>Latest Designs</h2>
              <LotusDividerOrnament side="right" className="sb-heading-ornament" />
            </div>

            {designs.length > 0 ? (
              <div className="sb-carousel-shell">
                <button
                  type="button"
                  className="sb-carousel-arrow sb-carousel-prev"
                  onClick={() => scrollCarousel(-1)}
                  aria-label="Previous latest designs"
                >
                  ‹
                </button>

                <div ref={carouselRef} className="sb-carousel-track">
                  {designs.map((item) => {
                    const code = formatDesignCode(item);
                    return (
                      <Link
                        key={item.id}
                        href={`/design/${encodeURIComponent(code)}`}
                        className="sb-design-tile"
                        onClick={rememberScroll}
                      >
                        <div className="sb-design-photo-wrap">
                          <img src={item.thumbnail || item.image} alt={item.title} loading="lazy" />
                          {item.featured && <span className="sb-featured-badge">Featured</span>}
                        </div>
                        <div className="sb-design-tile-caption">
                          <small>{code}</small>
                          <h3>{item.title}</h3>
                        </div>
                      </Link>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="sb-carousel-arrow sb-carousel-next"
                  onClick={() => scrollCarousel(1)}
                  aria-label="Next latest designs"
                >
                  ›
                </button>
              </div>
            ) : (
              <div className="sb-empty-card">
                <p className="sb-empty-title">New Bridal &amp; Boutique Creations Coming Soon</p>
                <p className="sb-empty-sub">
                  Our artisans in Jangareddygudem are curating fresh Maggam work and custom blouse designs.
                  Browse our collections above or contact us on WhatsApp for bespoke orders.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
