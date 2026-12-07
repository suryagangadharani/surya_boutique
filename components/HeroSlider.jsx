'use client';

import { useState, useEffect, useRef } from 'react';
import { buildWhatsAppLink, DEFAULT_BANNERS, DEFAULT_SETTINGS } from '../lib/defaults';
import { getBannerDisplayCopy } from '../lib/i18n';
import { useLanguage } from './LanguageProvider';
import { DiamondFlourish, WhatsAppIcon } from './Ornaments';

export function HeroSlider({ banners = DEFAULT_BANNERS, settings = DEFAULT_SETTINGS }) {
  const { lang, t } = useLanguage();
  const activeBanners = (banners && banners.length ? banners : DEFAULT_BANNERS).filter(
    (b) => b.active !== false
  );
  const slides = activeBanners.length ? activeBanners : DEFAULT_BANNERS;

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(0);

  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [slides.length, index]);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const current = slides[index] || slides[0];
  const waHref = buildWhatsAppLink(
    settings.whatsapp_number,
    `నమస్తే సూర్య బొటిక్ 🙏\n\n${current.title_gold} ${current.title_ivory} గురించి వివరాలు తెలియజేయండి.`
  );

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0]?.clientX || 0;
    setPaused(true);
  }

  function handleTouchEnd(e) {
    const endX = e.changedTouches[0]?.clientX || 0;
    const delta = endX - touchStartX.current;
    if (Math.abs(delta) > 45 && slides.length > 1) {
      if (delta < 0) {
        setIndex((prev) => (prev + 1) % slides.length);
      } else {
        setIndex((prev) => (prev - 1 + slides.length) % slides.length);
      }
    }
    setPaused(false);
  }

  return (
    <section
      className="sb-hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Featured Bridal Collections Slider"
    >
      <div className="sb-hero-silk" aria-hidden="true" />

      <div className="sb-hero-stage">
        {slides.map((rawSlide, i) => {
          const slide = getBannerDisplayCopy(rawSlide, lang);
          const isCurrent = i === index;
          return (
            <div
              key={slide.id || i}
              className={`sb-hero-slide ${isCurrent ? 'is-active' : ''}`}
              aria-hidden={!isCurrent}
            >
              <div className="sb-hero-image-layer">
                <img
                  src={slide.image}
                  alt={`${slide.title_gold} ${slide.title_ivory}`}
                  className="sb-hero-img"
                />
                <div className="sb-hero-scrim" aria-hidden="true" />
              </div>

              <div className="sb-container sb-hero-content-wrap">
                <div className="sb-hero-copy">
                  {slide.eyebrow && (
                    <div className="sb-hero-eyebrow">
                      <DiamondFlourish className="sb-flourish" />
                      <span>{slide.eyebrow}</span>
                      <DiamondFlourish className="sb-flourish" />
                    </div>
                  )}

                  <h1 className="sb-hero-title">
                    <span className="sb-hero-title-gold">{slide.title_gold}</span>
                    {slide.title_ivory && (
                      <span className="sb-hero-title-ivory">{slide.title_ivory}</span>
                    )}
                  </h1>

                  {slide.telugu_text && <p className="sb-hero-telugu">{slide.telugu_text}</p>}

                  <a href={waHref} target="_blank" rel="noreferrer" className="sb-hero-cta">
                    <WhatsAppIcon className="sb-hero-cta-icon" />
                    <span className="sb-hero-cta-text">
                      {lang === 'te'
                        ? slide.cta_text || t.heroSlideDefaultCta
                        : slide.cta_text || t.heroSlideDefaultCta}
                    </span>
                    <span className="sb-hero-cta-arrow" aria-hidden="true">
                      ›
                    </span>
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {slides.length > 1 && (
        <div className="sb-hero-dots" role="tablist" aria-label="Banner slides">
          {slides.map((slide, i) => (
            <button
              key={slide.id || i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Slide ${i + 1}: ${slide.title_gold}`}
              className={`sb-hero-dot ${i === index ? 'is-active' : ''}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
