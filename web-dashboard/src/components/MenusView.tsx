import { useCallback, useEffect, useState } from 'react';
import {
  FolderPlus,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { fileToCompactDataUrl, getCategoryIcon } from '../lib/categoryIcon';
import { formatRupiah } from '../lib/format';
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
      <div>
        <h2 className="text-xl font-bold tracking-tight text-zinc-950">
          Manajemen Menu &amp; Kategori
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          {menus.length} item menu dalam {categories.length} kategori · icon
          otomatis sesuai jenis kategori &amp; mendukung gambar produk
        </p>
      </div>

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
                options={categories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                }))}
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
        <table className="w-full text-left text-sm">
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
            {filteredMenus.map((menu) => {
              const catName = menu.categoryId
                ? (catNameById.get(menu.categoryId) ?? '')
                : '';
              const CatIcon = getCategoryIcon(catName);
              return (
                <tr key={menu.id} className="hover:bg-white/50 transition-colors duration-150">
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
            })}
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
                  options={categories.map((cat) => ({
                    value: cat.id,
                    label: cat.name,
                  }))}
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
    </div>
  );
}
