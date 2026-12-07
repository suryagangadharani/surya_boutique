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
import { getCategoryDisplayName, getDesignDisplayTitle } from '../lib/i18n';
import { useLanguage } from './LanguageProvider';
import { SiteHeader } from './SiteHeader';
import { HeroSlider } from './HeroSlider';
import { SiteFooter } from './SiteFooter';
import { CategoryIcon, LotusDividerOrnament, ServiceIcon } from './Ornaments';

export function HomeClient({ initialData }) {
  const { lang, t } = useLanguage();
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

  const services = [
    { key: 'custom', label: t.servicesCustom },
    { key: 'stitching', label: t.servicesStitching },
    { key: 'quality', label: t.servicesQuality },
    { key: 'delivery', label: t.servicesDelivery },
  ];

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

  const craftTitle =
    lang === 'te'
      ? settings.craft_title_te || DEFAULT_SETTINGS.craft_title_te
      : settings.craft_title || DEFAULT_SETTINGS.craft_title;
  const craftSubtitle =
    lang === 'te'
      ? settings.craft_subtitle_te || DEFAULT_SETTINGS.craft_subtitle_te
      : settings.craft_subtitle || DEFAULT_SETTINGS.craft_subtitle;

  return (
    <div className="sb-page-shell">
      <SiteHeader categories={visibleCategories} settings={settings} isHome />

      <main className="sb-main">
        {/* 1. Royal Hero Banner Slider */}
        <HeroSlider banners={banners} settings={settings} />

        {/* 2. Floating Cream & Golden Service Highlights Panel */}
        <section className="sb-services-wrap" aria-label="Boutique Service Highlights">
          <div className="sb-container">
            <div className="sb-services-card">
              {services.map((svc, idx) => (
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
              <h2>{t.ourCollections}</h2>
              <LotusDividerOrnament side="right" className="sb-heading-ornament" />
            </div>

            <div className="sb-collections-grid">
              {visibleCategories.map((cat) => {
                const slug = cat.slug || toSlug(cat.name);
                const catName = getCategoryDisplayName(cat, lang);
                return (
                  <Link
                    key={cat.id || cat.name}
                    href={`/category/${slug}`}
                    className="sb-collection-card"
                  >
                    <div className="sb-collection-media">
                      <img
                        src={cat.cover_image || '/images/cat-maggam.jpg'}
                        alt={catName}
                        loading="lazy"
                      />
                    </div>
                    <div className="sb-collection-labelbar">
                      <div className="sb-collection-icon-wrap">
                        <CategoryIcon iconKey={cat.icon_key || slug} className="sb-collection-svg" />
                      </div>
                      <span className="sb-collection-name">{catName}</span>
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
                <h2>{craftTitle}</h2>
                <p>{craftSubtitle}</p>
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

        {/* 5. Latest Designs Carousel */}
        <section id="latest-designs" className="sb-section sb-latest-section">
          <div className="sb-container">
            <div className="sb-ornamental-heading">
              <LotusDividerOrnament side="left" className="sb-heading-ornament" />
              <h2>{t.latestDesigns}</h2>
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
                    const displayTitle = getDesignDisplayTitle(item, lang);
                    return (
                      <Link
                        key={item.id}
                        href={`/design/${encodeURIComponent(code)}`}
                        className="sb-design-tile"
                        onClick={rememberScroll}
                      >
                        <div className="sb-design-photo-wrap">
                          <img src={item.thumbnail || item.image} alt={displayTitle} loading="lazy" />
                          {item.featured && <span className="sb-featured-badge">{t.featuredBadge}</span>}
                        </div>
                        <div className="sb-design-tile-caption">
                          <small>{code}</small>
                          <h3>{displayTitle}</h3>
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
                <p className="sb-empty-title">{t.emptyLatestTitle}</p>
                <p className="sb-empty-sub">{t.emptyLatestSub}</p>
              </div>
            )}
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} categories={visibleCategories} showDirections />
    </div>
  );
}
