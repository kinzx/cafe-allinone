import { useEffect, useState } from 'react';
import {
  Coffee,
  LayoutGrid,
  Loader2,
  LogOut,
  QrCode,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { LiveOrdersView } from './components/LiveOrdersView';
import { LoginView } from './components/LoginView';
import { MenusView } from './components/MenusView';
import { TablesQrView } from './components/TablesQrView';
import { UsersView } from './components/UsersView';
import { api, getStoredToken, setStoredToken } from './lib/api';
import { User } from './lib/types';

type TabKey = 'orders' | 'menus' | 'tables' | 'users';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('orders');

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then(setUser)
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
    setActiveTab('orders');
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
    return <LoginView onSuccess={setUser} />;
  }

  const canManageUsers = user.role === 'owner' || user.role === 'manager';

  const navItems: {
    key: TabKey;
    label: string;
    icon: typeof LayoutGrid;
    show: boolean;
  }[] = [
    { key: 'orders', label: 'Antrian & Kasir', icon: LayoutGrid, show: true },
    { key: 'menus', label: 'Menu & Harga', icon: UtensilsCrossed, show: true },
    { key: 'tables', label: '22 Meja & QR', icon: QrCode, show: true },
    { key: 'users', label: 'Karyawan', icon: Users, show: canManageUsers },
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
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-xs font-semibold whitespace-nowrap transition ${
                    isActive
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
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
        {activeTab === 'orders' && <LiveOrdersView role={user.role} />}
        {activeTab === 'menus' && <MenusView role={user.role} />}
        {activeTab === 'tables' && <TablesQrView role={user.role} />}
        {activeTab === 'users' && canManageUsers && <UsersView />}
      </main>
    </div>
  );
}
