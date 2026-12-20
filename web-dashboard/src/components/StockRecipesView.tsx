import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Package, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { Ingredient, MenuItem, RecipeItem, UserRole } from '../lib/types';

interface StockRecipesViewProps {
  role: UserRole;
}

export function StockRecipesView({ role }: StockRecipesViewProps) {
  const canEditMaster = role === 'owner' || role === 'manager';

  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [alerts, setAlerts] = useState<Ingredient[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState('');
  const [recipes, setRecipes] = useState<RecipeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add ingredient form
  const [ingName, setIngName] = useState('');
  const [ingUnit, setIngUnit] = useState('gram');
  const [ingStock, setIngStock] = useState('1000');
  const [ingMinStock, setIngMinStock] = useState('200');

  // Movement quick form
  const [moveIngId, setMoveIngId] = useState('');
  const [moveType, setMoveType] = useState<'in' | 'waste' | 'opname'>('in');
  const [moveQty, setMoveQty] = useState('');
  const [moveNote, setMoveNote] = useState('');

  // Recipe form
  const [recipeIngId, setRecipeIngId] = useState('');
  const [recipeQty, setRecipeQty] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [ings, low, menuList] = await Promise.all([
        api.getIngredients(),
        api.getStockAlerts(),
        api.getMenus(),
      ]);
      setIngredients(ings);
      setAlerts(low);
      setMenus(menuList);
      if (ings.length > 0 && !moveIngId) setMoveIngId(ings[0].id);
      if (ings.length > 0 && !recipeIngId) setRecipeIngId(ings[0].id);
      if (menuList.length > 0 && !selectedMenuId) {
        setSelectedMenuId(menuList[0].id);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data stok');
    } finally {
      setLoading(false);
    }
  }, [moveIngId, recipeIngId, selectedMenuId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!selectedMenuId) return;
    api
      .getRecipesByMenu(selectedMenuId)
      .then(setRecipes)
      .catch(() => setRecipes([]));
  }, [selectedMenuId]);

  const handleAddIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.createIngredient({
        name: ingName.trim(),
        unit: ingUnit.trim(),
        stock: Number(ingStock) || 0,
        minStock: Number(ingMinStock) || 0,
      });
      setIngName('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah bahan');
    } finally {
      setSaving(false);
    }
  };

  const handleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveIngId) return;
    setSaving(true);
    setError(null);
    try {
      await api.recordStockMovement(moveIngId, {
        type: moveType,
        qty: Number(moveQty) || 0,
        note: moveNote.trim() || undefined,
      });
      setMoveQty('');
      setMoveNote('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal catat mutasi stok');
    } finally {
      setSaving(false);
    }
  };

  const handleUpsertRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMenuId || !recipeIngId) return;
    setSaving(true);
    setError(null);
    try {
      await api.upsertRecipe({
        menuId: selectedMenuId,
        ingredientId: recipeIngId,
        qty: Number(recipeQty) || 0,
      });
      setRecipeQty('');
      const updated = await api.getRecipesByMenu(selectedMenuId);
      setRecipes(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal simpan resep');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat stok
        &amp; resep...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-zinc-950">
          Stok Bahan Baku &amp; Resep
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Stok otomatis terpotong dari resep setiap kali pesanan dibayar.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      {/* Low Stock Alerts */}
      {alerts.length > 0 && (
        <div className="liquid-glass-dark text-white rounded-3xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold">
              Alert Stok Kritis ({alerts.length} bahan ≤ batas minimum)
            </p>
            <p className="text-zinc-300">
              {alerts
                .map((a) => `${a.name} (${a.stock} / min ${a.minStock} ${a.unit})`)
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Add Ingredient + Stock Movement */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {canEditMaster && (
          <form
            onSubmit={handleAddIngredient}
            className="liquid-glass rounded-3xl p-5 space-y-3"
          >
            <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Tambah Bahan Baku
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={ingName}
                onChange={(e) => setIngName(e.target.value)}
                placeholder="Nama (mis: Biji Kopi)"
                className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-sm text-zinc-950"
              />
              <input
                type="text"
                required
                value={ingUnit}
                onChange={(e) => setIngUnit(e.target.value)}
                placeholder="Satuan (gram, ml, pcs)"
                className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-sm text-zinc-950"
              />
              <input
                type="number"
                min={0}
                step="any"
                value={ingStock}
                onChange={(e) => setIngStock(e.target.value)}
                placeholder="Stok awal"
                className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-sm text-zinc-950"
              />
              <input
                type="number"
                min={0}
                step="any"
                value={ingMinStock}
                onChange={(e) => setIngMinStock(e.target.value)}
                placeholder="Stok minimum"
                className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-sm text-zinc-950"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
            >
              Simpan Bahan
            </button>
          </form>
        )}

        <form
          onSubmit={handleMovement}
          className="liquid-glass rounded-3xl p-5 space-y-3"
        >
          <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
            <Package className="w-4 h-4" /> Catat Mutasi Stok (Masuk / Waste /
            Opname)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={moveIngId}
              onChange={(e) => setMoveIngId(e.target.value)}
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-sm text-zinc-950"
            >
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.unit})
                </option>
              ))}
            </select>
            <select
              value={moveType}
              onChange={(e) =>
                setMoveType(e.target.value as 'in' | 'waste' | 'opname')
              }
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-sm text-zinc-950"
            >
              <option value="in">Barang Masuk (+)</option>
              <option value="waste">Waste / Rusak (-)</option>
              <option value="opname">Stok Opname (Set)</option>
            </select>
            <input
              type="number"
              required
              min={0}
              step="any"
              value={moveQty}
              onChange={(e) => setMoveQty(e.target.value)}
              placeholder="Jumlah"
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-sm text-zinc-950"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={moveNote}
              onChange={(e) => setMoveNote(e.target.value)}
              placeholder="Catatan (opsional)"
              className="flex-1 rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-sm text-zinc-950"
            />
            <button
              type="submit"
              disabled={saving || !moveIngId}
              className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
            >
              Catat
            </button>
          </div>
        </form>
      </div>

      {/* Ingredients Table */}
      <div className="liquid-glass rounded-3xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/[0.04] text-zinc-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Bahan Baku</th>
              <th className="px-4 py-3">Stok Saat Ini</th>
              <th className="px-4 py-3">Minimum</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {ingredients.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-6 text-center text-xs text-zinc-500"
                >
                  Belum ada data bahan baku.
                </td>
              </tr>
            ) : (
              ingredients.map((i) => (
                <tr key={i.id}>
                  <td className="px-4 py-3 font-semibold text-zinc-950">
                    {i.name}
                  </td>
                  <td className="px-4 py-3 text-zinc-900">
                    {i.stock} {i.unit}
                  </td>
                  <td className="px-4 py-3 text-zinc-500">
                    {i.minStock} {i.unit}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        i.isLow
                          ? 'bg-zinc-950 text-white'
                          : 'bg-white border border-black/10 text-zinc-700'
                      }`}
                    >
                      {i.isLow ? 'Kritis' : 'Aman'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Recipe Mapping */}
      <section className="liquid-glass rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-sm text-zinc-950">
            Resep per Menu (Auto-Deduct)
          </h3>
          <select
            value={selectedMenuId}
            onChange={(e) => setSelectedMenuId(e.target.value)}
            className="rounded-xl bg-white/80 border border-black/10 px-3 py-1.5 text-xs text-zinc-950"
          >
            {menus.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {canEditMaster && ingredients.length > 0 && (
          <form onSubmit={handleUpsertRecipe} className="flex flex-wrap gap-2">
            <select
              value={recipeIngId}
              onChange={(e) => setRecipeIngId(e.target.value)}
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950"
            >
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.unit})
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              min={0.001}
              step="any"
              value={recipeQty}
              onChange={(e) => setRecipeQty(e.target.value)}
              placeholder="Takaran per porsi"
              className="rounded-xl bg-white/80 border border-black/10 px-3 py-2 text-xs text-zinc-950 w-40"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold"
            >
              Simpan Resep
            </button>
          </form>
        )}

        <div className="divide-y divide-black/10 text-xs">
          {recipes.length === 0 ? (
            <p className="text-zinc-500 py-3">
              Menu ini belum memiliki resep bahan baku.
            </p>
          ) : (
            recipes.map((r) => (
              <div key={r.id} className="py-2 flex justify-between">
                <span className="font-semibold text-zinc-950">
                  {r.ingredientName}
                </span>
                <span className="text-zinc-600">
                  {r.qty} {r.unit} / porsi
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
