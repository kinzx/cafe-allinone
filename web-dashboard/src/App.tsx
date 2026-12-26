import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Coffee,
  LayoutGrid,
  Loader2,
  LogOut,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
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
import { formatRupiah, shortOrderCode } from './lib/format';
import { useTheme } from './lib/theme';
import { Order, User } from './lib/types';

interface PaymentPopupItem {
  id: string;
  orderId: string;
  title: string;
  subtitle: string;
  total: number;
}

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
  const { isDark, toggleTheme } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('pos');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [liveBadgeCount, setLiveBadgeCount] = useState(0);
  const [paymentPopups, setPaymentPopups] = useState<PaymentPopupItem[]>([]);
  const prevBadgeRef = useRef<number | null>(null);
  const seenPaidIdsRef = useRef<Set<string> | null>(null);

  const pushPaymentPopup = (order: Order, sourceLabel?: string) => {
    const code = shortOrderCode(order.id);
    const tablePart = order.tableNumber ? `Meja ${order.tableNumber}` : 'Takeaway';
    const customerPart = order.customerName || 'Guest';
    const item: PaymentPopupItem = {
      id: `${order.id}-${Date.now()}`,
      orderId: order.id,
      title: sourceLabel || 'Pembayaran Berhasil',
      subtitle: `${code} · ${tablePart} · ${customerPart}`,
      total: order.total,
    };
    playOrderChime();
    setPaymentPopups((prev) => {
      if (prev.some((p) => p.orderId === order.id)) return prev;
      return [item, ...prev].slice(0, 3);
    });
    window.setTimeout(() => {
      setPaymentPopups((prev) => prev.filter((p) => p.id !== item.id));
    }, 8000);
  };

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

        if (seenPaidIdsRef.current === null) {
          seenPaidIdsRef.current = new Set(queue.map((o) => o.id));
        } else {
          for (const order of queue) {
            if (!seenPaidIdsRef.current.has(order.id)) {
              seenPaidIdsRef.current.add(order.id);
              pushPaymentPopup(order, 'Pembayaran Berhasil · Masuk Antrian');
            }
          }
        }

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
    seenPaidIdsRef.current = null;
    setPaymentPopups([]);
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
      {/* Dark Liquid Glass Sidebar (Collapsible) */}
      {sidebarOpen && (
        <aside className="anim-slide-in-left w-full md:w-60 lg:w-64 liquid-glass-dark text-white flex flex-col shrink-0 md:m-3 lg:m-4 md:rounded-3xl md:sticky md:top-4 md:max-h-[calc(100vh-2rem)]">
          <div className="p-4 flex items-center justify-between gap-2 border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 text-white flex items-center justify-center shrink-0">
                <Coffee className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-bold text-sm tracking-tight leading-tight truncate">
                  Cafe All-in-One
                </h1>
                <p className="text-[11px] text-zinc-400 capitalize truncate">
                  {user.name} · {user.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              title="Tutup Sidebar"
              aria-label="Tutup Sidebar"
              className="p-1.5 rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white transition shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-3 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto flex-1">
            {navItems
              .filter((item) => item.show)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      if (window.innerWidth < 1024) setSidebarOpen(false);
                    }}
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

          <div className="p-3 border-t border-white/10 space-y-1">
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              className="w-full flex items-center justify-center md:justify-start gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:bg-white/10 hover:text-white transition"
            >
              {isDark ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
              {isDark ? 'Mode Terang' : 'Mode Gelap'}
            </button>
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
      )}

      {/* Main Content */}
      <main
        className={`flex-1 min-w-0 p-4 md:p-5 w-full mx-auto ${
          activeTab === 'pos' ? 'max-w-none' : 'max-w-6xl'
        }`}
      >
        {!sidebarOpen && (
          <div className="mb-3 flex items-center gap-2 anim-fade-in">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              title="Buka Menu Sidebar"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 transition"
            >
              <PanelLeftOpen className="w-4 h-4" />
              Menu
              {liveBadgeCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-white text-zinc-950 text-[10px] font-bold flex items-center justify-center">
                  {liveBadgeCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              className={`p-2 rounded-2xl liquid-pill hover:bg-white transition ${
                isDark ? 'text-zinc-100' : 'text-zinc-950'
              }`}
            >
              {isDark ? (
                <Sun className="w-4 h-4" strokeWidth={2} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={2} />
              )}
            </button>
            <span className="text-xs text-zinc-500 capitalize">
              {user.name} · {user.role}
            </span>
          </div>
        )}
        <div key={activeTab} className="anim-fade-up">
          {activeTab === 'pos' && canUsePos && (
            <PosCashierView
              cashierName={user.name}
              onPaymentSuccess={(order) => {
                seenPaidIdsRef.current?.add(order.id);
                pushPaymentPopup(order, 'Pembayaran POS Berhasil');
              }}
            />
          )}
          {activeTab === 'orders' && (
            <LiveOrdersView
              role={user.role}
              onPaymentConfirmed={(order) => {
                seenPaidIdsRef.current?.add(order.id);
                pushPaymentPopup(order, 'Pembayaran Kasir Dikonfirmasi');
              }}
            />
          )}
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
        </div>
      </main>

      {/* Payment Success Popup Notifications */}
      {paymentPopups.length > 0 && (
        <div
          className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 w-[min(92vw,340px)] pointer-events-none"
          aria-live="polite"
        >
          {paymentPopups.map((popup) => (
            <div
              key={popup.id}
              className="anim-slide-in-right pointer-events-auto liquid-glass-dark text-white rounded-2xl p-4 shadow-2xl border border-white/15 flex items-start gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-white text-zinc-950 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold leading-tight">{popup.title}</p>
                <p className="text-[11px] text-zinc-300 mt-0.5 truncate">
                  {popup.subtitle}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    {formatRupiah(popup.total)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('orders');
                      setPaymentPopups((prev) =>
                        prev.filter((p) => p.id !== popup.id),
                      );
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white text-zinc-950 text-[10px] font-bold hover:bg-zinc-200 transition"
                  >
                    Lihat Antrian
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPaymentPopups((prev) =>
                    prev.filter((p) => p.id !== popup.id),
                  )
                }
                aria-label="Tutup pemberitahuan"
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
