'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  formatDesignCode,
  toSlug,
} from '../lib/defaults';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { CategoryIcon, LotusDividerOrnament } from './Ornaments';

export function CategoryGalleryClient({
  category,
  designs = [],
  categories = DEFAULT_CATEGORIES,
  settings = DEFAULT_SETTINGS,
}) {
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');

  const visibleCategories = (categories && categories.length ? categories : DEFAULT_CATEGORIES).filter(
    (c) => c.visible !== false
  );

  // Restore scroll position when returning from Design Details page
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const key = `sb_scroll_${pathname}`;
    const saved = sessionStorage.getItem(key);
    if (saved) {
      const y = Number(saved);
      if (Number.isFinite(y) && y > 0) {
        requestAnimationFrame(() => {
          window.scrollTo({ top: y, behavior: 'auto' });
        });
      }
      sessionStorage.removeItem(key);
    }
  }, [pathname]);

  function rememberScroll() {
    if (typeof window === 'undefined') return;
    sessionStorage.setItem(`sb_scroll_${pathname}`, String(window.scrollY));
  }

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
      if (sortOrder === 'code') {
        return formatDesignCode(a).localeCompare(formatDesignCode(b));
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
            <img src={category.cover_image || '/images/cat-maggam.jpg'} alt={category.name} />
            <div className="sb-cat-hero-scrim" aria-hidden="true" />
          </div>

          <div className="sb-container sb-cat-hero-inner">
            <Link href="/" className="sb-back-home-link">
              ← Back to Homepage
            </Link>
            <div className="sb-cat-title-row">
              <span className="sb-cat-badge-icon">
                <CategoryIcon
                  iconKey={category.icon_key || toSlug(category.name)}
                  className="sb-collection-svg"
                />
              </span>
              <div>
                <small className="sb-cat-eyebrow">SURYA BOUTIQUE COLLECTION</small>
                <h1>{category.name}</h1>
              </div>
            </div>
          </div>
        </section>

        {/* Search, Sort & Pinterest-style Masonry Gallery */}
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
                  placeholder="Search by code or name..."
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
                  <option value="code">Design Code</option>
                </select>
              </div>
            </div>

            {filtered.length > 0 ? (
              <div className="sb-pin-masonry" aria-label={`${category.name} embroidery gallery`}>
                {filtered.map((item) => {
                  const code = formatDesignCode(item);
                  const coverSrc = item.thumbnail || item.image;
                  return (
                    <Link
                      key={item.id}
                      href={`/design/${encodeURIComponent(code)}`}
                      className="sb-pin-card"
                      onClick={rememberScroll}
                      aria-label={`View design ${code}`}
                    >
                      <div className="sb-pin-photo">
                        <img src={coverSrc} alt={`${item.title || code} (${code})`} loading="lazy" />
                      </div>
                      <div className="sb-pin-code">{code}</div>
                    </Link>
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
                  Contact us on WhatsApp to request custom {category.name.toLowerCase()} patterns
                  tailored for your occasion.
                </p>
                <div className="sb-empty-actions">
                  {query && (
                    <button
                      type="button"
                      className="sb-outline-maroon-btn"
                      onClick={() => setQuery('')}
                    >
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
    </div>
  );
}
