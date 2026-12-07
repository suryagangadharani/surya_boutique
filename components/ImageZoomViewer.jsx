'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from './LanguageProvider';

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function getTouchDistance(t1, t2) {
  const dx = t1.clientX - t2.clientX;
  const dy = t1.clientY - t2.clientY;
  return Math.hypot(dx, dy);
}

export function ImageZoomViewer({
  images = [],
  initialIndex = 0,
  title = 'Design Preview',
  isOpen = false,
  onClose,
}) {
  const { t } = useLanguage();
  const [index, setIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef(null);
  const stageRef = useRef(null);

  // Interaction refs
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const touchRef = useRef({
    mode: null, // 'pan' | 'pinch' | 'swipe'
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    pinchStartDist: 0,
    pinchStartScale: 1,
    lastTapAt: 0,
  });

  const total = images.length;
  const activeImage = images[index] || images[0];

  const resetZoom = useCallback(() => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    setIndex((prev) => (prev - 1 + total) % total);
    resetZoom();
  }, [total, resetZoom]);

  const goNext = useCallback(() => {
    if (total <= 1) return;
    setIndex((prev) => (prev + 1) % total);
    resetZoom();
  }, [total, resetZoom]);

  const applyZoom = useCallback((nextScale) => {
    const clamped = clamp(Number(nextScale.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
    setScale(clamped);
    if (clamped <= 1.02) {
      setScale(1);
      setPan({ x: 0, y: 0 });
    }
  }, []);

  const clampPan = useCallback(
    (nx, ny, targetScale = scale) => {
      const stage = stageRef.current;
      if (!stage || targetScale <= 1) return { x: 0, y: 0 };
      const maxX = ((targetScale - 1) * stage.clientWidth) / 2;
      const maxY = ((targetScale - 1) * stage.clientHeight) / 2;
      return {
        x: clamp(nx, -maxX, maxX),
        y: clamp(ny, -maxY, maxY),
      };
    },
    [scale]
  );

  // Sync initial index when opening
  useEffect(() => {
    if (!isOpen) return;
    setIndex(clamp(initialIndex, 0, Math.max(0, total - 1)));
    resetZoom();
  }, [isOpen, initialIndex, total, resetZoom]);

  // Lock body scrolling while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Track browser fullscreen state
  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleClose = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
    }
    onClose?.();
  }, [onClose]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback: viewer is already full-viewport fixed overlay
    }
  }, []);

  // Keyboard navigation & zoom shortcuts
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        applyZoom(scale + 0.5);
      } else if (e.key === '-') {
        e.preventDefault();
        applyZoom(scale - 0.5);
      } else if (e.key === '0') {
        e.preventDefault();
        resetZoom();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose, goPrev, goNext, applyZoom, scale, resetZoom]);

  if (!isOpen || !activeImage) return null;

  function handleWheel(e) {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    applyZoom(scale + delta);
  }

  function handleDoubleClick() {
    if (scale > 1.1) {
      resetZoom();
    } else {
      applyZoom(2.5);
    }
  }

  function handleMouseDown(e) {
    if (scale <= 1 || e.button !== 0) return;
    e.preventDefault();
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  }

  function handleMouseMove(e) {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan(clampPan(dragRef.current.origX + dx, dragRef.current.origY + dy));
  }

  function handleMouseUp() {
    dragRef.current.active = false;
  }

  function handleTouchStart(e) {
    if (e.touches.length === 2) {
      touchRef.current.mode = 'pinch';
      touchRef.current.pinchStartDist = getTouchDistance(e.touches[0], e.touches[1]);
      touchRef.current.pinchStartScale = scale;
      return;
    }

    if (e.touches.length === 1) {
      const now = Date.now();
      const t = e.touches[0];
      if (now - touchRef.current.lastTapAt < 280) {
        // Double tap zoom toggle
        if (scale > 1.1) resetZoom();
        else applyZoom(2.5);
        touchRef.current.lastTapAt = 0;
        touchRef.current.mode = null;
        return;
      }
      touchRef.current.lastTapAt = now;
      touchRef.current.startX = t.clientX;
      touchRef.current.startY = t.clientY;
      touchRef.current.origPanX = pan.x;
      touchRef.current.origPanY = pan.y;
      touchRef.current.mode = scale > 1.05 ? 'pan' : 'swipe';
    }
  }

  function handleTouchMove(e) {
    if (e.touches.length === 2 && touchRef.current.mode === 'pinch') {
      e.preventDefault();
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      const ratio = dist / (touchRef.current.pinchStartDist || 1);
      applyZoom(touchRef.current.pinchStartScale * ratio);
      return;
    }

    if (e.touches.length === 1 && touchRef.current.mode === 'pan' && scale > 1.05) {
      e.preventDefault();
      const t = e.touches[0];
      const dx = t.clientX - touchRef.current.startX;
      const dy = t.clientY - touchRef.current.startY;
      setPan(clampPan(touchRef.current.origPanX + dx, touchRef.current.origPanY + dy));
    }
  }

  function handleTouchEnd(e) {
    if (touchRef.current.mode === 'swipe' && scale <= 1.05 && e.changedTouches.length === 1) {
      const dx = e.changedTouches[0].clientX - touchRef.current.startX;
      const dy = e.changedTouches[0].clientY - touchRef.current.startY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) goNext();
        else goPrev();
      }
    }
    if (e.touches.length === 0) {
      touchRef.current.mode = null;
    }
  }

  return (
    <div
      ref={containerRef}
      className="sb-zoom-viewer"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} full-screen zoom viewer`}
    >
      {/* Top Toolbar */}
      <div className="sb-zoom-topbar">
        <div className="sb-zoom-counter">
          <span>
            {index + 1} / {total}
          </span>
          <small>{title}</small>
        </div>

        <div className="sb-zoom-controls">
          <button
            type="button"
            className="sb-zoom-ctrl-btn"
            onClick={() => applyZoom(scale - 0.5)}
            disabled={scale <= MIN_ZOOM}
            aria-label={t.zoomOut}
            title={`${t.zoomOut} (-)`}
          >
            −
          </button>
          <span className="sb-zoom-level">{scale.toFixed(1)}×</span>
          <button
            type="button"
            className="sb-zoom-ctrl-btn"
            onClick={() => applyZoom(scale + 0.5)}
            disabled={scale >= MAX_ZOOM}
            aria-label={t.zoomIn}
            title={`${t.zoomIn} (+)`}
          >
            +
          </button>
          <button
            type="button"
            className="sb-zoom-ctrl-btn sb-zoom-ctrl-text"
            onClick={resetZoom}
            disabled={scale === 1 && pan.x === 0 && pan.y === 0}
            aria-label={t.resetZoom}
            title={`${t.resetZoom} (0)`}
          >
            {t.resetZoom}
          </button>
          <button
            type="button"
            className="sb-zoom-ctrl-btn"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
            title={isFullscreen ? t.exitFullscreen : t.fullscreen}
          >
            {isFullscreen ? '⤢' : '⛶'}
          </button>
          <button
            type="button"
            className="sb-zoom-ctrl-btn sb-zoom-close-btn"
            onClick={handleClose}
            aria-label={t.closeViewer}
            title={`${t.closeViewer} (Esc)`}
          >
            ×
          </button>
        </div>
      </div>

      {/* Main Zoomable Stage */}
      <div
        ref={stageRef}
        className={`sb-zoom-stage ${scale > 1 ? 'is-zoomed' : ''}`}
        onWheel={handleWheel}
        onDoubleClick={handleDoubleClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {total > 1 && (
          <button
            type="button"
            className="sb-zoom-nav sb-zoom-prev"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous image"
          >
            ‹
          </button>
        )}

        <img
          src={activeImage.image_url || activeImage.image}
          alt={`${title} — photo ${index + 1}`}
          draggable={false}
          className="sb-zoom-img"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
          }}
        />

        {total > 1 && (
          <button
            type="button"
            className="sb-zoom-nav sb-zoom-next"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next image"
          >
            ›
          </button>
        )}
      </div>

      {/* Bottom Hint & Mini Thumbnails if > 1 image */}
      <div className="sb-zoom-footer">
        {total > 1 && (
          <div className="sb-zoom-thumbs">
            {images.map((img, i) => (
              <button
                key={img.id || i}
                type="button"
                className={`sb-zoom-thumb-btn ${i === index ? 'is-active' : ''}`}
                onClick={() => {
                  setIndex(i);
                  resetZoom();
                }}
                aria-label={`View photo ${i + 1}`}
              >
                <img src={img.thumbnail_url || img.image_url} alt="" />
              </button>
            ))}
          </div>
        )}
        <p className="sb-zoom-hint-text">{t.zoomHint}</p>
      </div>
    </div>
  );
}
