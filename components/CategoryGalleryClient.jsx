'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  buildDesignWhatsAppMessage,
  buildWhatsAppLink,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  formatDesignCode,
  toSlug,
} from '../lib/defaults';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { DesignLightbox } from './DesignLightbox';
import { CategoryIcon, LotusDividerOrnament, WhatsAppIcon } from './Ornaments';

export function CategoryGalleryClient({ category, designs = [], categories = DEFAULT_CATEGORIES, settings = DEFAULT_SETTINGS }) {
  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');
  const [selectedDesign, setSelectedDesign] = useState(null);

  const visibleCategories = (categories && categories.length ? categories : DEFAULT_CATEGORIES).filter(
    (c) => c.visible !== false
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = designs.filter((d) => {
      if (!q) return true;
      const code = formatDesignCode(d).toLowerCase();
      return `${d.title || ''} ${d.description || ''} ${code}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortOrder === 'featured') {
        const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        if (featDiff !== 0) return featDiff;
      }
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
  }, [designs, query, sortOrder]);

  if (!category) {
    return (
      <div className="sb-page-shell">
        <SiteHeader categories={visibleCategories} settings={settings} compact />
        <main className="sb-main sb-container sb-cat-notfound">
          <div className="sb-empty-card">
            <h1>Collection Not Found</h1>
            <p className="sb-empty-sub">This collection is currently unavailable or hidden.</p>
            <Link href="/" className="sb-gold-cta">
              ← Back to Homepage
            </Link>
          </div>
        </main>
        <SiteFooter settings={settings} />
      </div>
    );
  }

  return (
    <div className="sb-page-shell">
      <SiteHeader categories={visibleCategories} settings={settings} compact />

      <main className="sb-main">
        {/* Category Banner */}
        <section className="sb-cat-hero">
          <div className="sb-cat-hero-bg">
            <img
              src={category.cover_image || '/images/cat-maggam.jpg'}
              alt={category.name}
            />
            <div className="sb-cat-hero-scrim" aria-hidden="true" />
          </div>

          <div className="sb-container sb-cat-hero-inner">
            <Link href="/" className="sb-back-home-link">
              ← Back to Homepage
            </Link>
            <div className="sb-cat-title-row">
              <span className="sb-cat-badge-icon">
                <CategoryIcon iconKey={category.icon_key || toSlug(category.name)} className="sb-collection-svg" />
              </span>
              <div>
                <small className="sb-cat-eyebrow">SURYA BOUTIQUE COLLECTION</small>
                <h1>{category.name}</h1>
              </div>
            </div>
          </div>
        </section>

        {/* Search, Sort & Gallery Grid */}
        <section className="sb-section">
          <div className="sb-container">
            <div className="sb-cat-toolbar">
              <div className="sb-ornamental-heading sb-ornamental-left">
                <LotusDividerOrnament side="left" className="sb-heading-ornament" />
                <h2>
                  {category.name} ({filtered.length})
                </h2>
                <LotusDividerOrnament side="right" className="sb-heading-ornament" />
              </div>

              <div className="sb-cat-controls">
                <input
                  type="search"
                  className="sb-search-input"
                  placeholder={`Search ${category.name}...`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search designs"
                />
                <select
                  className="sb-sort-select"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  aria-label="Sort designs"
                >
                  <option value="latest">Latest First</option>
                  <option value="featured">Featured First</option>
                </select>
              </div>
            </div>

            {filtered.length > 0 ? (
              <div className="sb-gallery-grid">
                {filtered.map((item) => {
                  const code = formatDesignCode(item);
                  const waHref = buildWhatsAppLink(
                    settings.whatsapp_number,
                    buildDesignWhatsAppMessage(item)
                  );
                  return (
                    <article key={item.id} className="sb-gallery-card">
                      <button
                        type="button"
                        className="sb-gallery-photo-btn"
                        onClick={() => setSelectedDesign(item)}
                      >
                        <img src={item.thumbnail || item.image} alt={item.title} loading="lazy" />
                        {item.featured && <span className="sb-featured-badge">Featured</span>}
                        <span className="sb-zoom-hint">Tap to Preview</span>
                      </button>

                      <div className="sb-gallery-card-body">
                        <div className="sb-gallery-card-meta">
                          <small>{code}</small>
                          {item.price && <strong className="sb-price-tag">₹{item.price}</strong>}
                        </div>
                        <h3>{item.title}</h3>
                        {item.description && <p className="sb-gallery-desc">{item.description}</p>}

                        <div className="sb-gallery-card-actions">
                          <button
                            type="button"
                            className="sb-outline-maroon-btn"
                            onClick={() => setSelectedDesign(item)}
                          >
                            Full Preview
                          </button>
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noreferrer"
                            className="sb-mini-wa-btn"
                          >
                            <WhatsAppIcon className="sb-icon-wa-sm" />
                            <span>Enquire</span>
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="sb-empty-card">
                <p className="sb-empty-title">
                  {query
                    ? `No designs matching "${query}" in ${category.name}`
                    : `No ${category.name} uploaded yet`}
                </p>
                <p className="sb-empty-sub">
                  Contact us on WhatsApp to request custom {category.name.toLowerCase()} patterns tailored for your occasion.
                </p>
                <div className="sb-empty-actions">
                  {query && (
                    <button type="button" className="sb-outline-maroon-btn" onClick={() => setQuery('')}>
                      Clear Search
                    </button>
                  )}
                  <Link href="/" className="sb-gold-cta">
                    Explore Other Collections
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />

      <DesignLightbox
        design={selectedDesign}
        settings={settings}
        onClose={() => setSelectedDesign(null)}
        allowZoom
      />
    </div>
  );
}
