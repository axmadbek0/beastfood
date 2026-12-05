import { useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  Settings,
  UtensilsCrossed,
} from 'lucide-react';
import LiveOrdersKanban from './components/LiveOrdersKanban';
import MenuManager from './components/MenuManager';
import SettingsView from './components/SettingsView';
import StatsDashboard from './components/StatsDashboard';

const TABS = [
  { id: 'orders', label: 'Jonli Buyurtmalar', shortLabel: 'Buyurtmalar', icon: ClipboardList },
  { id: 'menu', label: 'Menyu va Stop-list', shortLabel: 'Menyu', icon: UtensilsCrossed },
  { id: 'stats', label: 'Statistika', shortLabel: 'Statistika', icon: BarChart3 },
  { id: 'settings', label: 'Sozlamalar', shortLabel: 'Sozlamalar', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('orders');
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200/80 p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold text-lg shadow-xs">
              🍔
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">BeastFood</h1>
              <p className="text-[11px] text-slate-400 font-medium">Admin Dashboard</p>
            </div>
          </div>

          <nav className="hidden md:flex md:flex-col gap-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                    isActive
                      ? 'bg-orange-50 text-orange-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:block px-2 pt-4 border-t border-slate-100 text-[11px] text-slate-400">
          Faqat naqd pul to'lovi • 2026
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 md:p-6 md:pb-6 overflow-y-auto">
        {activeTab === 'orders' && <LiveOrdersKanban onToast={showToast} />}
        {activeTab === 'menu' && <MenuManager onToast={showToast} />}
        {activeTab === 'stats' && <StatsDashboard onToast={showToast} />}
        {activeTab === 'settings' && <SettingsView onToast={showToast} />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-2 py-1.5 grid grid-cols-4 gap-1 shadow-lg">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition ${
                isActive
                  ? 'bg-orange-50 text-orange-600'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[11px] font-medium leading-none truncate max-w-full">
                {tab.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-20 md:bottom-5 right-4 md:right-5 z-50 px-4 py-2.5 rounded-xl text-sm font-medium shadow-lg border ${
            toast.type === 'error'
              ? 'bg-red-600 text-white border-red-700'
              : toast.type === 'info'
              ? 'bg-slate-900 text-white border-slate-800'
              : 'bg-emerald-600 text-white border-emerald-700'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
