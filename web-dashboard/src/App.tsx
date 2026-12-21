import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Coffee,
  LayoutGrid,
  Loader2,
  LogOut,
  Package,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { AuditLogsView } from './components/AuditLogsView';
import { CashSessionView } from './components/CashSessionView';
import { LiveOrdersView } from './components/LiveOrdersView';
import { LoginView } from './components/LoginView';
import { MenusView } from './components/MenusView';
import { PosCashierView } from './components/PosCashierView';
import { ReportsView } from './components/ReportsView';
import { ShiftsAttendanceView } from './components/ShiftsAttendanceView';
import { StockRecipesView } from './components/StockRecipesView';
import { TablesQrView } from './components/TablesQrView';
import { UsersView } from './components/UsersView';
import { api, getStoredToken, setStoredToken } from './lib/api';
import { User } from './lib/types';

type TabKey =
  | 'pos'
  | 'orders'
  | 'cash'
  | 'menus'
  | 'tables'
  | 'stock'
  | 'shifts'
  | 'reports'
  | 'audit'
  | 'users';

function playOrderChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // ignore autoplay restrictions before user gesture
  }
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('pos');
  const [liveBadgeCount, setLiveBadgeCount] = useState(0);
  const prevBadgeRef = useRef<number | null>(null);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then((me) => {
        setUser(me);
        if (me.role === 'barista') setActiveTab('orders');
      })
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  // Poll live order count for sidebar badge + notification chime
  useEffect(() => {
    if (!user) return;
    const canSeePos =
      user.role === 'owner' ||
      user.role === 'manager' ||
      user.role === 'kasir';

    let mounted = true;
    const poll = async () => {
      try {
        const [queue, pending] = await Promise.all([
          api.getBaristaQueue(),
          canSeePos ? api.getPendingPayments() : Promise.resolve([]),
        ]);
        if (!mounted) return;
        const count = queue.length + pending.length;
        if (prevBadgeRef.current !== null && count > prevBadgeRef.current) {
          playOrderChime();
        }
        prevBadgeRef.current = count;
        setLiveBadgeCount(count);
      } catch {
        // ignore transient polling errors
      }
    };

    poll();
    const timer = setInterval(poll, 5000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [user]);

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    prevBadgeRef.current = null;
    setLiveBadgeCount(0);
    setActiveTab('pos');
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center gap-2 text-zinc-700 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-zinc-950" /> Memeriksa
        sesi...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        onSuccess={(loggedUser) => {
          setUser(loggedUser);
          setActiveTab(loggedUser.role === 'barista' ? 'orders' : 'pos');
        }}
      />
    );
  }

  const isManagerOrOwner = user.role === 'owner' || user.role === 'manager';
  const canUsePos = isManagerOrOwner || user.role === 'kasir';

  const navItems: {
    key: TabKey;
    label: string;
    icon: typeof LayoutGrid;
    show: boolean;
    badge?: number;
  }[] = [
    { key: 'pos', label: 'POS Kasir', icon: ShoppingBag, show: canUsePos },
    {
      key: 'orders',
      label: 'Antrian & QR',
      icon: LayoutGrid,
      show: true,
      badge: liveBadgeCount,
    },
    { key: 'cash', label: 'Sesi Kasir', icon: Wallet, show: canUsePos },
    { key: 'menus', label: 'Menu & Harga', icon: UtensilsCrossed, show: true },
    { key: 'tables', label: 'Meja & QR', icon: QrCode, show: true },
    { key: 'stock', label: 'Stok & Resep', icon: Package, show: true },
    { key: 'shifts', label: 'Shift & Absen', icon: Calendar, show: true },
    {
      key: 'reports',
      label: 'Laporan',
      icon: BarChart3,
      show: isManagerOrOwner,
    },
    {
      key: 'audit',
      label: 'Audit Log',
      icon: ShieldCheck,
      show: isManagerOrOwner,
    },
    { key: 'users', label: 'Karyawan', icon: Users, show: isManagerOrOwner },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Dark Liquid Glass Sidebar */}
      <aside className="w-full md:w-64 liquid-glass-dark text-white flex flex-col shrink-0 md:m-4 md:rounded-3xl">
        <div className="p-5 flex items-center gap-3 border-b border-white/10">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 text-white flex items-center justify-center">
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight leading-tight">
              Cafe All-in-One
            </h1>
            <p className="text-[11px] text-zinc-400 capitalize">
              {user.name} · {user.role}
            </p>
          </div>
        </div>

        <nav className="p-3 flex md:flex-col gap-1.5 overflow-x-auto flex-1">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-semibold whitespace-nowrap transition ${
                    isActive
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                        isActive
                          ? 'bg-zinc-950 text-white'
                          : 'bg-white text-zinc-950'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center md:justify-start gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:bg-white/10 hover:text-white transition"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto">
        {activeTab === 'pos' && canUsePos && (
          <PosCashierView cashierName={user.name} />
        )}
        {activeTab === 'orders' && <LiveOrdersView role={user.role} />}
        {activeTab === 'cash' && canUsePos && <CashSessionView />}
        {activeTab === 'menus' && <MenusView role={user.role} />}
        {activeTab === 'tables' && <TablesQrView role={user.role} />}
        {activeTab === 'stock' && <StockRecipesView role={user.role} />}
        {activeTab === 'shifts' && <ShiftsAttendanceView role={user.role} />}
        {activeTab === 'reports' && isManagerOrOwner && <ReportsView />}
        {activeTab === 'audit' && isManagerOrOwner && <AuditLogsView />}
        {activeTab === 'users' && isManagerOrOwner && (
          <UsersView currentUser={user} />
        )}
      </main>
    </div>
  );
}
