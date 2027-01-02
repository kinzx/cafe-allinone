import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderPlus,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { fileToCompactDataUrl, getCategoryIcon } from '../lib/categoryIcon';
import { formatRupiah } from '../lib/format';
import {
  downloadMenuTemplateCsv,
  exportMenusToCsv,
  ParsedMenuCsvResult,
  parseMenusCsv,
} from '../lib/menuCsv';
import { MenuCategory, MenuItem, UserRole } from '../lib/types';
import { LiquidSelect } from './LiquidGlassPickers';

interface MenusViewProps {
  role: UserRole;
}

export function MenusView({ role }: MenusViewProps) {
  const canEdit = role === 'owner' || role === 'manager';

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add category state
  const [newCatName, setNewCatName] = useState('');
  const [newCatSort, setNewCatSort] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Add menu state
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit menu modal state
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Import/Export CSV modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importMode, setImportMode] = useState<'upsert' | 'skip'>('upsert');
  const [importParsed, setImportParsed] = useState<ParsedMenuCsvResult | null>(
    null,
  );
  const [importing, setImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [cats, items] = await Promise.all([
        api.getCategories(),
        api.getMenus(),
      ]);
      setCategories(cats);
      setMenus(items);
      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0].id);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat menu');
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSavingCat(true);
    setError(null);
    try {
      const sortNum = newCatSort.trim() ? Number(newCatSort) : categories.length;
      const created = await api.createCategory({
        name: newCatName.trim(),
        sort: Number.isNaN(sortNum) ? 0 : sortNum,
      });
      setNewCatName('');
      setNewCatSort('');
      setCategoryId(created.id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah kategori');
    } finally {
      setSavingCat(false);
    }
  };

  const handleImageFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToCompactDataUrl(file);
      setter(dataUrl);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses gambar');
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!name.trim() || Number.isNaN(numericPrice) || numericPrice < 0) return;

    setSaving(true);
    setError(null);
    try {
      await api.createMenu({
        name: name.trim(),
        categoryId: categoryId || undefined,
        price: numericPrice,
        description: description.trim() || undefined,
        imageUrl: imageUrl.trim() || undefined,
      });
      setName('');
      setPrice('');
      setDescription('');
      setImageUrl('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah menu');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (menu: MenuItem) => {
    setEditing(menu);
    setEditName(menu.name);
    setEditCategoryId(menu.categoryId ?? '');
    setEditPrice(String(menu.price));
    setEditDescription(menu.description ?? '');
    setEditImageUrl(menu.imageUrl ?? '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const numericPrice = Number(editPrice);
    if (!editName.trim() || Number.isNaN(numericPrice) || numericPrice < 0) {
      return;
    }

    setSavingEdit(true);
    setError(null);
    try {
      await api.updateMenu(editing.id, {
        name: editName.trim(),
        categoryId: editCategoryId || undefined,
        price: numericPrice,
        description: editDescription.trim(),
        imageUrl: editImageUrl.trim() || null,
      });
      setEditing(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleActive = async (menu: MenuItem) => {
    try {
      await api.updateMenu(menu.id, { active: !menu.active });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status');
    }
  };

  const resetImportModal = () => {
    setShowImportModal(false);
    setImportFileName('');
    setImportParsed(null);
  };

  const handleImportFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      setImportFileName(file.name);
      setImportParsed(parseMenusCsv(text, categories));
      setImportSuccess(null);
    } catch (err) {
      setImportParsed({
        rows: [],
        hasDescriptionCol: false,
        hasImageCol: false,
        delimiter: ',',
        error: err instanceof Error ? err.message : 'Gagal membaca file CSV',
      });
    }
  };

  const handleConfirmImport = async () => {
    if (!importParsed) return;
    const validRows = importParsed.rows.filter(
      (r) => r.errors.length === 0 && r.price !== null,
    );
    if (validRows.length === 0) return;

    setImporting(true);
    setError(null);
    try {
      const result = await api.importMenus({
        mode: importMode,
        rows: validRows.map((r) => ({
          name: r.name,
          category: r.category,
          price: r.price as number,
          active: r.active,
          ...(importParsed.hasDescriptionCol
            ? { description: r.description ?? '' }
            : {}),
          ...(importParsed.hasImageCol ? { imageUrl: r.imageUrl ?? '' } : {}),
        })),
      });
      await loadData();
      resetImportModal();
      setImportSuccess(
        `Import selesai: ${result.created} baru, ${result.updated} diperbarui, ${result.skipped} dilewati, ${result.categoriesCreated} kategori baru.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal import menu');
    } finally {
      setImporting(false);
    }
  };

  const validImportRows =
    importParsed?.rows.filter((r) => r.errors.length === 0 && r.price !== null) ??
    [];
  const invalidImportRows =
    importParsed?.rows.filter((r) => r.errors.length > 0) ?? [];
  const newCategoryCount = new Set(
    validImportRows
      .filter((r) => r.isNewCategory && r.category)
      .map((r) => r.category!.toLowerCase()),
  ).size;

  const catNameById = new Map(categories.map((c) => [c.id, c.name]));
  const filteredMenus = menus.filter(
    (m) => selectedCat === 'all' || m.categoryId === selectedCat,
  );
  const PreviewCatIcon = getCategoryIcon(newCatName);

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat
        katalog menu...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-950">
            Manajemen Menu &amp; Kategori
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            {menus.length} item menu dalam {categories.length} kategori · icon
            otomatis sesuai jenis kategori &amp; mendukung import/export CSV
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={downloadMenuTemplateCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-800 hover:bg-white"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Template CSV
            </button>
          )}
          <button
            type="button"
            disabled={menus.length === 0}
            onClick={() => exportMenusToCsv(menus, categories)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-800 hover:bg-white disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setImportSuccess(null);
                setShowImportModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800"
            >
              <Upload className="w-3.5 h-3.5" />
              Import CSV
            </button>
          )}
        </div>
      </div>

      {importSuccess && (
        <div className="p-3.5 rounded-2xl liquid-glass border border-black/15 flex items-center justify-between gap-3 text-xs text-zinc-900">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {importSuccess}
          </span>
          <button
            type="button"
            onClick={() => setImportSuccess(null)}
            className="p-1 rounded-lg hover:bg-black/5 text-zinc-500"
            aria-label="Tutup pemberitahuan"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      {canEdit && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Tambah Kategori Baru */}
          <form
            onSubmit={handleCreateCategory}
            className="lg:col-span-4 min-w-0 liquid-glass rounded-3xl p-5 space-y-3"
          >
            <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
              <FolderPlus className="w-4 h-4" /> Tambah Kategori
            </h3>
            <div className="flex items-center gap-2">
              <div
                className="w-10 h-10 rounded-xl bg-black/[0.04] border border-black/[0.08] flex items-center justify-center shrink-0 text-zinc-900"
                title="Preview icon otomatis"
              >
                <PreviewCatIcon className="w-5 h-5" />
              </div>
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="mis: Makanan Berat, Teh, Snack"
                className="flex-1 min-w-0 rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-sm text-zinc-950"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="number"
                min={0}
                value={newCatSort}
                onChange={(e) => setNewCatSort(e.target.value)}
                placeholder="Urutan (opsional)"
                className="flex-1 min-w-[120px] rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
              />
              <button
                type="submit"
                disabled={savingCat}
                className="flex-1 min-w-fit whitespace-nowrap px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
              >
                {savingCat ? 'Menyimpan...' : 'Simpan Kategori'}
              </button>
            </div>
            <p className="text-[11px] text-zinc-500">
              Icon otomatis mengikuti nama (Kopi, Non-Kopi/Teh/Jus, Makanan,
              Snack/Roti, Dessert/Kue).
            </p>
          </form>

          {/* Tambah Menu Baru */}
          <form
            onSubmit={handleCreateMenu}
            className="lg:col-span-8 liquid-glass rounded-3xl p-5 space-y-3"
          >
            <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Tambah Menu Baru
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama menu (mis: Caramel Macchiato)"
                className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
              />
              <LiquidSelect
                value={categoryId}
                onChange={setCategoryId}
                size="sm"
                options={[
                  { value: '', label: 'Tanpa Kategori' },
                  ...categories.map((cat) => ({
                    value: cat.id,
                    label: cat.name,
                  })),
                ]}
                ariaLabel="Kategori menu"
              />
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Harga (Rp)"
                className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
              />
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deskripsi singkat (opsional)"
                className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {imageUrl && (
                <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-black/10 shrink-0">
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="absolute top-0 right-0 bg-zinc-950/80 text-white p-0.5"
                    title="Hapus gambar"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              <input
                type="text"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="URL gambar produk (opsional, https://...)"
                className="flex-1 min-w-[200px] rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-xs text-zinc-950"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                Upload Foto
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageFile(e, setImageUrl)}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Menu'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter Tabs with Category Icons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCat('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
            selectedCat === 'all'
              ? 'liquid-glass-dark text-white'
              : 'liquid-pill text-zinc-700 hover:bg-white'
          }`}
        >
          Semua ({menus.length})
        </button>
        {categories.map((cat) => {
          const CatIcon = getCategoryIcon(cat.name);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                selectedCat === cat.id
                  ? 'liquid-glass-dark text-white'
                  : 'liquid-pill text-zinc-700 hover:bg-white'
              }`}
            >
              <CatIcon className="w-3.5 h-3.5" />
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Menu Table */}
      <div className="liquid-glass rounded-3xl overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-black/[0.04] text-zinc-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Menu</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Harga</th>
              <th className="px-4 py-3">Status</th>
              {canEdit && <th className="px-4 py-3 text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {filteredMenus.length === 0 ? (
              <tr>
                <td
                  colSpan={canEdit ? 5 : 4}
                  className="px-4 py-12 text-center text-xs text-zinc-500"
                >
                  {menus.length === 0
                    ? 'Belum ada menu. Tambah menu baru di atas atau gunakan tombol Import CSV untuk memasukkan banyak menu sekaligus.'
                    : 'Tidak ada menu di kategori ini.'}
                </td>
              </tr>
            ) : (
              filteredMenus.map((menu) => {
                const catName = menu.categoryId
                  ? (catNameById.get(menu.categoryId) ?? '')
                  : '';
                const CatIcon = getCategoryIcon(catName);
                return (
                  <tr
                    key={menu.id}
                    className="hover:bg-white/50 transition-colors duration-150"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-black/[0.04] border border-black/[0.08] overflow-hidden flex items-center justify-center shrink-0 text-zinc-700">
                          {menu.imageUrl ? (
                            <img
                              src={menu.imageUrl}
                              alt={menu.name}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <CatIcon className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-zinc-950">
                            {menu.name}
                          </p>
                          {menu.description && (
                            <p className="text-xs text-zinc-500 line-clamp-1">
                              {menu.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-700">
                      <span className="inline-flex items-center gap-1.5">
                        <CatIcon className="w-3.5 h-3.5 text-zinc-500" />
                        {catName || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-zinc-950">
                      {formatRupiah(menu.price)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          menu.active
                            ? 'bg-zinc-950 text-white'
                            : 'bg-zinc-200 text-zinc-600'
                        }`}
                      >
                        {menu.active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(menu)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(menu)}
                            className="px-3 py-1 rounded-xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white"
                          >
                            {menu.active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Menu Modal */}
      {editing && (
        <div
          className="!m-0 fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(null);
          }}
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md liquid-glass rounded-3xl p-6 space-y-4 bg-white/95 animate-modal-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-zinc-950">Edit Menu</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-xl hover:bg-black/5 text-zinc-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nama menu"
                className="w-full rounded-xl bg-white border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
              />
              <div className="grid grid-cols-2 gap-3">
                <LiquidSelect
                  value={editCategoryId}
                  onChange={setEditCategoryId}
                  size="sm"
                  options={[
                    { value: '', label: 'Tanpa Kategori' },
                    ...categories.map((cat) => ({
                      value: cat.id,
                      label: cat.name,
                    })),
                  ]}
                  ariaLabel="Edit kategori menu"
                />
                <input
                  type="number"
                  required
                  min={0}
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  placeholder="Harga (Rp)"
                  className="rounded-xl bg-white border border-black/10 px-3 py-2 text-sm text-zinc-950"
                />
              </div>
              <input
                type="text"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Deskripsi singkat"
                className="w-full rounded-xl bg-white border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
              />

              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-black/[0.04] border border-black/10 overflow-hidden flex items-center justify-center shrink-0">
                    {editImageUrl ? (
                      <img
                        src={editImageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="w-6 h-6 text-zinc-400" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      Upload Foto
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFile(e, setEditImageUrl)}
                        className="hidden"
                      />
                    </label>
                    {editImageUrl && (
                      <button
                        type="button"
                        onClick={() => setEditImageUrl('')}
                        className="ml-2 text-xs text-zinc-500 hover:text-zinc-950 underline"
                      >
                        Hapus foto
                      </button>
                    )}
                    <input
                      type="text"
                      value={editImageUrl.startsWith('data:') ? '' : editImageUrl}
                      onChange={(e) => setEditImageUrl(e.target.value)}
                      placeholder="Atau tempel URL gambar..."
                      className="w-full rounded-xl bg-white border border-black/10 px-3 py-1.5 text-xs text-zinc-950"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
              >
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Import CSV Modal */}
      {showImportModal && (
        <div
          className="!m-0 fixed inset-0 z-50 bg-black/55 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) resetImportModal();
          }}
        >
          <div className="w-full max-w-3xl my-auto liquid-glass rounded-[2rem] p-6 space-y-4 animate-modal-in">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-zinc-950 flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Import Menu dari CSV
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Mendukung koma (<code>,</code>) &amp; titik koma (
                  <code>;</code>) dari Excel / Google Sheets. Kategori baru
                  akan dibuat otomatis.
                </p>
              </div>
              <button
                type="button"
                onClick={resetImportModal}
                className="p-1.5 rounded-xl hover:bg-black/5 text-zinc-600"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer">
                <FileSpreadsheet className="w-4 h-4" />
                {importFileName ? 'Ganti File CSV' : 'Pilih File CSV'}
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleImportFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={downloadMenuTemplateCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-2xl liquid-pill text-xs font-semibold text-zinc-800 hover:bg-white"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh Template
              </button>

              {importFileName && (
                <span className="text-xs text-zinc-600 truncate max-w-[220px]">
                  {importFileName}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-zinc-700 mr-1">
                Jika nama menu sudah ada:
              </span>
              <button
                type="button"
                onClick={() => setImportMode('upsert')}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  importMode === 'upsert'
                    ? 'liquid-glass-dark text-white'
                    : 'liquid-pill text-zinc-700 hover:bg-white'
                }`}
              >
                Perbarui (Harga, Kategori, Status)
              </button>
              <button
                type="button"
                onClick={() => setImportMode('skip')}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  importMode === 'skip'
                    ? 'liquid-glass-dark text-white'
                    : 'liquid-pill text-zinc-700 hover:bg-white'
                }`}
              >
                Lewati Duplikat
              </button>
            </div>

            {!importParsed && (
              <div className="rounded-2xl border border-dashed border-black/20 p-5 text-xs text-zinc-600 space-y-1.5">
                <p className="font-semibold text-zinc-900">
                  Kolom yang didukung:
                </p>
                <p>
                  <code className="font-mono">
                    nama, kategori, harga, status, deskripsi, gambar_url
                  </code>
                </p>
                <p className="text-zinc-500">
                  Wajib: <strong>nama</strong> &amp; <strong>harga</strong>.
                  Status bisa diisi <code>Aktif</code> / <code>Nonaktif</code>.
                  Harga boleh berformat <code>25000</code> atau{' '}
                  <code>Rp 25.000</code>.
                </p>
              </div>
            )}

            {importParsed?.error && (
              <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {importParsed.error}
              </div>
            )}

            {importParsed && !importParsed.error && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-3 py-1 rounded-full liquid-pill font-semibold">
                    Total: {importParsed.rows.length} baris
                  </span>
                  <span className="px-3 py-1 rounded-full bg-zinc-950 text-white font-semibold">
                    Valid: {validImportRows.length}
                  </span>
                  {invalidImportRows.length > 0 && (
                    <span className="px-3 py-1 rounded-full bg-zinc-200 text-zinc-900 font-semibold">
                      Error: {invalidImportRows.length} (dilewati)
                    </span>
                  )}
                  {newCategoryCount > 0 && (
                    <span className="px-3 py-1 rounded-full liquid-pill font-semibold">
                      Kategori baru: {newCategoryCount}
                    </span>
                  )}
                </div>

                <div className="max-h-72 overflow-auto rounded-2xl border border-black/10">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="sticky top-0 bg-zinc-100 text-zinc-600 uppercase text-[10px]">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Menu</th>
                        <th className="px-3 py-2">Kategori</th>
                        <th className="px-3 py-2">Harga</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Validasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/10">
                      {importParsed.rows.map((row) => (
                        <tr key={row.rowNumber}>
                          <td className="px-3 py-2 text-zinc-500">
                            {row.rowNumber}
                          </td>
                          <td className="px-3 py-2 font-semibold text-zinc-950">
                            {row.name || '-'}
                          </td>
                          <td className="px-3 py-2 text-zinc-700">
                            {row.category || '-'}
                            {row.isNewCategory && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-zinc-950 text-white text-[9px] font-semibold">
                                Baru
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-zinc-900">
                            {row.price !== null ? formatRupiah(row.price) : '-'}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                row.active
                                  ? 'bg-zinc-950 text-white'
                                  : 'bg-zinc-200 text-zinc-600'
                              }`}
                            >
                              {row.active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            {row.errors.length === 0 ? (
                              <span className="text-zinc-700 font-semibold">
                                OK
                              </span>
                            ) : (
                              <span className="text-zinc-950 font-semibold">
                                {row.errors.join('; ')}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={resetImportModal}
                className="px-4 py-2 rounded-xl liquid-pill text-xs font-semibold text-zinc-700"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importing || validImportRows.length === 0}
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50"
              >
                {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {importing
                  ? 'Mengimport...'
                  : `Import ${validImportRows.length} Menu`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
