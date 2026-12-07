'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  formatDesignCode,
  toSlug,
} from '../lib/defaults';
import { getCategoryDisplayName, getDesignDisplayTitle } from '../lib/i18n';
import { useLanguage } from './LanguageProvider';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import {
  LotusDividerOrnament,
  SearchMagnifierIcon,
  SlidersFilterIcon,
} from './Ornaments';

export function CategoryGalleryClient({
  category,
  designs = [],
  categories = DEFAULT_CATEGORIES,
  settings = DEFAULT_SETTINGS,
}) {
  const pathname = usePathname();
  const { lang, t } = useLanguage();

  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('latest');
  const [draftSort, setDraftSort] = useState('latest');
  const [filterOpen, setFilterOpen] = useState(false);

  const filterWrapRef = useRef(null);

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

  // Close anchored desktop/tablet popover when clicking outside
  useEffect(() => {
    if (!filterOpen) return;
    function onDocClick(e) {
      if (filterWrapRef.current && !filterWrapRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    }
    function onEsc(e) {
      if (e.key === 'Escape') setFilterOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [filterOpen]);

  function rememberScroll() {
    if (typeof window === 'undefined') return;
    sessionStorage.setItem(`sb_scroll_${pathname}`, String(window.scrollY));
  }

  function openFilterPanel() {
    setDraftSort(sortOrder);
    setFilterOpen((prev) => !prev);
  }

  function applyFilter() {
    setSortOrder(draftSort);
    setFilterOpen(false);
  }

  function resetFilter() {
    setDraftSort('latest');
    setSortOrder('latest');
    setFilterOpen(false);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = designs.filter((d) => {
      if (!q) return true;
      const code = formatDesignCode(d).toLowerCase();
      return `${d.title || ''} ${d.title_te || ''} ${code}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortOrder === 'oldest') {
        return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
      }
      if (sortOrder === 'name_asc') {
        return getDesignDisplayTitle(a, lang).localeCompare(getDesignDisplayTitle(b, lang));
      }
      if (sortOrder === 'name_desc') {
        return getDesignDisplayTitle(b, lang).localeCompare(getDesignDisplayTitle(a, lang));
      }
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
  }, [designs, query, sortOrder, lang]);

  if (!category) {
    return (
      <div className="sb-page-shell">
        <SiteHeader categories={visibleCategories} settings={settings} />
        <main className="sb-main sb-container sb-cat-notfound">
          <div className="sb-empty-card">
            <h1>{t.collectionNotFoundTitle}</h1>
            <p className="sb-empty-sub">{t.collectionNotFoundSub}</p>
            <Link href="/" className="sb-gold-cta">
              {t.backToCollections}
            </Link>
          </div>
        </main>
        <SiteFooter settings={settings} categories={visibleCategories} />
      </div>
    );
  }

  const categoryName = getCategoryDisplayName(category, lang);

  const sortOptions = [
    { value: 'latest', label: t.sortLatest },
    { value: 'oldest', label: t.sortOldest },
    { value: 'name_asc', label: t.sortNameAsc },
    { value: 'name_desc', label: t.sortNameDesc },
  ];

  return (
    <div className="sb-page-shell">
      <SiteHeader categories={visibleCategories} settings={settings} />

      <main className="sb-main sb-cat-page-main">
        <section className="sb-cat-content-section">
          <div className="sb-cat-container">
            {/* Centered Category Heading + Design Count */}
            <div className="sb-cat-head-block">
              <div className="sb-ornamental-heading sb-cat-heading-tight">
                <LotusDividerOrnament side="left" className="sb-heading-ornament" />
                <h1>{categoryName}</h1>
                <LotusDividerOrnament side="right" className="sb-heading-ornament" />
              </div>
              <p className="sb-cat-count">{t.designsAvailable(filtered.length)}</p>
            </div>

            {/* Single-Row Search Bar & Filter Sliders Icon */}
            <div className="sb-search-filter-row" ref={filterWrapRef}>
              <div className="sb-search-field-wrap">
                <SearchMagnifierIcon className="sb-search-icon" />
                <input
                  type="search"
                  className="sb-search-bar-input"
                  placeholder={t.searchPlaceholder}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label={t.searchPlaceholder}
                />
                {query && (
                  <button
                    type="button"
                    className="sb-search-clear-btn"
                    onClick={() => setQuery('')}
                    aria-label={t.clearSearch}
                  >
                    ×
                  </button>
                )}
              </div>

              <button
                type="button"
                className={`sb-filter-icon-btn ${sortOrder !== 'latest' ? 'has-active-sort' : ''}`}
                onClick={openFilterPanel}
                aria-label={t.filterAria}
                aria-expanded={filterOpen}
              >
                <SlidersFilterIcon className="sb-filter-sliders-svg" />
              </button>

              {/* Anchored Popover (Tablet/Desktop) & Bottom Sheet (Mobile) */}
              {filterOpen && (
                <>
                  <div
                    className="sb-filter-backdrop"
                    onClick={() => setFilterOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    className="sb-filter-panel"
                    role="dialog"
                    aria-label={t.sortTitle}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="sb-filter-panel-head">
                      <h3>{t.sortTitle}</h3>
                      <button
                        type="button"
                        className="sb-filter-close-x"
                        onClick={() => setFilterOpen(false)}
                        aria-label={t.closeViewer}
                      >
                        ×
                      </button>
                    </div>

                    <div className="sb-filter-options">
                      {sortOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className={`sb-filter-opt-btn ${draftSort === opt.value ? 'is-selected' : ''}`}
                          onClick={() => setDraftSort(opt.value)}
                        >
                          <span>{opt.label}</span>
                          <span className="sb-filter-radio-dot" aria-hidden="true">
                            {draftSort === opt.value ? '●' : '○'}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="sb-filter-actions">
                      <button type="button" className="sb-filter-reset-btn" onClick={resetFilter}>
                        {t.resetFilter}
                      </button>
                      <button type="button" className="sb-filter-apply-btn" onClick={applyFilter}>
                        {t.applyFilter}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Compact Pinterest Masonry Gallery */}
            {filtered.length > 0 ? (
              <div className="sb-pin-masonry" aria-label={`${categoryName} gallery`}>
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
                        <img
                          src={coverSrc}
                          alt={`${getDesignDisplayTitle(item, lang) || code} (${code})`}
                          loading="lazy"
                        />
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
                    ? t.emptySearchTitle(query, categoryName)
                    : t.emptyCategoryTitle(categoryName)}
                </p>
                <p className="sb-empty-sub">{t.emptyCategorySub}</p>
                <div className="sb-empty-actions">
                  {query && (
                    <button
                      type="button"
                      className="sb-outline-maroon-btn"
                      onClick={() => setQuery('')}
                    >
                      {t.clearSearch}
                    </button>
                  )}
                  <Link href="/" className="sb-gold-cta">
                    {t.exploreOtherCollections}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} categories={visibleCategories} />
    </div>
  );
}
