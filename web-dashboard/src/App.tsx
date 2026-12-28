import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Coffee,
  LayoutGrid,
  Loader2,
  LogOut,
  MessageSquareText,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  QrCode,
  Settings,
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
import { FeedbackView } from './components/FeedbackView';
import { LiveOrdersView } from './components/LiveOrdersView';
import { LoginView } from './components/LoginView';
import { MenusView } from './components/MenusView';
import { PosCashierView } from './components/PosCashierView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { ShiftsAttendanceView } from './components/ShiftsAttendanceView';
import { StockRecipesView } from './components/StockRecipesView';
import { TablesQrView } from './components/TablesQrView';
import {
  ThermalReceiptData,
  ThermalReceiptModal,
} from './components/ThermalReceiptModal';
import { UsersView } from './components/UsersView';
import { api, getStoredToken, setStoredToken } from './lib/api';
import { formatRupiah, shortOrderCode } from './lib/format';
import { getPrinterSettings, useUiSettings } from './lib/settings';
import { useTheme } from './lib/theme';
import { Order, User } from './lib/types';

interface PaymentPopupItem {
  id: string;
  orderId: string;
  order: Order;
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
  | 'feedback'
  | 'audit'
  | 'users'
  | 'settings';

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
  const { settings: uiSettings, updateSettings: updateUiSettings } =
    useUiSettings();
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('pos');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [liveBadgeCount, setLiveBadgeCount] = useState(0);
  const [paymentPopups, setPaymentPopups] = useState<PaymentPopupItem[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<{
    data: ThermalReceiptData;
    autoPrint: boolean;
  } | null>(null);
  const prevBadgeRef = useRef<number | null>(null);
  const seenPaidIdsRef = useRef<Set<string> | null>(null);

  const openOrderReceipt = (
    order: Order,
    methodLabel: string,
    cashierName: string,
    autoPrint = false,
  ) => {
    setActiveReceipt({
      data: {
        order,
        methodLabel,
        tableLabel: order.tableNumber ? `Meja ${order.tableNumber}` : 'Takeaway',
        cashierName,
      },
      autoPrint,
    });
  };

  const pushPaymentPopup = (order: Order, sourceLabel?: string) => {
    const code = shortOrderCode(order.id);
    const tablePart = order.tableNumber ? `Meja ${order.tableNumber}` : 'Takeaway';
    const customerPart = order.customerName || 'Guest';
    const item: PaymentPopupItem = {
      id: `${order.id}-${Date.now()}`,
      orderId: order.id,
      order,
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
    }, 10000);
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
      user.role === 'kasir' ||
      user.role === 'barista';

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
              if (getPrinterSettings().autoPrint) {
                openOrderReceipt(
                  order,
                  order.source === 'qr' ? 'QRIS' : 'KASIR',
                  user.name,
                  true,
                );
              }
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
  const canUsePos =
    isManagerOrOwner || user.role === 'kasir' || user.role === 'barista';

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
      key: 'feedback',
      label: 'Kritik & Saran',
      icon: MessageSquareText,
      show: isManagerOrOwner,
    },
    {
      key: 'audit',
      label: 'Audit Log',
      icon: ShieldCheck,
      show: isManagerOrOwner,
    },
    { key: 'users', label: 'Karyawan', icon: Users, show: isManagerOrOwner },
    { key: 'settings', label: 'Pengaturan', icon: Settings, show: true },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Mobile Sidebar Backdrop */}
      <div
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-30 bg-black/50 backdrop-blur-sm transition-opacity duration-200 md:hidden ${
          sidebarOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Dark Liquid Glass Sidebar (Slide drawer on mobile, minimalist icon rail when collapsed on desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 max-w-[82vw] liquid-glass-dark text-white flex flex-col shrink-0 transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:sticky md:top-3 lg:top-4 md:h-[calc(100vh-1.5rem)] lg:h-[calc(100vh-2rem)] md:rounded-3xl md:translate-x-0 md:m-3 lg:m-4 overflow-hidden ${
          sidebarOpen
            ? 'translate-x-0 opacity-100 md:w-60 lg:w-64'
            : '-translate-x-full pointer-events-none md:pointer-events-auto md:w-[72px]'
        }`}
      >
        <div className="flex flex-col h-full w-full">
          {/* Header: Brand + Collapse / Minimalist Expand button */}
          <div
            className={`p-3.5 flex items-center border-b border-white/10 ${
              sidebarOpen
                ? 'justify-between gap-2'
                : 'md:justify-center justify-between gap-2'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                if (!sidebarOpen) setSidebarOpen(true);
              }}
              title={sidebarOpen ? 'Cafe All-in-One' : 'Buka Sidebar'}
              aria-label={sidebarOpen ? 'Cafe All-in-One' : 'Buka Sidebar'}
              className={`flex items-center gap-3 min-w-0 text-left ${
                sidebarOpen ? 'cursor-default' : 'md:justify-center cursor-pointer active:scale-95 transition-transform'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 text-white flex items-center justify-center shrink-0 hover:bg-white/15 transition-colors">
                {sidebarOpen ? (
                  <Coffee className="w-5 h-5" />
                ) : (
                  <PanelLeftOpen className="w-5 h-5" />
                )}
              </div>
              <div
                className={`min-w-0 transition-opacity duration-200 ${
                  sidebarOpen ? 'opacity-100' : 'md:hidden opacity-0'
                }`}
              >
                <h1 className="font-bold text-sm tracking-tight leading-tight truncate">
                  Cafe All-in-One
                </h1>
                <p className="text-[11px] text-zinc-400 capitalize truncate">
                  {user.name} · {user.role}
                </p>
              </div>
            </button>
            {sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                title="Perkecil Sidebar"
                aria-label="Perkecil Sidebar"
                className="p-1.5 rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white active:scale-[0.96] transition-all duration-150 shrink-0"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Nav Items */}
          <nav className="p-2.5 flex flex-col gap-1.5 overflow-y-auto overflow-x-hidden flex-1">
            {navItems
              .filter((item) => item.show)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    title={!sidebarOpen ? item.label : undefined}
                    aria-label={item.label}
                    onClick={() => {
                      setActiveTab(item.key);
                      if (window.innerWidth < 768) setSidebarOpen(false);
                    }}
                    className={`relative flex items-center rounded-2xl text-xs font-semibold whitespace-nowrap active:scale-[0.97] transition-all duration-150 ${
                      sidebarOpen
                        ? 'justify-between gap-2 px-3.5 py-2.5'
                        : 'md:justify-center md:px-0 md:py-2.5 md:w-12 md:h-11 md:mx-auto justify-between gap-2 px-3.5 py-2.5'
                    } ${
                      isActive
                        ? 'bg-white text-zinc-950 shadow-sm'
                        : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span
                        className={`truncate ${
                          sidebarOpen ? 'inline' : 'md:hidden inline'
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                          sidebarOpen
                            ? ''
                            : 'md:absolute md:top-0.5 md:right-0.5 md:min-w-[16px] md:h-4 md:text-[9px]'
                        } ${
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

          {/* Footer Actions */}
          <div className="p-2.5 border-t border-white/10 space-y-1">
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
              className={`w-full flex items-center rounded-xl text-xs font-semibold text-zinc-300 hover:bg-white/10 hover:text-white active:scale-[0.97] transition-all duration-150 ${
                sidebarOpen
                  ? 'justify-start gap-2.5 px-3.5 py-2'
                  : 'md:justify-center md:px-0 md:w-12 md:h-10 md:mx-auto justify-start gap-2.5 px-3.5 py-2'
              }`}
            >
              {isDark ? (
                <Sun className="w-[18px] h-[18px] shrink-0" />
              ) : (
                <Moon className="w-[18px] h-[18px] shrink-0" />
              )}
              <span className={sidebarOpen ? 'inline' : 'md:hidden inline'}>
                {isDark ? 'Mode Terang' : 'Mode Gelap'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title={!sidebarOpen ? 'Keluar' : undefined}
              aria-label="Keluar"
              className={`w-full flex items-center rounded-xl text-xs font-semibold text-zinc-400 hover:bg-white/10 hover:text-white active:scale-[0.97] transition-all duration-150 ${
                sidebarOpen
                  ? 'justify-start gap-2.5 px-3.5 py-2'
                  : 'md:justify-center md:px-0 md:w-12 md:h-10 md:mx-auto justify-start gap-2.5 px-3.5 py-2'
              }`}
            >
              <LogOut className="w-[18px] h-[18px] shrink-0" />
              <span className={sidebarOpen ? 'inline' : 'md:hidden inline'}>
                Keluar
              </span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content — Full fluid width with clean padding */}
      <main className="flex-1 min-w-0 p-4 md:p-5 lg:p-6 w-full transition-all duration-200">
        {!sidebarOpen && (
          <div className="mb-3 flex items-center gap-2 md:hidden animate-fade-in">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              title="Buka Menu Sidebar"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl liquid-glass-dark text-white text-xs font-semibold hover:bg-zinc-800 active:scale-[0.98] transition-all duration-150"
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
              className={`p-2 rounded-2xl liquid-pill hover:bg-white active:scale-[0.98] transition-all duration-150 ${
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
              cashierName={user.name}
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
          {activeTab === 'shifts' && (
            <ShiftsAttendanceView role={user.role} currentUserId={user.id} />
          )}
          {activeTab === 'reports' && isManagerOrOwner && <ReportsView />}
          {activeTab === 'feedback' && isManagerOrOwner && <FeedbackView />}
          {activeTab === 'audit' && isManagerOrOwner && <AuditLogsView />}
          {activeTab === 'users' && isManagerOrOwner && (
            <UsersView currentUser={user} />
          )}
          {activeTab === 'settings' && (
            <SettingsView
              uiSettings={uiSettings}
              onUpdateUiSettings={updateUiSettings}
            />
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
              className="animate-toast-in pointer-events-auto liquid-glass-dark text-white rounded-2xl p-4 shadow-2xl border border-white/15 flex items-start gap-3"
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
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        openOrderReceipt(
                          popup.order,
                          popup.order.source === 'qr' ? 'QRIS' : 'KASIR',
                          user.name,
                          false,
                        );
                        setPaymentPopups((prev) =>
                          prev.filter((p) => p.id !== popup.id),
                        );
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/15 border border-white/20 text-white text-[10px] font-bold hover:bg-white/25 transition"
                    >
                      <Printer className="w-3 h-3" />
                      Nota
                    </button>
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
                      Antrian
                    </button>
                  </div>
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

      {activeReceipt && (
        <ThermalReceiptModal
          receipt={activeReceipt.data}
          autoPrint={activeReceipt.autoPrint}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
