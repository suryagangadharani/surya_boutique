'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  buildDesignPublicUrl,
  buildDesignWhatsAppMessage,
  buildWhatsAppLink,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  formatDesignCode,
  toSlug,
} from '../lib/defaults';
import {
  getCategoryDisplayName,
  getDesignDisplayDescription,
  getDesignDisplayTitle,
} from '../lib/i18n';
import { useLanguage } from './LanguageProvider';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { ImageZoomViewer } from './ImageZoomViewer';
import { LotusDividerOrnament, WhatsAppIcon } from './Ornaments';

export function DesignDetailsClient({
  design,
  relatedDesigns = [],
  categories = DEFAULT_CATEGORIES,
  settings = DEFAULT_SETTINGS,
}) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [shareNote, setShareNote] = useState('');
  const [origin, setOrigin] = useState('');
  const touchStartX = useRef(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [design?.id]);

  const visibleCategories = (categories && categories.length ? categories : DEFAULT_CATEGORIES).filter(
    (c) => c.visible !== false
  );

  if (!design) {
    return (
      <div className="sb-page-shell">
        <SiteHeader categories={visibleCategories} settings={settings} />
        <main className="sb-main sb-container sb-cat-notfound">
          <div className="sb-empty-card">
            <h1>{t.designNotFoundTitle}</h1>
            <p className="sb-empty-sub">{t.designNotFoundSub}</p>
            <Link href="/" className="sb-gold-cta">
              {t.backToCollections}
            </Link>
          </div>
        </main>
        <SiteFooter settings={settings} categories={visibleCategories} />
      </div>
    );
  }

  const images =
    design.images && design.images.length
      ? design.images
      : [
          {
            id: `cover-${design.id}`,
            image_url: design.image,
            thumbnail_url: design.thumbnail || '',
          },
        ];

  const totalImages = images.length;
  const activeImg = images[activeIndex] || images[0];
  const code = formatDesignCode(design);
  const categorySlug = toSlug(design.category);
  const matchedCat = visibleCategories.find(
    (c) => c.name.toLowerCase() === String(design.category || '').toLowerCase()
  );
  const categoryName = getCategoryDisplayName(matchedCat || design.category, lang);
  const displayTitle = getDesignDisplayTitle(design, lang);
  const displayDesc = getDesignDisplayDescription(design, lang);

  const phoneDigits = String(settings.phone || '8500441833').replace(/[^0-9]/g, '');
  const callHref = `tel:+91${phoneDigits.slice(-10)}`;

  // Always Telugu short WhatsApp message regardless of active website language
  const waMessage = buildDesignWhatsAppMessage(design, origin);
  const waHref = buildWhatsAppLink(settings.whatsapp_number, waMessage);

  const locationText =
    lang === 'te'
      ? settings.location_te || DEFAULT_SETTINGS.location_te
      : settings.location || DEFAULT_SETTINGS.location;

  function handleBack() {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push(`/category/${categorySlug}`);
    }
  }

  async function handleShare() {
    const shareUrl = buildDesignPublicUrl(design, origin);
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${displayTitle} (${code}) — Surya Boutique`,
          text: `${displayTitle} (${code}) — Surya Boutique`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setShareNote(t.linkCopied);
      setTimeout(() => setShareNote(''), 2500);
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setShareNote(t.linkCopied);
        setTimeout(() => setShareNote(''), 2500);
      } catch {
        // Ignore clipboard errors
      }
    }
  }

  function prevPhoto() {
    if (totalImages <= 1) return;
    setActiveIndex((prev) => (prev - 1 + totalImages) % totalImages);
  }

  function nextPhoto() {
    if (totalImages <= 1) return;
    setActiveIndex((prev) => (prev + 1) % totalImages);
  }

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0]?.clientX || 0;
  }

  function handleTouchEnd(e) {
    if (totalImages <= 1) return;
    const endX = e.changedTouches[0]?.clientX || 0;
    const delta = endX - touchStartX.current;
    if (Math.abs(delta) > 45) {
      if (delta < 0) nextPhoto();
      else prevPhoto();
    }
  }

  return (
    <div className="sb-page-shell">
      <SiteHeader categories={visibleCategories} settings={settings} />

      <main className="sb-main sb-details-main">
        <div className="sb-container">
          {/* Top Action Bar: Back & Share */}
          <div className="sb-details-topbar">
            <button type="button" className="sb-details-back-btn" onClick={handleBack}>
              ← {t.back}
            </button>

            <div className="sb-details-share-wrap">
              {shareNote && <span className="sb-share-toast">{shareNote}</span>}
              <button type="button" className="sb-details-share-btn" onClick={handleShare}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="sb-share-svg" aria-hidden="true">
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
                </svg>
                <span>{t.share}</span>
              </button>
            </div>
          </div>

          {/* Two-Column Design Details Showcase */}
          <section className="sb-details-grid">
            {/* Left: Main Carousel + Thumbnails */}
            <div className="sb-details-gallery-col">
              <div
                className="sb-details-stage"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <button
                  type="button"
                  className="sb-details-main-photo-btn"
                  onClick={() => setZoomOpen(true)}
                  aria-label={t.zoom}
                >
                  <img
                    src={activeImg.image_url}
                    alt={`${displayTitle} — view ${activeIndex + 1}`}
                  />
                </button>

                <button
                  type="button"
                  className="sb-details-zoom-fab"
                  onClick={() => setZoomOpen(true)}
                  aria-label={t.zoom}
                  title={t.zoom}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" strokeLinecap="round" />
                  </svg>
                  <span>{t.zoom}</span>
                </button>

                {totalImages > 1 && (
                  <>
                    <span className="sb-details-counter">
                      {activeIndex + 1} / {totalImages}
                    </span>
                    <button
                      type="button"
                      className="sb-details-arrow sb-details-prev"
                      onClick={prevPhoto}
                      aria-label="Previous photograph"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      className="sb-details-arrow sb-details-next"
                      onClick={nextPhoto}
                      aria-label="Next photograph"
                    >
                      ›
                    </button>
                  </>
                )}
              </div>

              {totalImages > 1 && (
                <div className="sb-details-thumbs" role="tablist" aria-label={t.designDetails}>
                  {images.map((img, idx) => (
                    <button
                      key={img.id || idx}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeIndex}
                      className={`sb-details-thumb ${idx === activeIndex ? 'is-active' : ''}`}
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View photograph ${idx + 1}`}
                    >
                      <img src={img.thumbnail_url || img.image_url} alt={`${displayTitle} ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Design Info & WhatsApp / Call CTAs */}
            <div className="sb-details-info-col">
              <div className="sb-details-badges">
                <span className="sb-code-pill">{code}</span>
                <Link href={`/category/${categorySlug}`} className="sb-cat-pill">
                  {categoryName}
                </Link>
              </div>

              <h1 className="sb-details-title">{displayTitle}</h1>

              {design.price && String(design.price).trim() && (
                <p className="sb-details-price">₹{String(design.price).replace(/^₹\s*/, '')}</p>
              )}

              {displayDesc && String(displayDesc).trim() && (
                <p className="sb-details-desc">{displayDesc}</p>
              )}

              <div className="sb-details-highlights">
                <div>{t.highlight1}</div>
                <div>{t.highlight2}</div>
                <div>{locationText}</div>
              </div>

              <div className="sb-details-cta-stack">
                <a href={waHref} target="_blank" rel="noreferrer" className="sb-details-wa-btn">
                  <WhatsAppIcon className="sb-icon-wa-lg" />
                  <span>{t.whatsappEnquiry}</span>
                </a>

                <a href={callHref} className="sb-details-call-btn">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="sb-call-svg" aria-hidden="true">
                    <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.24 1.01l-2.21 2.2z" />
                  </svg>
                  <span>
                    {t.callBoutique} ({settings.phone || '8500441833'})
                  </span>
                </a>
              </div>
            </div>
          </section>

          {/* Related Designs */}
          {relatedDesigns.length > 0 && (
            <section className="sb-details-related">
              <div className="sb-ornamental-heading">
                <LotusDividerOrnament side="left" className="sb-heading-ornament" />
                <h2>{t.relatedDesigns}</h2>
                <LotusDividerOrnament side="right" className="sb-heading-ornament" />
              </div>

              <div className="sb-pin-masonry">
                {relatedDesigns.map((item) => {
                  const relCode = formatDesignCode(item);
                  return (
                    <Link
                      key={item.id}
                      href={`/design/${encodeURIComponent(relCode)}`}
                      className="sb-pin-card"
                    >
                      <div className="sb-pin-photo">
                        <img
                          src={item.thumbnail || item.image}
                          alt={`${getDesignDisplayTitle(item, lang) || relCode} (${relCode})`}
                          loading="lazy"
                        />
                      </div>
                      <div className="sb-pin-code">{relCode}</div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>

      <SiteFooter settings={settings} categories={visibleCategories} />

      <ImageZoomViewer
        images={images}
        initialIndex={activeIndex}
        title={`${displayTitle} (${code})`}
        isOpen={zoomOpen}
        onClose={() => setZoomOpen(false)}
      />
    </div>
  );
}
