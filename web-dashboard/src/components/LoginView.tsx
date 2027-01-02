import { useEffect, useState } from 'react';
import {
  Coffee,
  Loader2,
  Lock,
  Moon,
  Phone,
  Sun,
  UserRound,
} from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
import { useTheme } from '../lib/theme';
import { User } from '../lib/types';

interface LoginViewProps {
  onSuccess: (user: User) => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const { isDark, toggleTheme } = useTheme();
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Login state
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');

  // First-time owner setup state
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPin, setOwnerPin] = useState('');
  const [ownerPinConfirm, setOwnerPinConfirm] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getSetupStatus()
      .then((res) => {
        if (active) setNeedsSetup(Boolean(res.needsSetup));
      })
      .catch(() => {
        if (active) setNeedsSetup(false);
      })
      .finally(() => {
        if (active) setCheckingSetup(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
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

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (ownerPin.trim() !== ownerPinConfirm.trim()) {
      setError('Konfirmasi PIN tidak cocok');
      return;
    }
    setLoading(true);
    try {
      const res = await api.setupOwner({
        name: ownerName.trim(),
        phone: ownerPhone.trim(),
        pin: ownerPin.trim(),
      });
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup akun gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative">
      <button
        type="button"
        onClick={toggleTheme}
        title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
        aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
        className={`fixed top-5 right-5 z-20 p-2.5 rounded-2xl liquid-pill hover:bg-white transition ${
          isDark ? 'text-zinc-100' : 'text-zinc-950'
        }`}
      >
        {isDark ? (
          <Sun className="w-4 h-4" strokeWidth={2} />
        ) : (
          <Moon className="w-4 h-4" strokeWidth={2} />
        )}
      </button>

      <div className="w-full max-w-md liquid-glass rounded-[2rem] p-8">
        <div className="w-14 h-14 rounded-2xl liquid-glass-dark text-white flex items-center justify-center mx-auto mb-4">
          <Coffee className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-center text-zinc-950">
          Cafe All-in-One
        </h1>

        {checkingSetup ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-zinc-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            Memeriksa status sistem...
          </div>
        ) : needsSetup ? (
          <>
            <p className="text-xs text-center text-zinc-500 mt-1">
              Database masih kosong. Buat akun <strong>Owner</strong> pertama
              untuk mulai menggunakan sistem.
            </p>

            <form onSubmit={handleSetupSubmit} className="mt-7 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Nama Owner
                </label>
                <div className="relative">
                  <UserRound className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    required
                    minLength={2}
                    placeholder="mis: Budi Santoso"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/80 border border-black/10 text-sm text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Nomor HP Owner
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    required
                    placeholder="08xxxxxxxxxx"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/80 border border-black/10 text-sm text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    PIN (6 digit)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={ownerPin}
                      onChange={(e) => setOwnerPin(e.target.value)}
                      required
                      placeholder="••••••"
                      className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/80 border border-black/10 text-sm tracking-widest text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                    Ulangi PIN
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={ownerPinConfirm}
                      onChange={(e) => setOwnerPinConfirm(e.target.value)}
                      required
                      placeholder="••••••"
                      className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white/80 border border-black/10 text-sm tracking-widest text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-zinc-950 text-white text-xs">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl liquid-glass-dark text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-60 transition flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Buat Akun Owner &amp; Mulai
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="text-xs text-center text-zinc-500 mt-1">
              Dashboard Operasional Owner, Manager, Kasir &amp; Barista
            </p>

            <form onSubmit={handleLoginSubmit} className="mt-7 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Nomor HP Karyawan
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    placeholder="08xxxxxxxxxx"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/80 border border-black/10 text-sm text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  PIN (6 digit)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    required
                    placeholder="••••••"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white/80 border border-black/10 text-sm tracking-widest text-zinc-950 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-zinc-950 text-white text-xs">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl liquid-glass-dark text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-60 transition flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Masuk Dashboard
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
