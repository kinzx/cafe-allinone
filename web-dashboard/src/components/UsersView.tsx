import { useCallback, useEffect, useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import { User, UserRole } from '../lib/types';

export function UsersView() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-espresso-600 text-sm">
        <Loader2 className="w-5 h-5 animate-spin" /> Memuat data karyawan...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-espresso-900">
          Manajemen Karyawan
        </h2>
        <p className="text-xs text-espresso-500 mt-0.5">
          {users.length} karyawan terdaftar (Owner, Manager, Kasir, Barista)
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-espresso-100 p-5 shadow-sm space-y-3"
      >
        <h3 className="font-bold text-sm text-espresso-900 flex items-center gap-1.5">
          <UserPlus className="w-4 h-4" /> Tambah Karyawan Baru
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama lengkap"
            className="rounded-xl border border-espresso-200 px-3.5 py-2 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="rounded-xl border border-espresso-200 px-3.5 py-2 text-sm bg-white"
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
            className="rounded-xl border border-espresso-200 px-3.5 py-2 text-sm"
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
            className="rounded-xl border border-espresso-200 px-3.5 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-espresso-900 text-white text-xs font-semibold hover:bg-espresso-800 disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan Karyawan'}
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-espresso-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-espresso-50 text-espresso-700 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">No. HP</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-espresso-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-espresso-50/40">
                <td className="px-4 py-3 font-semibold text-espresso-900">
                  {u.name}
                </td>
                <td className="px-4 py-3 capitalize text-xs font-semibold text-espresso-700">
                  {u.role}
                </td>
                <td className="px-4 py-3 text-xs text-espresso-600">
                  {u.phone || '-'}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      u.active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {u.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(u)}
                    className="px-3 py-1 rounded-lg border border-espresso-200 text-xs font-semibold text-espresso-800 hover:bg-espresso-50"
                  >
                    {u.active ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
