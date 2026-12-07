'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SuryaLogo } from './SuryaLogo';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  formatDesignCode,
} from '../lib/defaults';
import { prepareUploadImage } from '../lib/imageClient';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'upload', label: 'Upload Designs' },
  { id: 'designs', label: 'Manage Designs' },
  { id: 'categories', label: 'Manage Categories' },
  { id: 'banners', label: 'Homepage Banners' },
  { id: 'featured', label: 'Featured Designs' },
  { id: 'settings', label: 'Website Settings' },
];

export function AdminDashboardClient() {
  const router = useRouter();
  const [tab, setTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const [designs, setDesigns] = useState([]);
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS });
  const [stats, setStats] = useState({
    totalDesigns: 0,
    maggamCount: 0,
    computerCount: 0,
    dressesCount: 0,
    blousesCount: 0,
    publishedCount: 0,
    hiddenCount: 0,
    featuredCount: 0,
    totalCategories: 0,
  });
  const [storageConfigured, setStorageConfigured] = useState(true);
  const [maxImagesPerDesign, setMaxImagesPerDesign] = useState(15);

  // Upload Designs state (multi-image for a single design)
  const [selectedCategory, setSelectedCategory] = useState('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadTitleTe, setUploadTitleTe] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadDescTe, setUploadDescTe] = useState('');
  const [uploadPrice, setUploadPrice] = useState('');
  const [uploadFeatured, setUploadFeatured] = useState(false);
  const [uploadPublished, setUploadPublished] = useState(true);
  const [queuedFiles, setQueuedFiles] = useState([]); // { id, rawFile, previewUrl, signature, status, progressText }
  const [coverQueueId, setCoverQueueId] = useState('');
  const [dragQueueIdx, setDragQueueIdx] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const fileInputRef = useRef(null);
  const addMoreInputRef = useRef(null);
  const replaceQueueInputRef = useRef(null);
  const replaceQueueIdRef = useRef(null);

  // Quick Add Category inside Upload tab
  const [showQuickCat, setShowQuickCat] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');
  const [quickCatNameTe, setQuickCatNameTe] = useState('');
  const [quickCatPrefix, setQuickCatPrefix] = useState('');
  const [quickCatFile, setQuickCatFile] = useState(null);

  // Manage Designs state
  const [designFilterCat, setDesignFilterCat] = useState('ALL');
  const [designSearch, setDesignSearch] = useState('');
  const [editingDesign, setEditingDesign] = useState(null);
  const [editBusyImageId, setEditBusyImageId] = useState('');
  const [editDragIdx, setEditDragIdx] = useState(null);
  const [editAddProgress, setEditAddProgress] = useState('');
  const editAddInputRef = useRef(null);
  const editReplaceInputRef = useRef(null);
  const editReplaceTargetIdRef = useRef(null);
  const [confirmDeleteDesign, setConfirmDeleteDesign] = useState(null);

  // Manage Categories state
  const [newCatName, setNewCatName] = useState('');
  const [newCatNameTe, setNewCatNameTe] = useState('');
  const [newCatPrefix, setNewCatPrefix] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('maggam');
  const [newCatFile, setNewCatFile] = useState(null);
  const [editingCat, setEditingCat] = useState(null);
  const [editCatFile, setEditCatFile] = useState(null);

  // Banners state
  const [newBanner, setNewBanner] = useState({
    eyebrow: 'CUSTOM BLOUSE DESIGNS',
    title_gold: '',
    title_ivory: '',
    telugu_text: '',
    cta_text: 'ఇప్పుడే సంప్రదించండి',
    active: true,
  });
  const [newBannerFile, setNewBannerFile] = useState(null);
  const [editingBanner, setEditingBanner] = useState(null);
  const [editBannerFile, setEditBannerFile] = useState(null);

  const showToast = useCallback((type, text) => {
    setNotice({ type, text });
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin', { cache: 'no-store' });
      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 503) {
          setCategories(DEFAULT_CATEGORIES.map((c) => ({ ...c, design_count: 0 })));
          setBanners(DEFAULT_BANNERS);
          setSelectedCategory((prev) => prev || DEFAULT_CATEGORIES[0].name);
          setStorageConfigured(true);
        }
        throw new Error(data.error || 'Failed to load dashboard');
      }

      setDesigns(data.designs || []);
      setCategories(data.categories || []);
      setBanners(data.banners || []);
      setSettings(data.settings || { ...DEFAULT_SETTINGS });
      if (data.stats) setStats(data.stats);
      setStorageConfigured(data.storageConfigured !== false);
      if (data.maxImagesPerDesign) setMaxImagesPerDesign(data.maxImagesPerDesign);
      setSelectedCategory((prev) => {
        if (prev && (data.categories || []).some((c) => c.name === prev)) return prev;
        return data.categories?.[0]?.name || 'Maggam Designs';
      });
    } catch (err) {
      showToast('error', err.message || 'Unable to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [router, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Clean up preview object URLs on unmount
  useEffect(() => {
    return () => {
      queuedFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl));
    };
  }, [queuedFiles]);

  async function apiCall(url, method, payload) {
    setBusy(true);
    setNotice({ type: '', text: '' });
    try {
      const isForm = payload instanceof FormData;
      const res = await fetch(url, {
        method,
        body: isForm ? payload : JSON.stringify(payload),
        headers: isForm ? undefined : { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (res.status === 401) {
        router.replace('/admin/login');
        return null;
      }
      if (!res.ok) throw new Error(data.error || 'Request failed');
      return data;
    } catch (err) {
      showToast('error', err.message || 'Operation failed');
      return null;
    } finally {
      setBusy(false);
    }
  }

  function getFileSignature(file) {
    return `${file.name}::${file.size}::${file.lastModified}`;
  }

  function validateClientImage(file) {
    const allowedExt = /\.(jpe?g|png|webp|avif|heic|heif)$/i;
    const allowedMime = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/avif',
      'image/heic',
      'image/heif',
    ];
    if (!allowedMime.includes(String(file.type || '').toLowerCase()) && !allowedExt.test(file.name || '')) {
      return `Unsupported format for "${file.name}". Please use JPG, JPEG, PNG, or WebP.`;
    }
    if (file.size > 10 * 1024 * 1024) {
      return `"${file.name}" exceeds 10 MB limit.`;
    }
    return '';
  }

  function addFilesToQueue(fileList) {
    const incoming = Array.from(fileList || []).filter((f) => f && f.size > 0);
    if (!incoming.length) return;

    const existingSigs = new Set(queuedFiles.map((q) => q.signature));
    const skippedDuplicates = [];
    const invalidErrors = [];
    const accepted = [];

    for (const file of incoming) {
      const err = validateClientImage(file);
      if (err) {
        invalidErrors.push(err);
        continue;
      }
      const sig = getFileSignature(file);
      if (existingSigs.has(sig)) {
        skippedDuplicates.push(file.name);
        continue;
      }
      existingSigs.add(sig);
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${accepted.length}`,
        rawFile: file,
        previewUrl: URL.createObjectURL(file),
        signature: sig,
        status: 'ready',
        progressText: 'Ready',
      });
    }

    setQueuedFiles((prev) => {
      const combined = [...prev, ...accepted];
      if (combined.length > maxImagesPerDesign) {
        const overflow = combined.slice(maxImagesPerDesign);
        overflow.forEach((f) => URL.revokeObjectURL(f.previewUrl));
        showToast('error', `Maximum ${maxImagesPerDesign} photographs allowed per design.`);
        const trimmed = combined.slice(0, maxImagesPerDesign);
        if (!coverQueueId && trimmed[0]) setCoverQueueId(trimmed[0].id);
        return trimmed;
      }
      if ((!coverQueueId || !combined.some((x) => x.id === coverQueueId)) && combined[0]) {
        setCoverQueueId(combined[0].id);
      }
      return combined;
    });

    if (invalidErrors.length) {
      showToast('error', invalidErrors[0]);
    } else if (skippedDuplicates.length) {
      showToast('error', `Skipped duplicate photograph(s): ${skippedDuplicates.join(', ')}`);
    }
  }

  function removeQueuedFile(id) {
    setQueuedFiles((prev) => {
      const item = prev.find((x) => x.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      const next = prev.filter((x) => x.id !== id);
      if (coverQueueId === id) {
        setCoverQueueId(next[0]?.id || '');
      }
      return next;
    });
  }

  function moveQueuedFile(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= queuedFiles.length || fromIdx === toIdx) return;
    setQueuedFiles((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  }

  function replaceQueuedFile(id, newFile) {
    if (!newFile) return;
    const err = validateClientImage(newFile);
    if (err) {
      showToast('error', err);
      return;
    }
    const sig = getFileSignature(newFile);
    if (queuedFiles.some((q) => q.id !== id && q.signature === sig)) {
      showToast('error', `"${newFile.name}" is already in this design.`);
      return;
    }
    setQueuedFiles((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        URL.revokeObjectURL(q.previewUrl);
        return {
          ...q,
          rawFile: newFile,
          previewUrl: URL.createObjectURL(newFile),
          signature: sig,
          status: 'ready',
          progressText: 'Ready',
        };
      })
    );
  }

  function updateQueueStatus(id, status, progressText) {
    setQueuedFiles((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status, progressText } : q))
    );
  }

  async function handleUploadSubmit(e) {
    e.preventDefault();
    if (!selectedCategory) {
      showToast('error', 'Please select a category card first.');
      return;
    }
    if (!uploadTitle.trim()) {
      showToast('error', 'Please enter a design name.');
      return;
    }
    if (!queuedFiles.length) {
      showToast('error', 'Please add at least one photograph before saving or publishing.');
      return;
    }

    setBusy(true);
    setNotice({ type: '', text: '' });
    let createdDesign = null;
    const uploadedImageIdsByQueueId = new Map();

    try {
      const total = queuedFiles.length;
      const first = queuedFiles[0];

      updateQueueStatus(first.id, 'uploading', 'Processing 1/' + total + '...');
      setUploadProgress(`Preparing & uploading photograph 1 of ${total} (${first.rawFile.name})...`);
      const firstProcessed = await prepareUploadImage(first.rawFile);

      const fd = new FormData();
      fd.append('title', uploadTitle.trim());
      fd.append('title_te', uploadTitleTe.trim());
      fd.append('category', selectedCategory);
      fd.append('description', uploadDesc.trim());
      fd.append('description_te', uploadDescTe.trim());
      fd.append('price', uploadPrice.trim());
      fd.append('featured', uploadFeatured ? 'true' : 'false');
      fd.append('published', uploadPublished ? 'true' : 'false');
      fd.append('image', firstProcessed);

      const firstRes = await fetch('/api/admin', { method: 'POST', body: fd });
      const firstData = await firstRes.json();
      if (!firstRes.ok) throw new Error(firstData.error || `Failed uploading ${first.rawFile.name}`);

      createdDesign = firstData.design;
      if (createdDesign?.images?.[0]?.id) {
        uploadedImageIdsByQueueId.set(first.id, createdDesign.images[0].id);
      }
      updateQueueStatus(first.id, 'done', 'Uploaded ✓');

      // Upload remaining photographs individually with per-image progress
      for (let i = 1; i < queuedFiles.length; i += 1) {
        const item = queuedFiles[i];
        updateQueueStatus(item.id, 'uploading', `Processing ${i + 1}/${total}...`);
        setUploadProgress(`Preparing & uploading photograph ${i + 1} of ${total} (${item.rawFile.name})...`);

        const processed = await prepareUploadImage(item.rawFile);
        updateQueueStatus(item.id, 'uploading', `Uploading ${i + 1}/${total}...`);

        const imgFd = new FormData();
        imgFd.append('designId', createdDesign.id);
        imgFd.append('image', processed);
        if (item.id === coverQueueId) {
          imgFd.append('makeCover', 'true');
        }

        const res = await fetch('/api/admin/design-images', { method: 'POST', body: imgFd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Failed uploading ${item.rawFile.name}`);

        const addedId = data.addedImages?.[0]?.imgId;
        if (addedId) {
          uploadedImageIdsByQueueId.set(item.id, addedId);
        }
        updateQueueStatus(item.id, 'done', 'Uploaded ✓');
      }

      // Sync exact display order if multiple images
      if (createdDesign && queuedFiles.length > 1) {
        const orderedIds = queuedFiles
          .map((q) => uploadedImageIdsByQueueId.get(q.id))
          .filter(Boolean);
        if (orderedIds.length === queuedFiles.length) {
          await fetch('/api/admin/design-images', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'reorder',
              designId: createdDesign.id,
              orderedIds,
            }),
          });
        }
      }

      queuedFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl));
      setQueuedFiles([]);
      setCoverQueueId('');
      setUploadTitle('');
      setUploadTitleTe('');
      setUploadDesc('');
      setUploadDescTe('');
      setUploadPrice('');
      setUploadFeatured(false);
      setUploadProgress('');
      showToast(
        'success',
        `Design "${createdDesign.title}" (${createdDesign.design_code}) saved with ${total} photograph(s) in "${selectedCategory}".`
      );
      await loadData();
    } catch (err) {
      showToast('error', err.message || 'Upload failed');
      setUploadProgress('');
      if (createdDesign) await loadData();
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickAddCategory(e) {
    e.preventDefault();
    if (!quickCatName.trim()) return;
    const fd = new FormData();
    fd.append('name', quickCatName.trim());
    fd.append('name_te', quickCatNameTe.trim());
    fd.append('code_prefix', quickCatPrefix.trim().toUpperCase());
    fd.append('icon_key', 'maggam');
    fd.append('visible', 'true');
    if (quickCatFile) {
      const processed = await prepareUploadImage(quickCatFile);
      fd.append('cover_image', processed);
    }
    const res = await apiCall('/api/admin/categories', 'POST', fd);
    if (res?.category) {
      setSelectedCategory(res.category.name);
      setQuickCatName('');
      setQuickCatNameTe('');
      setQuickCatPrefix('');
      setQuickCatFile(null);
      setShowQuickCat(false);
      showToast('success', `Category "${res.category.name}" (SB-${res.category.code_prefix}...) created and selected.`);
      await loadData();
    }
  }

  async function handleSaveDesignEdit(e) {
    e.preventDefault();
    if (!editingDesign) return;
    if (editingDesign.published && (!editingDesign.images || editingDesign.images.length === 0)) {
      showToast('error', 'At least one photograph is required before publishing.');
      return;
    }
    const res = await apiCall('/api/admin', 'PATCH', {
      id: editingDesign.id,
      title: editingDesign.title,
      title_te: editingDesign.title_te || '',
      category: editingDesign.category,
      description: editingDesign.description || '',
      description_te: editingDesign.description_te || '',
      price: editingDesign.price || '',
      featured: Boolean(editingDesign.featured),
      published: Boolean(editingDesign.published),
    });
    if (res) {
      setEditingDesign(null);
      showToast('success', 'Design details updated.');
      await loadData();
    }
  }

  function syncEditedDesignInState(updatedDesign) {
    if (!updatedDesign) return;
    setEditingDesign(updatedDesign);
    setDesigns((prev) => prev.map((d) => (d.id === updatedDesign.id ? updatedDesign : d)));
  }

  async function handleEditSetCover(imageId) {
    if (!editingDesign) return;
    setEditBusyImageId(imageId);
    const res = await apiCall('/api/admin/design-images', 'PATCH', {
      action: 'set_cover',
      designId: editingDesign.id,
      imageId,
    });
    setEditBusyImageId('');
    if (res?.design) {
      syncEditedDesignInState(res.design);
      showToast('success', 'Cover photograph updated.');
    }
  }

  async function handleEditReorder(fromIdx, toIdx) {
    if (!editingDesign?.images?.length) return;
    const imgs = [...editingDesign.images];
    if (toIdx < 0 || toIdx >= imgs.length || fromIdx === toIdx) return;
    const [moved] = imgs.splice(fromIdx, 1);
    imgs.splice(toIdx, 0, moved);
    setEditingDesign({ ...editingDesign, images: imgs });

    const res = await apiCall('/api/admin/design-images', 'PATCH', {
      action: 'reorder',
      designId: editingDesign.id,
      orderedIds: imgs.map((i) => i.id),
    });
    if (res?.design) {
      syncEditedDesignInState(res.design);
    }
  }

  async function handleEditReplacePhoto(imageId, file) {
    if (!editingDesign || !file) return;
    const err = validateClientImage(file);
    if (err) {
      showToast('error', err);
      return;
    }
    setEditBusyImageId(imageId);
    try {
      const processed = await prepareUploadImage(file);
      const fd = new FormData();
      fd.append('designId', editingDesign.id);
      fd.append('imageId', imageId);
      fd.append('image', processed);
      const res = await apiCall('/api/admin/design-images', 'PATCH', fd);
      if (res?.design) {
        syncEditedDesignInState(res.design);
        showToast('success', 'Photograph replaced.');
      }
    } finally {
      setEditBusyImageId('');
    }
  }

  async function handleEditRemovePhoto(imageId) {
    if (!editingDesign) return;
    if ((editingDesign.images?.length || 0) <= 1) {
      showToast('error', 'A design must keep at least one photograph.');
      return;
    }
    setEditBusyImageId(imageId);
    const res = await apiCall('/api/admin/design-images', 'DELETE', {
      designId: editingDesign.id,
      imageId,
    });
    setEditBusyImageId('');
    if (res?.design) {
      syncEditedDesignInState(res.design);
      showToast('success', 'Photograph removed.');
    }
  }

  async function handleEditAddPhotos(fileList) {
    if (!editingDesign) return;
    const incoming = Array.from(fileList || []).filter((f) => f && f.size > 0);
    if (!incoming.length) return;

    const currentCount = editingDesign.images?.length || 0;
    if (currentCount + incoming.length > maxImagesPerDesign) {
      showToast(
        'error',
        `You can upload at most ${maxImagesPerDesign} photographs per design (${maxImagesPerDesign - currentCount} slot(s) left).`
      );
      return;
    }

    setBusy(true);
    let latestDesign = editingDesign;
    try {
      for (let i = 0; i < incoming.length; i += 1) {
        const file = incoming[i];
        const err = validateClientImage(file);
        if (err) {
          showToast('error', err);
          continue;
        }
        setEditAddProgress(`Processing & uploading ${i + 1} of ${incoming.length} (${file.name})...`);
        const processed = await prepareUploadImage(file);
        const fd = new FormData();
        fd.append('designId', editingDesign.id);
        fd.append('image', processed);
        const res = await fetch('/api/admin/design-images', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Failed uploading ${file.name}`);
        if (data.design) {
          latestDesign = data.design;
          syncEditedDesignInState(data.design);
        }
      }
      setEditAddProgress('');
      showToast('success', `Added ${incoming.length} photograph(s) to "${latestDesign.title}".`);
    } catch (err) {
      setEditAddProgress('');
      showToast('error', err.message || 'Failed adding photographs');
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickToggleDesign(design, field) {
    const res = await apiCall('/api/admin', 'PATCH', {
      ...design,
      [field]: !design[field],
    });
    if (res) {
      await loadData();
    }
  }

  async function handleDeleteDesign(id) {
    const res = await apiCall('/api/admin', 'DELETE', { id });
    if (res) {
      setConfirmDeleteDesign(null);
      showToast('success', 'Design and image removed permanently.');
      await loadData();
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const fd = new FormData();
    fd.append('name', newCatName.trim());
    fd.append('name_te', newCatNameTe.trim());
    fd.append('code_prefix', newCatPrefix.trim().toUpperCase());
    fd.append('icon_key', newCatIcon);
    fd.append('visible', 'true');
    if (newCatFile) {
      const processed = await prepareUploadImage(newCatFile);
      fd.append('cover_image', processed);
    }
    const res = await apiCall('/api/admin/categories', 'POST', fd);
    if (res) {
      setNewCatName('');
      setNewCatNameTe('');
      setNewCatPrefix('');
      setNewCatFile(null);
      showToast('success', `Category "${res.category.name}" (Prefix: ${res.category.code_prefix}) added.`);
      await loadData();
    }
  }

  async function handleSaveCategoryEdit(e) {
    e.preventDefault();
    if (!editingCat) return;
    const fd = new FormData();
    fd.append('id', editingCat.id);
    fd.append('name', editingCat.name);
    fd.append('name_te', editingCat.name_te || '');
    fd.append('code_prefix', (editingCat.code_prefix || '').toUpperCase());
    fd.append('icon_key', editingCat.icon_key || 'maggam');
    fd.append('visible', editingCat.visible ? 'true' : 'false');
    if (editCatFile) {
      const processed = await prepareUploadImage(editCatFile);
      fd.append('cover_image', processed);
    }
    const res = await apiCall('/api/admin/categories', 'PATCH', fd);
    if (res) {
      setEditingCat(null);
      setEditCatFile(null);
      showToast('success', 'Category updated.');
      await loadData();
    }
  }

  async function moveCategory(idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    const reordered = [...categories];
    const [item] = reordered.splice(idx, 1);
    reordered.splice(target, 0, item);
    setCategories(reordered);
    await apiCall('/api/admin/categories', 'PATCH', {
      action: 'reorder',
      orderedIds: reordered.map((c) => c.id),
    });
    await loadData();
  }

  async function handleDeleteCategory(cat) {
    if (!window.confirm(`Delete empty category "${cat.name}"?`)) return;
    const res = await apiCall('/api/admin/categories', 'DELETE', { id: cat.id });
    if (res) {
      showToast('success', `Category "${cat.name}" deleted.`);
      await loadData();
    }
  }

  async function handleCreateBanner(e) {
    e.preventDefault();
    if (!newBanner.title_gold.trim()) return;
    const fd = new FormData();
    Object.entries(newBanner).forEach(([k, v]) => fd.append(k, String(v)));
    if (newBannerFile) {
      const processed = await prepareUploadImage(newBannerFile);
      fd.append('image', processed);
    }
    const res = await apiCall('/api/admin/banners', 'POST', fd);
    if (res) {
      setNewBanner({
        eyebrow: 'CUSTOM BLOUSE DESIGNS',
        title_gold: '',
        title_ivory: '',
        telugu_text: '',
        cta_text: 'ఇప్పుడే సంప్రదించండి',
        active: true,
      });
      setNewBannerFile(null);
      showToast('success', 'New homepage banner added.');
      await loadData();
    }
  }

  async function handleSaveBannerEdit(e) {
    e.preventDefault();
    if (!editingBanner) return;
    const fd = new FormData();
    fd.append('id', editingBanner.id);
    fd.append('eyebrow', editingBanner.eyebrow || '');
    fd.append('title_gold', editingBanner.title_gold || '');
    fd.append('title_ivory', editingBanner.title_ivory || '');
    fd.append('telugu_text', editingBanner.telugu_text || '');
    fd.append('cta_text', editingBanner.cta_text || '');
    fd.append('active', editingBanner.active ? 'true' : 'false');
    if (editBannerFile) {
      const processed = await prepareUploadImage(editBannerFile);
      fd.append('image', processed);
    }
    const res = await apiCall('/api/admin/banners', 'PATCH', fd);
    if (res) {
      setEditingBanner(null);
      setEditBannerFile(null);
      showToast('success', 'Homepage banner updated.');
      await loadData();
    }
  }

  async function moveBanner(idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= banners.length) return;
    const reordered = [...banners];
    const [item] = reordered.splice(idx, 1);
    reordered.splice(target, 0, item);
    setBanners(reordered);
    await apiCall('/api/admin/banners', 'PATCH', {
      action: 'reorder',
      orderedIds: reordered.map((b) => b.id),
    });
    await loadData();
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    const res = await apiCall('/api/admin/settings', 'PATCH', settings);
    if (res?.settings) {
      setSettings(res.settings);
      showToast('success', 'Website settings saved permanently.');
    }
  }

  async function handleUploadSettingImage(key, file) {
    if (!file) return;
    const processed = await prepareUploadImage(file);
    const fd = new FormData();
    fd.append('key', key);
    fd.append('image', processed);
    const res = await apiCall('/api/admin/settings', 'POST', fd);
    if (res?.url) {
      setSettings((s) => ({ ...s, [key]: res.url }));
      showToast('success', 'Promotional image updated.');
    }
  }

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  }

  const filteredDesigns = useMemo(() => {
    const q = designSearch.trim().toLowerCase();
    return designs.filter((d) => {
      if (designFilterCat !== 'ALL' && d.category !== designFilterCat) return false;
      if (!q) return true;
      const code = formatDesignCode(d).toLowerCase();
      return `${d.title || ''} ${d.description || ''} ${d.category || ''} ${code}`.toLowerCase().includes(q);
    });
  }, [designs, designFilterCat, designSearch]);

  return (
    <div className="sb-admin-shell">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div className="sb-admin-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Left Royal Maroon Sidebar */}
      <aside className={`sb-admin-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="sb-admin-brand">
          <Link href="/" title="View Live Boutique Website">
            <SuryaLogo size="sm" />
          </Link>
          <button
            type="button"
            className="sb-admin-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ×
          </button>
        </div>

        <nav className="sb-admin-nav" aria-label="Admin Dashboard Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`sb-admin-nav-btn ${tab === item.id ? 'is-active' : ''}`}
              onClick={() => {
                setTab(item.id);
                setSidebarOpen(false);
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sb-admin-sidebar-foot">
          <Link href="/" className="sb-admin-view-site">
            View Live Website ↗
          </Link>
          <button type="button" className="sb-admin-logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="sb-admin-main">
        <header className="sb-admin-topbar">
          <div className="sb-admin-topbar-left">
            <button
              type="button"
              className="sb-admin-menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              ☰
            </button>
            <div>
              <small>SURYA BOUTIQUE STUDIO</small>
              <h1>{NAV_ITEMS.find((n) => n.id === tab)?.label || 'Dashboard'}</h1>
            </div>
          </div>
          <div className="sb-admin-topbar-right">
            <button
              type="button"
              className="sb-gold-cta sb-admin-quick-upload"
              onClick={() => setTab('upload')}
            >
              + Upload Designs
            </button>
          </div>
        </header>

        <div className="sb-admin-content">
          {!storageConfigured && (
            <div className="sb-alert sb-alert-warn">
              Upload storage directory (`UPLOAD_DIR`) is not writable. Check container volume permissions for `/app/uploads`.
            </div>
          )}

          {notice.text && (
            <div
              className={`sb-alert ${notice.type === 'error' ? 'sb-alert-error' : 'sb-alert-success'}`}
              role="status"
            >
              <span>{notice.text}</span>
              <button type="button" onClick={() => setNotice({ type: '', text: '' })} aria-label="Dismiss">
                ×
              </button>
            </div>
          )}

          {loading ? (
            <div className="sb-admin-loading">Loading boutique studio data...</div>
          ) : (
            <>
              {/* TAB 1: DASHBOARD */}
              {tab === 'dashboard' && (
                <div className="sb-admin-section">
                  <div className="sb-stats-grid">
                    <div className="sb-stat-card">
                      <span>Total Designs</span>
                      <strong>{stats.totalDesigns}</strong>
                    </div>
                    <div className="sb-stat-card">
                      <span>Maggam Designs</span>
                      <strong>{stats.maggamCount}</strong>
                    </div>
                    <div className="sb-stat-card">
                      <span>Computer Designs</span>
                      <strong>{stats.computerCount}</strong>
                    </div>
                    <div className="sb-stat-card">
                      <span>Dresses</span>
                      <strong>{stats.dressesCount}</strong>
                    </div>
                    <div className="sb-stat-card">
                      <span>Blouses</span>
                      <strong>{stats.blousesCount}</strong>
                    </div>
                    <div className="sb-stat-card">
                      <span>Published</span>
                      <strong>{stats.publishedCount}</strong>
                    </div>
                    <div className="sb-stat-card">
                      <span>Hidden</span>
                      <strong>{stats.hiddenCount}</strong>
                    </div>
                    <div className="sb-stat-card">
                      <span>Total Categories</span>
                      <strong>{stats.totalCategories}</strong>
                    </div>
                  </div>

                  <div className="sb-admin-panel">
                    <div className="sb-admin-panel-head">
                      <h2>Recent Uploads</h2>
                      <button type="button" className="sb-outline-maroon-btn" onClick={() => setTab('designs')}>
                        View All Designs
                      </button>
                    </div>
                    {designs.length ? (
                      <div className="sb-admin-mini-grid">
                        {designs.slice(0, 6).map((d) => (
                          <div key={d.id} className="sb-admin-mini-card">
                            <img src={d.thumbnail || d.image} alt={d.title} />
                            <div>
                              <small>{formatDesignCode(d)} · {d.category}</small>
                              <h4>{d.title}</h4>
                              <span className={`sb-status-pill ${d.published ? 'is-live' : 'is-hidden'}`}>
                                {d.published ? 'Published' : 'Hidden'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="sb-admin-muted">
                        No designs uploaded yet. Click <strong>Upload Designs</strong> to add your first boutique creation.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: UPLOAD DESIGNS */}
              {tab === 'upload' && (
                <div className="sb-admin-section">
                  <form className="sb-admin-panel" onSubmit={handleUploadSubmit}>
                    <div className="sb-admin-panel-head">
                      <div>
                        <h2>1. Select Category</h2>
                        <p className="sb-admin-muted">
                          Click any category card below to assign your uploaded designs automatically.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="sb-outline-maroon-btn"
                        onClick={() => setShowQuickCat((s) => !s)}
                      >
                        {showQuickCat ? 'Close' : '+ Add New Category'}
                      </button>
                    </div>

                    {/* Visual Selectable Category Cards */}
                    <div className="sb-upload-cat-grid">
                      {categories.map((cat) => {
                        const active = selectedCategory === cat.name;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            className={`sb-upload-cat-card ${active ? 'is-selected' : ''}`}
                            onClick={() => setSelectedCategory(cat.name)}
                          >
                            <div className="sb-upload-cat-img">
                              <img src={cat.cover_image || '/images/cat-maggam.jpg'} alt={cat.name} />
                              {active && (
                                <span className="sb-upload-check" aria-label="Selected">
                                  ✓
                                </span>
                              )}
                            </div>
                            <span className="sb-upload-cat-label">{cat.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Inline Quick Add Category */}
                    {showQuickCat && (
                      <div className="sb-quick-cat-box">
                        <h3>Create New Category</h3>
                        <div className="sb-form-row">
                          <input
                            type="text"
                            placeholder="Category name (e.g., Bridal Lehengas)"
                            value={quickCatName}
                            onChange={(e) => setQuickCatName(e.target.value)}
                          />
                          <input
                            type="text"
                            placeholder="Telugu name (optional)"
                            value={quickCatNameTe}
                            onChange={(e) => setQuickCatNameTe(e.target.value)}
                          />
                          <input
                            type="text"
                            maxLength={4}
                            placeholder="Code prefix (e.g., L)"
                            value={quickCatPrefix}
                            onChange={(e) => setQuickCatPrefix(e.target.value.toUpperCase())}
                          />
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif"
                            onChange={(e) => setQuickCatFile(e.target.files?.[0] || null)}
                          />
                          <button
                            type="button"
                            className="sb-gold-cta"
                            disabled={busy || !quickCatName.trim()}
                            onClick={handleQuickAddCategory}
                          >
                            Save &amp; Select
                          </button>
                        </div>
                      </div>
                    )}

                    <hr className="sb-admin-hr" />

                    <h2>2. Design Details &amp; Multi-Image Upload</h2>
                    <div className="sb-form-grid">
                      <div className="sb-field">
                        <label>Design Name (English)</label>
                        <input
                          type="text"
                          required
                          value={uploadTitle}
                          onChange={(e) => setUploadTitle(e.target.value)}
                          placeholder="e.g., Bridal Peacock Zardosi Maggam Blouse"
                        />
                      </div>
                      <div className="sb-field">
                        <label>Design Name (Telugu - Optional)</label>
                        <input
                          type="text"
                          value={uploadTitleTe}
                          onChange={(e) => setUploadTitleTe(e.target.value)}
                          placeholder="ఉదా: బ్రైడల్ నెమలి మగ్గం బ్లౌజ్"
                        />
                      </div>
                    </div>

                    <div className="sb-form-grid">
                      <div className="sb-field">
                        <label>Optional Price (INR)</label>
                        <input
                          type="text"
                          value={uploadPrice}
                          onChange={(e) => setUploadPrice(e.target.value)}
                          placeholder="e.g., 4500"
                        />
                      </div>
                      <div className="sb-field">
                        <label>Description (English)</label>
                        <textarea
                          rows={2}
                          value={uploadDesc}
                          onChange={(e) => setUploadDesc(e.target.value)}
                          placeholder="Describe silk fabric, embroidery threads, beadwork..."
                        />
                      </div>
                    </div>

                    <div className="sb-field">
                      <label>Description (Telugu - Optional)</label>
                      <textarea
                        rows={2}
                        value={uploadDescTe}
                        onChange={(e) => setUploadDescTe(e.target.value)}
                        placeholder="సిల్క్ క్లాత్, మగ్గం పూసలు, హ్యాండ్ వర్క్ వివరాలు..."
                      />
                    </div>

                    {/* Drag and Drop Multi-Image Zone */}
                    <div
                      className={`sb-dropzone ${dragActive ? 'is-drag' : ''}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        addFilesToQueue(e.dataTransfer.files);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                      }}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif"
                        onChange={(e) => {
                          addFilesToQueue(e.target.files);
                          e.target.value = '';
                        }}
                        hidden
                      />
                      <strong>Drop multiple photographs for this design or tap to select</strong>
                      <span>
                        Upload full blouse, back neck, front neck, sleeves &amp; close-ups (up to {maxImagesPerDesign} JPG, PNG, WebP photos · first photo is default cover)
                      </span>
                    </div>

                    {/* Hidden inputs for adding more & replacing individual queued photo */}
                    <input
                      ref={addMoreInputRef}
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif"
                      onChange={(e) => {
                        addFilesToQueue(e.target.files);
                        e.target.value = '';
                      }}
                      hidden
                    />
                    <input
                      ref={replaceQueueInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif"
                      onChange={(e) => {
                        const targetId = replaceQueueIdRef.current;
                        if (targetId && e.target.files?.[0]) {
                          replaceQueuedFile(targetId, e.target.files[0]);
                        }
                        e.target.value = '';
                      }}
                      hidden
                    />

                    {/* Selected Photographs Preview & Cover/Reorder Controls */}
                    {queuedFiles.length > 0 && (
                      <div className="sb-multi-queue-wrap">
                        <div className="sb-multi-queue-head">
                          <span>
                            Selected Photographs: <strong>{queuedFiles.length} / {maxImagesPerDesign}</strong> (drag or use arrows to reorder)
                          </span>
                          {queuedFiles.length < maxImagesPerDesign && (
                            <button
                              type="button"
                              className="sb-outline-maroon-btn"
                              disabled={busy}
                              onClick={() => addMoreInputRef.current?.click()}
                            >
                              + Add More Photos
                            </button>
                          )}
                        </div>

                        <div className="sb-preview-grid">
                          {queuedFiles.map((item, idx) => {
                            const isCover = coverQueueId ? coverQueueId === item.id : idx === 0;
                            return (
                              <div
                                key={item.id}
                                className={`sb-preview-item ${isCover ? 'is-cover' : ''}`}
                                draggable={!busy}
                                onDragStart={() => setDragQueueIdx(idx)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => {
                                  if (dragQueueIdx !== null) {
                                    moveQueuedFile(dragQueueIdx, idx);
                                    setDragQueueIdx(null);
                                  }
                                }}
                              >
                                <div className="sb-preview-photo-box">
                                  <img src={item.previewUrl} alt={`Selected design view ${idx + 1}`} />
                                  {isCover && <span className="sb-cover-tag">Cover</span>}
                                  <button
                                    type="button"
                                    className="sb-preview-remove"
                                    disabled={busy}
                                    onClick={() => removeQueuedFile(item.id)}
                                    aria-label="Remove photograph"
                                  >
                                    ×
                                  </button>
                                </div>

                                <div className={`sb-item-progress ${item.status === 'done' ? 'is-done' : ''}`}>
                                  {item.progressText}
                                </div>

                                <div className="sb-preview-actions">
                                  <button
                                    type="button"
                                    className="sb-mini-ctrl-btn"
                                    disabled={busy || idx === 0}
                                    onClick={() => moveQueuedFile(idx, idx - 1)}
                                    title="Move left"
                                  >
                                    ←
                                  </button>
                                  <button
                                    type="button"
                                    className="sb-mini-ctrl-btn"
                                    disabled={busy || idx === queuedFiles.length - 1}
                                    onClick={() => moveQueuedFile(idx, idx + 1)}
                                    title="Move right"
                                  >
                                    →
                                  </button>
                                  <button
                                    type="button"
                                    className="sb-mini-ctrl-btn"
                                    disabled={busy}
                                    onClick={() => {
                                      replaceQueueIdRef.current = item.id;
                                      replaceQueueInputRef.current?.click();
                                    }}
                                  >
                                    Replace
                                  </button>
                                  {!isCover && (
                                    <button
                                      type="button"
                                      className="sb-mini-ctrl-btn is-gold"
                                      disabled={busy}
                                      onClick={() => setCoverQueueId(item.id)}
                                    >
                                      Set Cover
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="sb-toggle-row">
                      <label className="sb-checkbox-label">
                        <input
                          type="checkbox"
                          checked={uploadFeatured}
                          onChange={(e) => setUploadFeatured(e.target.checked)}
                        />
                        Mark as Featured Design
                      </label>
                      <label className="sb-checkbox-label">
                        <input
                          type="checkbox"
                          checked={uploadPublished}
                          onChange={(e) => setUploadPublished(e.target.checked)}
                        />
                        Publish Immediately
                      </label>
                    </div>

                    {uploadProgress && (
                      <div className="sb-upload-progress">{uploadProgress}</div>
                    )}

                    <div className="sb-form-actions">
                      <button type="submit" className="sb-gold-submit" disabled={busy || !queuedFiles.length}>
                        {busy
                          ? 'Uploading...'
                          : `Save Design with ${queuedFiles.length || 0} Photo${queuedFiles.length === 1 ? '' : 's'} to ${selectedCategory}`}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB 3: MANAGE DESIGNS */}
              {tab === 'designs' && (
                <div className="sb-admin-section">
                  <div className="sb-admin-panel">
                    <div className="sb-admin-toolbar">
                      <input
                        type="search"
                        placeholder="Search by title, code, or description..."
                        value={designSearch}
                        onChange={(e) => setDesignSearch(e.target.value)}
                      />
                      <select
                        value={designFilterCat}
                        onChange={(e) => setDesignFilterCat(e.target.value)}
                      >
                        <option value="ALL">All Categories ({designs.length})</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {filteredDesigns.length ? (
                      <div className="sb-admin-design-grid">
                        {filteredDesigns.map((d) => (
                          <article key={d.id} className="sb-admin-design-card">
                            <div className="sb-admin-design-img">
                              <img src={d.thumbnail || d.image} alt={d.title} />
                              <div className="sb-admin-badges">
                                {d.featured && <span className="sb-featured-badge">Featured</span>}
                                <span className={`sb-status-pill ${d.published ? 'is-live' : 'is-hidden'}`}>
                                  {d.published ? 'Published' : 'Hidden'}
                                </span>
                              </div>
                            </div>
                            <div className="sb-admin-design-body">
                              <small>
                                {formatDesignCode(d)} · {d.category} · {d.image_count || d.images?.length || 1} photo(s)
                              </small>
                              <h3>{d.title}</h3>
                              {d.price && <p className="sb-price-tag">₹{d.price}</p>}
                              <div className="sb-admin-card-actions">
                                <button
                                  type="button"
                                  className="sb-outline-maroon-btn"
                                  onClick={() => {
                                    setEditingDesign({ ...d });
                                    setEditAddProgress('');
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="sb-outline-maroon-btn"
                                  onClick={() => handleQuickToggleDesign(d, 'published')}
                                >
                                  {d.published ? 'Hide' : 'Publish'}
                                </button>
                                <button
                                  type="button"
                                  className="sb-outline-maroon-btn"
                                  onClick={() => handleQuickToggleDesign(d, 'featured')}
                                >
                                  {d.featured ? 'Unfeature' : 'Feature'}
                                </button>
                                <button
                                  type="button"
                                  className="sb-danger-btn"
                                  onClick={() => setConfirmDeleteDesign(d)}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="sb-admin-muted">No designs match the current filter.</p>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: MANAGE CATEGORIES */}
              {tab === 'categories' && (
                <div className="sb-admin-section">
                  <form className="sb-admin-panel" onSubmit={handleCreateCategory}>
                    <h2>Add New Category</h2>
                    <div className="sb-form-grid">
                      <div className="sb-field">
                        <label>Category Name (English)</label>
                        <input
                          type="text"
                          required
                          value={newCatName}
                          onChange={(e) => setNewCatName(e.target.value)}
                          placeholder="e.g., Bridal Lehengas"
                        />
                      </div>
                      <div className="sb-field">
                        <label>Category Name (Telugu - Optional)</label>
                        <input
                          type="text"
                          value={newCatNameTe}
                          onChange={(e) => setNewCatNameTe(e.target.value)}
                          placeholder="ఉదా: బ్రైడల్ లెహంగాలు"
                        />
                      </div>
                      <div className="sb-field">
                        <label>Unique Code Prefix (e.g., L, BR)</label>
                        <input
                          type="text"
                          maxLength={4}
                          value={newCatPrefix}
                          onChange={(e) => setNewCatPrefix(e.target.value.toUpperCase())}
                          placeholder="Auto-generated if blank (SB-L001)"
                        />
                      </div>
                      <div className="sb-field">
                        <label>Icon Style</label>
                        <select value={newCatIcon} onChange={(e) => setNewCatIcon(e.target.value)}>
                          <option value="maggam">Lotus / Embroidery</option>
                          <option value="computer">Computer Embroidery</option>
                          <option value="dresses">Dress / Gown</option>
                          <option value="blouses">Designer Blouse</option>
                        </select>
                      </div>
                    </div>
                    <div className="sb-field">
                      <label>Cover Photograph</label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.heic,.heif"
                        onChange={(e) => setNewCatFile(e.target.files?.[0] || null)}
                      />
                    </div>
                    <button type="submit" className="sb-gold-cta" disabled={busy}>
                      Add Category
                    </button>
                  </form>

                  <div className="sb-admin-panel">
                    <h2>Existing Categories ({categories.length})</h2>
                    <div className="sb-cat-manage-list">
                      {categories.map((cat, idx) => (
                        <div key={cat.id} className="sb-cat-manage-row">
                          <img src={cat.cover_image || '/images/cat-maggam.jpg'} alt={cat.name} />
                          <div className="sb-cat-manage-info">
                            <h3>
                              {cat.name} {cat.name_te ? `(${cat.name_te})` : ''}
                            </h3>
                            <p>
                              /category/{cat.slug} · Prefix: <strong>SB-{cat.code_prefix || '?'}###</strong> ·{' '}
                              <strong>{cat.design_count ?? 0}</strong> design(s) ·{' '}
                              <span className={`sb-status-pill ${cat.visible ? 'is-live' : 'is-hidden'}`}>
                                {cat.visible ? 'Visible' : 'Hidden'}
                              </span>
                            </p>
                          </div>
                          <div className="sb-cat-manage-actions">
                            <button
                              type="button"
                              className="sb-outline-maroon-btn"
                              disabled={idx === 0 || busy}
                              onClick={() => moveCategory(idx, -1)}
                              title="Move Up"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="sb-outline-maroon-btn"
                              disabled={idx === categories.length - 1 || busy}
                              onClick={() => moveCategory(idx, 1)}
                              title="Move Down"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              className="sb-outline-maroon-btn"
                              onClick={() => {
                                setEditingCat({ ...cat });
                                setEditCatFile(null);
                              }}
                            >
                              Edit / Photo
                            </button>
                            <button
                              type="button"
                              className="sb-outline-maroon-btn"
                              onClick={async () => {
                                await apiCall('/api/admin/categories', 'PATCH', {
                                  id: cat.id,
                                  visible: !cat.visible,
                                });
                                await loadData();
                              }}
                            >
                              {cat.visible ? 'Hide' : 'Show'}
                            </button>
                            <button
                              type="button"
                              className="sb-danger-btn"
                              disabled={(cat.design_count ?? 0) > 0 || busy}
                              title={
                                (cat.design_count ?? 0) > 0
                                  ? 'Only empty categories can be deleted'
                                  : 'Delete empty category'
                              }
                              onClick={() => handleDeleteCategory(cat)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: HOMEPAGE BANNERS */}
              {tab === 'banners' && (
                <div className="sb-admin-section">
                  <form className="sb-admin-panel" onSubmit={handleCreateBanner}>
                    <h2>Add Promotional Hero Banner</h2>
                    <div className="sb-form-grid">
                      <div className="sb-field">
                        <label>Small Eyebrow</label>
                        <input
                          value={newBanner.eyebrow}
                          onChange={(e) => setNewBanner({ ...newBanner, eyebrow: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Gold Heading</label>
                        <input
                          required
                          value={newBanner.title_gold}
                          onChange={(e) => setNewBanner({ ...newBanner, title_gold: e.target.value })}
                          placeholder="e.g., Bridal Maggam"
                        />
                      </div>
                      <div className="sb-field">
                        <label>Ivory Subheading</label>
                        <input
                          value={newBanner.title_ivory}
                          onChange={(e) => setNewBanner({ ...newBanner, title_ivory: e.target.value })}
                          placeholder="e.g., Blouse Designs"
                        />
                      </div>
                      <div className="sb-field">
                        <label>CTA Button Text</label>
                        <input
                          value={newBanner.cta_text}
                          onChange={(e) => setNewBanner({ ...newBanner, cta_text: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="sb-field">
                      <label>Telugu Text</label>
                      <input
                        value={newBanner.telugu_text}
                        onChange={(e) => setNewBanner({ ...newBanner, telugu_text: e.target.value })}
                        placeholder="మీకు నచ్చినట్లు మీ బ్లౌజ్ డిజైన్ చేయించుకోవచ్చు"
                      />
                    </div>
                    <div className="sb-field">
                      <label>Banner Photograph</label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.heic,.heif"
                        onChange={(e) => setNewBannerFile(e.target.files?.[0] || null)}
                      />
                    </div>
                    <button type="submit" className="sb-gold-cta" disabled={busy}>
                      Add Banner Slide
                    </button>
                  </form>

                  <div className="sb-admin-panel">
                    <h2>Active &amp; Saved Banners ({banners.length})</h2>
                    <div className="sb-cat-manage-list">
                      {banners.map((b, idx) => (
                        <div key={b.id} className="sb-cat-manage-row">
                          <img src={b.image} alt={b.title_gold} />
                          <div className="sb-cat-manage-info">
                            <h3>
                              {b.title_gold} — {b.title_ivory}
                            </h3>
                            <p>{b.telugu_text}</p>
                            <span className={`sb-status-pill ${b.active ? 'is-live' : 'is-hidden'}`}>
                              {b.active ? 'Active' : 'Disabled'}
                            </span>
                          </div>
                          <div className="sb-cat-manage-actions">
                            <button
                              type="button"
                              className="sb-outline-maroon-btn"
                              disabled={idx === 0 || busy}
                              onClick={() => moveBanner(idx, -1)}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="sb-outline-maroon-btn"
                              disabled={idx === banners.length - 1 || busy}
                              onClick={() => moveBanner(idx, 1)}
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              className="sb-outline-maroon-btn"
                              onClick={() => {
                                setEditingBanner({ ...b });
                                setEditBannerFile(null);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="sb-outline-maroon-btn"
                              onClick={async () => {
                                await apiCall('/api/admin/banners', 'PATCH', {
                                  id: b.id,
                                  active: !b.active,
                                });
                                await loadData();
                              }}
                            >
                              {b.active ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              className="sb-danger-btn"
                              onClick={async () => {
                                if (!window.confirm('Delete this banner?')) return;
                                await apiCall('/api/admin/banners', 'DELETE', { id: b.id });
                                await loadData();
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 6: FEATURED DESIGNS */}
              {tab === 'featured' && (
                <div className="sb-admin-section">
                  <div className="sb-admin-panel">
                    <h2>Featured Designs ({designs.filter((d) => d.featured).length})</h2>
                    <p className="sb-admin-muted">
                      Featured designs appear first in Latest Designs and category galleries. Toggle any design below.
                    </p>
                    {designs.length ? (
                      <div className="sb-admin-design-grid">
                        {designs.map((d) => (
                          <article key={d.id} className="sb-admin-design-card">
                            <div className="sb-admin-design-img">
                              <img src={d.thumbnail || d.image} alt={d.title} />
                              {d.featured && <span className="sb-featured-badge">Featured</span>}
                            </div>
                            <div className="sb-admin-design-body">
                              <small>{d.category}</small>
                              <h3>{d.title}</h3>
                              <button
                                type="button"
                                className={d.featured ? 'sb-gold-cta' : 'sb-outline-maroon-btn'}
                                onClick={() => handleQuickToggleDesign(d, 'featured')}
                              >
                                {d.featured ? '★ Featured (Click to Remove)' : '☆ Mark as Featured'}
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="sb-admin-muted">Upload designs first to select featured items.</p>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 7: WEBSITE SETTINGS */}
              {tab === 'settings' && (
                <div className="sb-admin-section">
                  <form className="sb-admin-panel" onSubmit={handleSaveSettings}>
                    <h2>Contact &amp; Brand Information</h2>
                    <div className="sb-form-grid">
                      <div className="sb-field">
                        <label>Brand Name</label>
                        <input
                          value={settings.brand_name || ''}
                          onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Location (English)</label>
                        <input
                          value={settings.location || ''}
                          onChange={(e) => setSettings({ ...settings, location: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Location (Telugu)</label>
                        <input
                          value={settings.location_te || ''}
                          onChange={(e) => setSettings({ ...settings, location_te: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Google Maps Shop URL (Get Directions — Homepage Footer Only)</label>
                        <input
                          type="url"
                          value={settings.google_maps_url || ''}
                          onChange={(e) => setSettings({ ...settings, google_maps_url: e.target.value })}
                          placeholder="https://maps.google.com/?q=... (leave blank until exact shop link is ready)"
                        />
                      </div>
                      <div className="sb-field">
                        <label>Phone Number</label>
                        <input
                          value={settings.phone || ''}
                          onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>WhatsApp Number (with country code)</label>
                        <input
                          value={settings.whatsapp_number || ''}
                          onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Instagram Handle</label>
                        <input
                          value={settings.instagram_handle || ''}
                          onChange={(e) => setSettings({ ...settings, instagram_handle: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Instagram URL</label>
                        <input
                          value={settings.instagram_url || ''}
                          onChange={(e) => setSettings({ ...settings, instagram_url: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="sb-field">
                      <label>Header Tagline</label>
                      <input
                        value={settings.header_tagline || ''}
                        onChange={(e) => setSettings({ ...settings, header_tagline: e.target.value })}
                      />
                    </div>

                    <hr className="sb-admin-hr" />

                    <h2>Promotional &amp; Craftsmanship Banner</h2>
                    <div className="sb-form-grid">
                      <div className="sb-field">
                        <label>Craftsmanship Heading</label>
                        <input
                          value={settings.craft_title || ''}
                          onChange={(e) => setSettings({ ...settings, craft_title: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Craftsmanship Sub-services</label>
                        <input
                          value={settings.craft_subtitle || ''}
                          onChange={(e) => setSettings({ ...settings, craft_subtitle: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Replace Left Mannequin Image</label>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.heic,.heif"
                          onChange={(e) => handleUploadSettingImage('craft_left_image', e.target.files?.[0])}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Replace Right Tools Image</label>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.heic,.heif"
                          onChange={(e) => handleUploadSettingImage('craft_right_image', e.target.files?.[0])}
                        />
                      </div>
                    </div>

                    <div className="sb-form-grid">
                      <div className="sb-field">
                        <label>Bottom Banner Telugu Text</label>
                        <input
                          value={settings.contact_telugu || ''}
                          onChange={(e) => setSettings({ ...settings, contact_telugu: e.target.value })}
                        />
                      </div>
                      <div className="sb-field">
                        <label>Bottom Banner CTA Text</label>
                        <input
                          value={settings.contact_cta || ''}
                          onChange={(e) => setSettings({ ...settings, contact_cta: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="sb-field">
                      <label>About Us Text (English)</label>
                      <textarea
                        rows={3}
                        value={settings.about_text || ''}
                        onChange={(e) => setSettings({ ...settings, about_text: e.target.value })}
                      />
                    </div>

                    <div className="sb-field">
                      <label>About Us Text (Telugu - Optional)</label>
                      <textarea
                        rows={3}
                        value={settings.about_text_te || ''}
                        onChange={(e) => setSettings({ ...settings, about_text_te: e.target.value })}
                      />
                    </div>

                    <button type="submit" className="sb-gold-submit" disabled={busy}>
                      Save Website Settings
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal: Edit Design & Multi-Image Manager */}
      {editingDesign && (
        <div className="sb-modal-backdrop" onClick={() => setEditingDesign(null)}>
          <form
            className="sb-modal-card sb-modal-card-wide"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveDesignEdit}
          >
            <div className="sb-admin-panel-head">
              <div>
                <h2>Edit Design</h2>
                <small className="sb-admin-muted">{formatDesignCode(editingDesign)}</small>
              </div>
              <button
                type="button"
                className="sb-outline-maroon-btn"
                onClick={() => setEditingDesign(null)}
              >
                Close
              </button>
            </div>

            <div className="sb-form-grid">
              <div className="sb-field">
                <label>Design Name (English)</label>
                <input
                  required
                  value={editingDesign.title || ''}
                  onChange={(e) => setEditingDesign({ ...editingDesign, title: e.target.value })}
                />
              </div>
              <div className="sb-field">
                <label>Design Name (Telugu - Optional)</label>
                <input
                  value={editingDesign.title_te || ''}
                  onChange={(e) => setEditingDesign({ ...editingDesign, title_te: e.target.value })}
                />
              </div>
            </div>

            <div className="sb-form-grid">
              <div className="sb-field">
                <label>Category</label>
                <select
                  value={editingDesign.category || ''}
                  onChange={(e) => setEditingDesign({ ...editingDesign, category: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sb-field">
                <label>Price (INR)</label>
                <input
                  value={editingDesign.price || ''}
                  onChange={(e) => setEditingDesign({ ...editingDesign, price: e.target.value })}
                />
              </div>
            </div>

            <div className="sb-toggle-row" style={{ alignItems: 'center' }}>
              <label className="sb-checkbox-label">
                <input
                  type="checkbox"
                  checked={Boolean(editingDesign.featured)}
                  onChange={(e) => setEditingDesign({ ...editingDesign, featured: e.target.checked })}
                />
                Featured
              </label>
              <label className="sb-checkbox-label">
                <input
                  type="checkbox"
                  checked={Boolean(editingDesign.published)}
                  onChange={(e) => setEditingDesign({ ...editingDesign, published: e.target.checked })}
                />
                Published
              </label>
            </div>

            <div className="sb-form-grid">
              <div className="sb-field">
                <label>Description (English)</label>
                <textarea
                  rows={2}
                  value={editingDesign.description || ''}
                  onChange={(e) => setEditingDesign({ ...editingDesign, description: e.target.value })}
                />
              </div>
              <div className="sb-field">
                <label>Description (Telugu - Optional)</label>
                <textarea
                  rows={2}
                  value={editingDesign.description_te || ''}
                  onChange={(e) => setEditingDesign({ ...editingDesign, description_te: e.target.value })}
                />
              </div>
            </div>

            <hr className="sb-admin-hr" />

            {/* Multi-Image Manager for Existing Design */}
            <div className="sb-multi-queue-head">
              <span>
                Design Photographs ({editingDesign.images?.length || 0} / {maxImagesPerDesign})
              </span>
              {(editingDesign.images?.length || 0) < maxImagesPerDesign && (
                <button
                  type="button"
                  className="sb-outline-maroon-btn"
                  disabled={busy}
                  onClick={() => editAddInputRef.current?.click()}
                >
                  + Add Photographs
                </button>
              )}
            </div>

            <input
              ref={editAddInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif"
              onChange={(e) => {
                handleEditAddPhotos(e.target.files);
                e.target.value = '';
              }}
              hidden
            />
            <input
              ref={editReplaceInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif,.heic,.heif"
              onChange={(e) => {
                const targetImgId = editReplaceTargetIdRef.current;
                if (targetImgId && e.target.files?.[0]) {
                  handleEditReplacePhoto(targetImgId, e.target.files[0]);
                }
                e.target.value = '';
              }}
              hidden
            />

            {editAddProgress && <div className="sb-upload-progress">{editAddProgress}</div>}

            <div className="sb-preview-grid">
              {(editingDesign.images || []).map((img, idx) => {
                const isBusyImg = editBusyImageId === img.id;
                const totalImgs = editingDesign.images?.length || 0;
                return (
                  <div
                    key={img.id}
                    className={`sb-preview-item ${img.is_cover ? 'is-cover' : ''}`}
                    draggable={!busy}
                    onDragStart={() => setEditDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (editDragIdx !== null) {
                        handleEditReorder(editDragIdx, idx);
                        setEditDragIdx(null);
                      }
                    }}
                  >
                    <div className="sb-preview-photo-box">
                      <img src={img.thumbnail_url || img.image_url} alt={`Photo ${idx + 1}`} />
                      {img.is_cover && <span className="sb-cover-tag">Cover</span>}
                      <button
                        type="button"
                        className="sb-preview-remove"
                        disabled={busy || isBusyImg || totalImgs <= 1}
                        title={
                          totalImgs <= 1
                            ? 'At least one photograph must remain'
                            : 'Remove this photograph'
                        }
                        onClick={() => handleEditRemovePhoto(img.id)}
                        aria-label="Remove photograph"
                      >
                        ×
                      </button>
                    </div>

                    <div className="sb-preview-actions">
                      <button
                        type="button"
                        className="sb-mini-ctrl-btn"
                        disabled={busy || idx === 0}
                        onClick={() => handleEditReorder(idx, idx - 1)}
                        title="Move left"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        className="sb-mini-ctrl-btn"
                        disabled={busy || idx === totalImgs - 1}
                        onClick={() => handleEditReorder(idx, idx + 1)}
                        title="Move right"
                      >
                        →
                      </button>
                      <button
                        type="button"
                        className="sb-mini-ctrl-btn"
                        disabled={busy || isBusyImg}
                        onClick={() => {
                          editReplaceTargetIdRef.current = img.id;
                          editReplaceInputRef.current?.click();
                        }}
                      >
                        {isBusyImg ? '...' : 'Replace'}
                      </button>
                      {!img.is_cover && (
                        <button
                          type="button"
                          className="sb-mini-ctrl-btn is-gold"
                          disabled={busy || isBusyImg}
                          onClick={() => handleEditSetCover(img.id)}
                        >
                          Set Cover
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="sb-modal-actions">
              <button type="submit" className="sb-gold-cta" disabled={busy}>
                Save Design Info
              </button>
              <button type="button" className="sb-outline-maroon-btn" onClick={() => setEditingDesign(null)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Confirm Delete Design */}
      {confirmDeleteDesign && (
        <div className="sb-modal-backdrop" onClick={() => setConfirmDeleteDesign(null)}>
          <div className="sb-modal-card" onClick={(e) => e.stopPropagation()}>
            <h2>Delete Design?</h2>
            <p>
              Are you sure you want to permanently delete <strong>{confirmDeleteDesign.title}</strong>? This also removes its stored image files from persistent storage.
            </p>
            <div className="sb-modal-actions">
              <button
                type="button"
                className="sb-danger-btn"
                disabled={busy}
                onClick={() => handleDeleteDesign(confirmDeleteDesign.id)}
              >
                Yes, Delete Permanently
              </button>
              <button
                type="button"
                className="sb-outline-maroon-btn"
                onClick={() => setConfirmDeleteDesign(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Category */}
      {editingCat && (
        <div className="sb-modal-backdrop" onClick={() => setEditingCat(null)}>
          <form className="sb-modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveCategoryEdit}>
            <h2>Edit Category</h2>
            <div className="sb-field">
              <label>Category Name (English)</label>
              <input
                required
                value={editingCat.name || ''}
                onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })}
              />
            </div>
            <div className="sb-field">
              <label>Category Name (Telugu - Optional)</label>
              <input
                value={editingCat.name_te || ''}
                onChange={(e) => setEditingCat({ ...editingCat, name_te: e.target.value })}
              />
            </div>
            <div className="sb-field">
              <label>Code Prefix (e.g., M, C, D, B)</label>
              <input
                maxLength={4}
                value={editingCat.code_prefix || ''}
                onChange={(e) => setEditingCat({ ...editingCat, code_prefix: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="sb-field">
              <label>Icon Style</label>
              <select
                value={editingCat.icon_key || 'maggam'}
                onChange={(e) => setEditingCat({ ...editingCat, icon_key: e.target.value })}
              >
                <option value="maggam">Lotus / Embroidery</option>
                <option value="computer">Computer Embroidery</option>
                <option value="dresses">Dress / Gown</option>
                <option value="blouses">Designer Blouse</option>
              </select>
            </div>
            <div className="sb-field">
              <label>Upload New Cover Photo</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.heic,.heif"
                onChange={(e) => setEditCatFile(e.target.files?.[0] || null)}
              />
            </div>
            <label className="sb-checkbox-label">
              <input
                type="checkbox"
                checked={Boolean(editingCat.visible)}
                onChange={(e) => setEditingCat({ ...editingCat, visible: e.target.checked })}
              />
              Visible on Public Website
            </label>
            <div className="sb-modal-actions">
              <button type="submit" className="sb-gold-cta" disabled={busy}>
                Save Category
              </button>
              <button type="button" className="sb-outline-maroon-btn" onClick={() => setEditingCat(null)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Edit Banner */}
      {editingBanner && (
        <div className="sb-modal-backdrop" onClick={() => setEditingBanner(null)}>
          <form className="sb-modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveBannerEdit}>
            <h2>Edit Homepage Banner</h2>
            <div className="sb-field">
              <label>Eyebrow</label>
              <input
                value={editingBanner.eyebrow || ''}
                onChange={(e) => setEditingBanner({ ...editingBanner, eyebrow: e.target.value })}
              />
            </div>
            <div className="sb-field">
              <label>Gold Heading</label>
              <input
                required
                value={editingBanner.title_gold || ''}
                onChange={(e) => setEditingBanner({ ...editingBanner, title_gold: e.target.value })}
              />
            </div>
            <div className="sb-field">
              <label>Ivory Subheading</label>
              <input
                value={editingBanner.title_ivory || ''}
                onChange={(e) => setEditingBanner({ ...editingBanner, title_ivory: e.target.value })}
              />
            </div>
            <div className="sb-field">
              <label>Telugu Text</label>
              <input
                value={editingBanner.telugu_text || ''}
                onChange={(e) => setEditingBanner({ ...editingBanner, telugu_text: e.target.value })}
              />
            </div>
            <div className="sb-field">
              <label>CTA Button Text</label>
              <input
                value={editingBanner.cta_text || ''}
                onChange={(e) => setEditingBanner({ ...editingBanner, cta_text: e.target.value })}
              />
            </div>
            <div className="sb-field">
              <label>Replace Banner Photograph</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic,image/heif,.heic,.heif"
                onChange={(e) => setEditBannerFile(e.target.files?.[0] || null)}
              />
            </div>
            <label className="sb-checkbox-label">
              <input
                type="checkbox"
                checked={Boolean(editingBanner.active)}
                onChange={(e) => setEditingBanner({ ...editingBanner, active: e.target.checked })}
              />
              Banner Active
            </label>
            <div className="sb-modal-actions">
              <button type="submit" className="sb-gold-cta" disabled={busy}>
                Save Banner
              </button>
              <button type="button" className="sb-outline-maroon-btn" onClick={() => setEditingBanner(null)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
