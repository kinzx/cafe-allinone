import { useCallback, useEffect, useState } from 'react';
import { Loader2, Trash2, UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import { User, UserRole } from '../lib/types';

interface UsersViewProps {
  currentUser: User;
}

export function UsersView({ currentUser }: UsersViewProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const isOwner = currentUser.role === 'owner';

  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('barista');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const data = await api.getUsers();
      setUsers(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat karyawan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.createUser({
        name: name.trim(),
        role,
        phone: phone.trim(),
        pin: pin.trim(),
      });
      setName('');
      setPhone('');
      setPin('');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah karyawan');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: User) => {
    try {
      await api.updateUser(user.id, { active: !user.active });
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status');
    }
  };

  const handleDelete = async (user: User) => {
    const confirmed = window.confirm(
      `Hapus akun "${user.name}" (${user.role}) secara permanen? Riwayat transaksi dan log tetap tersimpan.`,
    );
    if (!confirmed) return;

    setDeletingId(user.id);
    setError(null);
    try {
      await api.deleteUser(user.id);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus akun');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-zinc-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memuat data
        karyawan...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-zinc-950">
          Manajemen Karyawan
        </h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          {users.length} karyawan terdaftar (Owner, Manager, Kasir, Barista)
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-zinc-950 text-white text-xs">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="liquid-glass rounded-3xl p-5 space-y-3"
      >
        <h3 className="font-bold text-sm text-zinc-950 flex items-center gap-1.5">
          <UserPlus className="w-4 h-4" /> Tambah Karyawan Baru
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama lengkap"
            className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
          >
            <option value="barista">Barista</option>
            <option value="kasir">Kasir</option>
            <option value="manager">Manager</option>
            <option value="owner">Owner</option>
          </select>
          <input
            type="text"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="No. HP (08xxxxxxxxxx)"
            className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
          />
          <input
            type="password"
            required
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="PIN 6 digit"
            className="rounded-xl bg-white/80 border border-black/10 px-3.5 py-2 text-sm text-zinc-950"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan Karyawan'}
        </button>
      </form>

      <div className="liquid-glass rounded-3xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-black/[0.04] text-zinc-600 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">No. HP</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-white/50">
                <td className="px-4 py-3 font-semibold text-zinc-950">
                  {u.name}
                </td>
                <td className="px-4 py-3 capitalize text-xs font-semibold text-zinc-700">
                  {u.role}
                </td>
                <td className="px-4 py-3 text-xs text-zinc-600">
                  {u.phone || '-'}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      u.active
                        ? 'bg-zinc-950 text-white'
                        : 'bg-zinc-200 text-zinc-600'
                    }`}
                  >
                    {u.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(u)}
                      className="px-3 py-1 rounded-xl liquid-pill text-xs font-semibold text-zinc-900 hover:bg-white"
                    >
                      {u.active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    {isOwner && u.id !== currentUser.id && (
                      <button
                        type="button"
                        disabled={deletingId === u.id}
                        onClick={() => handleDelete(u)}
                        title="Hapus akun (khusus Owner)"
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50"
                      >
                        {deletingId === u.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        Hapus
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
