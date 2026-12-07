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
        <SiteHeader categories={visibleCategories} settings={settings} compact />
        <main className="sb-main sb-container sb-cat-notfound">
          <div className="sb-empty-card">
            <h1>Design Not Found</h1>
            <p className="sb-empty-sub">
              This design may have been moved or is currently unpublished.
            </p>
            <Link href="/" className="sb-gold-cta">
              ← Back to Collections
            </Link>
          </div>
        </main>
        <SiteFooter settings={settings} />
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
  const phoneDigits = String(settings.phone || '8500441833').replace(/[^0-9]/g, '');
  const callHref = `tel:+91${phoneDigits.slice(-10)}`;

  const waMessage = buildDesignWhatsAppMessage(design, origin);
  const waHref = buildWhatsAppLink(settings.whatsapp_number, waMessage);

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
          title: `${design.title} (${code}) — Surya Boutique`,
          text: `${design.title} (${code}) from Surya Boutique`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setShareNote('Link copied!');
      setTimeout(() => setShareNote(''), 2500);
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setShareNote('Link copied!');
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
      <SiteHeader categories={visibleCategories} settings={settings} compact />

      <main className="sb-main sb-details-main">
        <div className="sb-container">
          {/* Top Action Bar: Back & Share */}
          <div className="sb-details-topbar">
            <button type="button" className="sb-details-back-btn" onClick={handleBack}>
              ← Back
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
                <span>Share</span>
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
                  aria-label="Open full-screen zoom viewer"
                >
                  <img
                    src={activeImg.image_url}
                    alt={`${design.title} — view ${activeIndex + 1}`}
                  />
                </button>

                {/* Visible Image Zoom Icon Button */}
                <button
                  type="button"
                  className="sb-details-zoom-fab"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Zoom image"
                  title="Zoom embroidery details"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M21 21l-4.35-4.35M11 8v6M8 11h6" strokeLinecap="round" />
                  </svg>
                  <span>Zoom</span>
                </button>

                {/* Counter & Prev/Next only when > 1 photograph */}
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

              {/* Thumbnail Strip — hidden completely for single-photo designs */}
              {totalImages > 1 && (
                <div className="sb-details-thumbs" role="tablist" aria-label="Design photographs">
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
                      <img src={img.thumbnail_url || img.image_url} alt={`${design.title} thumbnail ${idx + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Design Info & Telugu WhatsApp / Call CTAs */}
            <div className="sb-details-info-col">
              <div className="sb-details-badges">
                <span className="sb-code-pill">{code}</span>
                <Link href={`/category/${categorySlug}`} className="sb-cat-pill">
                  {design.category}
                </Link>
              </div>

              <h1 className="sb-details-title">{design.title}</h1>

              {design.price && String(design.price).trim() && (
                <p className="sb-details-price">₹{String(design.price).replace(/^₹\s*/, '')}</p>
              )}

              {design.description && String(design.description).trim() && (
                <p className="sb-details-desc">{design.description}</p>
              )}

              <div className="sb-details-highlights">
                <div>Custom colours &amp; exact blouse measurements tailored to your saree</div>
                <div>Handcrafted Maggam, computer embroidery &amp; bridal finishing</div>
                <div>{settings.location || 'Jangareddygudem, Andhra Pradesh'}</div>
              </div>

              <div className="sb-details-cta-stack">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="sb-details-wa-btn"
                >
                  <WhatsAppIcon className="sb-icon-wa-lg" />
                  <span>WhatsApp లో వివరాలు తెలుసుకోండి</span>
                </a>

                <a href={callHref} className="sb-details-call-btn">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="sb-call-svg" aria-hidden="true">
                    <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.24 1.01l-2.21 2.2z" />
                  </svg>
                  <span>Call Boutique ({settings.phone || '8500441833'})</span>
                </a>
              </div>
            </div>
          </section>

          {/* Related Designs from Same Category */}
          {relatedDesigns.length > 0 && (
            <section className="sb-details-related">
              <div className="sb-ornamental-heading">
                <LotusDividerOrnament side="left" className="sb-heading-ornament" />
                <h2>More in {design.category}</h2>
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
                          alt={`${item.title || relCode} (${relCode})`}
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

      <SiteFooter settings={settings} />

      <ImageZoomViewer
        images={images}
        initialIndex={activeIndex}
        title={`${design.title} (${code})`}
        isOpen={zoomOpen}
        onClose={() => setZoomOpen(false)}
      />
    </div>
  );
}
