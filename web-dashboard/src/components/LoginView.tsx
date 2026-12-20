import { useState } from 'react';
import { Coffee, Loader2, Lock, Phone } from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
import { User } from '../lib/types';

interface LoginViewProps {
  onSuccess: (user: User) => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const [phone, setPhone] = useState('081100000001');
  const [pin, setPin] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(phone.trim(), pin.trim());
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#faf6f2]">
      <div className="w-full max-w-md bg-white rounded-3xl border border-espresso-100 shadow-sm p-8">
        <div className="w-14 h-14 rounded-2xl bg-espresso-900 text-amber-200 flex items-center justify-center mx-auto mb-4">
          <Coffee className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-center text-espresso-900">
          Cafe All-in-One
        </h1>
        <p className="text-xs text-center text-espresso-600 mt-1">
          Dashboard Operasional Owner, Manager, Kasir &amp; Barista
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-espresso-700 mb-1.5">
              Nomor HP Karyawan
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                placeholder="081100000001"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-espresso-200 text-sm focus:outline-none focus:ring-2 focus:ring-espresso-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-espresso-700 mb-1.5">
              PIN (6 digit)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-espresso-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                required
                placeholder="••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-espresso-200 text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-espresso-500"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-espresso-900 text-white text-sm font-semibold hover:bg-espresso-800 disabled:opacity-60 transition flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Masuk Dashboard
          </button>
        </form>

        <div className="mt-6 p-3.5 rounded-2xl bg-espresso-50 border border-espresso-100 text-[11px] text-espresso-700 space-y-1">
          <p className="font-semibold text-espresso-900">
            Akun Seed Default (PIN: 123456):
          </p>
          <p>Owner: 081100000001 · Manager: 081100000002</p>
          <p>Kasir: 081100000003 · Barista: 081100000004</p>
        </div>
      </div>
    </div>
  );
}
