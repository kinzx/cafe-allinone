import { useCallback, useEffect, useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { MenuCategory, MenuItem, UserRole } from '../lib/types';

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

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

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
      });
      setName('');
      setPrice('');
      setDescription('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah menu');
    } finally {
      setSaving(false);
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
          {menus.length} item menu dalam {categories.length} kategori
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      {canEdit && (
        <form
          onSubmit={handleCreateMenu}
          className="liquid-glass rounded-3xl p-5 space-y-3"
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
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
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
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan Menu'}
          </button>
        </form>
      )}

      {/* Filter Tabs */}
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
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCat(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              selectedCat === cat.id
                ? 'liquid-glass-dark text-white'
                : 'liquid-pill text-zinc-700 hover:bg-white'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Menu Table */}
      <div className="liquid-glass rounded-3xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/[0.04] text-zinc-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Nama Menu</th>
              <th className="px-4 py-3">Kategori</th>
              <th className="px-4 py-3">Harga</th>
              <th className="px-4 py-3">Status</th>
              {canEdit && <th className="px-4 py-3 text-right">Aksi</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {filteredMenus.map((menu) => (
              <tr key={menu.id} className="hover:bg-white/50">
                <td className="px-4 py-3">
                  <p className="font-semibold text-zinc-950">{menu.name}</p>
                  {menu.description && (
                    <p className="text-xs text-zinc-500">{menu.description}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-zinc-700">
                  {menu.categoryId
                    ? (catNameById.get(menu.categoryId) ?? '-')
                    : '-'}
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
                    <button
                      type="button"
                      onClick={() => handleToggleActive(menu)}
                      className="px-3 py-1 rounded-xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white"
                    >
                      {menu.active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
