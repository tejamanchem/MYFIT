import React, { useEffect, useState } from 'react';
import {
  Home, Users, MessageSquare, Camera, HeartPulse, Utensils, FolderOpen,
  Compass, Calendar, Bot, CreditCard, Smartphone, Globe, Settings,
  ChevronDown, ChevronRight, Gift, MessageCircle, Sparkles, Radio,
} from 'lucide-react';
import { api, useLiveEvents } from '../lib/api';
import { DashboardSummary } from '../lib/types';
import { MyFitLogo } from '../components/MediaAssets';
import { Toast } from '../components/UI';
import { HomePage } from './pages/HomePage';
import { ClientsPage } from './pages/ClientsPage';
import { MessagesPage } from './pages/MessagesPage';
import { CheckInsPage } from './pages/CheckInsPage';
import { FitnessPage } from './pages/FitnessPage';
import { NutritionPage } from './pages/NutritionPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { ExplorePage } from './pages/ExplorePage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { LiveSessionsPage } from './pages/LiveSessionsPage';
import { SmartFlowPage } from './pages/SmartFlowPage';
import { PaymentPlansPage } from './pages/PaymentPlansPage';
import { ClientAppPreview } from './pages/ClientAppPreview';
import { WebsitePage } from './pages/WebsitePage';
import { SettingsPage } from './pages/SettingsPage';

type NavItem = {
  id: string;
  label: string;
  icon: any;
  badgeKey?: 'check_ins' | 'messages';
  sparkle?: boolean;
  children?: { id: string; label: string; dot?: string }[];
};

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  {
    id: 'clients',
    label: 'Clients',
    icon: Users,
    children: [
      { id: 'lead', label: 'Leads', dot: 'bg-blue-400' },
      { id: 'plans_to_assign', label: 'Plans To Assign', dot: 'bg-amber-400' },
      { id: 'active', label: 'Active Clients', dot: 'bg-emerald-400' },
      { id: 'inactive', label: 'Inactive Clients', dot: 'bg-rose-400' },
    ],
  },
  {
    id: 'messages',
    label: 'Messages',
    icon: MessageSquare,
    badgeKey: 'messages',
    children: [
      { id: 'direct', label: 'Direct Messages' },
      { id: 'broadcast', label: 'Broadcast' },
      { id: 'configuration', label: 'Configuration' },
    ],
  },
  { id: 'check-ins', label: 'Check-ins', icon: Camera, badgeKey: 'check_ins' },
  {
    id: 'fitness',
    label: 'Fitness',
    icon: HeartPulse,
    sparkle: true,
    children: [
      { id: 'exercises', label: 'Exercises' },
      { id: 'workouts', label: 'Workouts' },
      { id: 'cardio', label: 'Cardio' },
      { id: 'schedules', label: 'Schedules' },
    ],
  },
  {
    id: 'nutrition',
    label: 'Nutrition',
    icon: Utensils,
    children: [
      { id: 'food-items', label: 'Food Items' },
      { id: 'recipes', label: 'Recipes' },
      { id: 'meal-plans', label: 'Meal Plans' },
      { id: 'supplements', label: 'Supplements' },
      { id: 'supplement-plans', label: 'Supplement Plans' },
      { id: 'meal-schedules', label: 'Meal Schedules' },
      { id: 'unit-settings', label: '1-for-1 Settings' },
    ],
  },
  { id: 'resources', label: 'Resources', icon: FolderOpen },
  {
    id: 'explore',
    label: 'Explore',
    icon: Compass,
    children: [
      { id: 'workouts', label: 'Workouts' },
      { id: 'nutrition', label: 'Nutrition' },
      { id: 'resources', label: 'Resources' },
      { id: 'configuration', label: 'Configuration' },
    ],
  },
  {
    id: 'appointments',
    label: 'Appointments',
    icon: Calendar,
    children: [
      { id: 'calendar', label: 'Calendar' },
      { id: 'classes', label: 'Classes' },
      { id: 'one_on_one', label: '1-on-1 Sessions' },
      { id: 'locations', label: 'Locations' },
      { id: 'configuration', label: 'Configuration' },
    ],
  },
  { id: 'live-sessions', label: 'Live Sessions', icon: Radio },
  { id: 'smart-flow', label: 'Smart Flow', icon: Bot },
  { id: 'payment-plans', label: 'Payment Plans', icon: CreditCard },
  { id: 'client-app', label: 'Client App', icon: Smartphone },
  { id: 'website', label: 'Website', icon: Globe },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function WebApp() {
  const [route, setRoute] = useState('home');
  const [subTab, setSubTab] = useState<string>('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ clients: false, fitness: false, nutrition: false });
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [chatClientId, setChatClientId] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadDashboard = () => api.get<DashboardSummary>('/dashboard').then(setDashboard).catch(() => {});

  useEffect(() => {
    loadDashboard();
  }, []);

  useLiveEvents(() => {
    loadDashboard();
  });

  const toast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 2800);
  };

  const navigate = (nextRoute: string, nextSub?: string) => {
    setRoute(nextRoute);
    const navDef = NAV_ITEMS.find((n) => n.id === nextRoute);
    if (navDef?.children) {
      setExpanded((e) => ({ ...e, [nextRoute]: true }));
      setSubTab(nextSub || navDef.children[0].id);
    } else {
      setSubTab('');
    }
  };

  const openChatWith = (cid: number) => {
    setChatClientId(cid);
    navigate('messages', 'direct');
  };

  const bannerCopy =
    route === 'fitness' || route === 'nutrition'
      ? 'Unlimited content uploads are yours to explore. Upload and organize your materials.'
      : 'Explore our full suite of features during your trial. Upgrade anytime you\'re ready!';

  return (
    <div className="min-h-screen flex bg-surface">
      {/* Dark Slate Sidebar matching FitBudd Screenshots 5–8 */}
      <aside className="w-[232px] shrink-0 bg-sidebar text-slate-300 flex flex-col sticky top-0 h-screen select-none z-20">
        <div className="px-5 py-4 flex items-center justify-between border-b border-white/5">
          <button onClick={() => navigate('home')}>
            <MyFitLogo size={28} light />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto sidebar-scroll py-3 px-2.5 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            const isOpen = !!expanded[item.id];
            const badgeCount = item.badgeKey ? dashboard?.kpis?.[item.badgeKey] || 0 : 0;

            return (
              <div key={item.id}>
                <button
                  onClick={() => {
                    if (item.children) {
                      if (active) {
                        setExpanded((e) => ({ ...e, [item.id]: !e[item.id] }));
                      } else {
                        navigate(item.id, item.id === 'clients' ? 'active' : item.children[0].id);
                      }
                    } else {
                      navigate(item.id);
                    }
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition ${
                    active && !item.children
                      ? 'bg-sidebar-active text-white font-semibold'
                      : active
                      ? 'bg-sidebar-hover text-white font-semibold'
                      : 'text-slate-300 hover:bg-sidebar-hover hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                  <span className="flex-1 text-left truncate flex items-center gap-1.5">
                    {item.label}
                    {item.sparkle && <Sparkles className="w-3 h-3 text-violet-400" />}
                  </span>
                  {badgeCount > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-blue-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {badgeCount}
                    </span>
                  )}
                  {item.children && (
                    isOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                  )}
                </button>

                {item.children && isOpen && (
                  <div className="mt-0.5 ml-4 pl-3 border-l border-white/10 space-y-0.5 py-1">
                    {item.children.map((ch) => {
                      const subActive = active && subTab === ch.id;
                      return (
                        <button
                          key={ch.id}
                          onClick={() => { setRoute(item.id); setSubTab(ch.id); }}
                          className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs transition ${
                            subActive ? 'text-white font-semibold bg-white/10' : 'text-slate-400 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {ch.dot && <span className={`w-1.5 h-1.5 rounded-full ${ch.dot}`} />}
                          <span className="truncate">{ch.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <button
            onClick={() => toast('Referral link copied: myfit.app/refer/teja')}
            className="w-full py-2 px-3 rounded-xl bg-sidebar-dark hover:bg-white/10 text-xs font-semibold text-white flex items-center justify-center gap-2 transition"
          >
            <Gift className="w-3.5 h-3.5 text-coral-400" /> Refer &amp; Earn
          </button>
          <div className="flex items-center gap-2 px-1">
            <div className="w-8 h-8 rounded-full bg-coral-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
              TS
            </div>
            <button
              onClick={() => navigate('messages', 'direct')}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-slate-200 flex items-center justify-center gap-1.5 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Chat with us
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Trial Banner matching Screenshots 5–8 */}
        <header className="h-[52px] shrink-0 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-4 sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold shrink-0">
              In Trial
            </span>
            <span className="text-xs text-slate-700 truncate">{bannerCopy}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-semibold text-slate-700 hidden sm:inline">
              Trial Ends in {dashboard?.settings?.trial_days_left ?? 30} Days
            </span>
            <a
              href="/mobile.html"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-coral-50 hover:bg-coral-100 text-coral-600 text-xs font-bold transition"
            >
              <Smartphone className="w-3.5 h-3.5" /> Mobile App
            </a>
            <button
              onClick={() => navigate('payment-plans')}
              className="px-3.5 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold transition"
            >
              Upgrade Now
            </button>
          </div>
        </header>

        <main className="flex-1 min-h-0">
          {route === 'home' && <HomePage data={dashboard} onNavigate={navigate} />}
          {route === 'clients' && <ClientsPage subTab={subTab} onSubTabChange={setSubTab} onOpenChat={openChatWith} toast={toast} />}
          {route === 'messages' && <MessagesPage subTab={subTab} onSubTabChange={setSubTab} initialClientId={chatClientId} toast={toast} />}
          {route === 'check-ins' && <CheckInsPage toast={toast} />}
          {route === 'fitness' && <FitnessPage subTab={subTab} onSubTabChange={setSubTab} toast={toast} />}
          {route === 'nutrition' && <NutritionPage subTab={subTab} onSubTabChange={setSubTab} toast={toast} />}
          {route === 'resources' && <ResourcesPage toast={toast} />}
          {route === 'explore' && <ExplorePage subTab={subTab} onSubTabChange={setSubTab} toast={toast} />}
          {route === 'appointments' && <AppointmentsPage subTab={subTab} onSubTabChange={setSubTab} toast={toast} />}
          {route === 'live-sessions' && <LiveSessionsPage toast={toast} />}
          {route === 'smart-flow' && <SmartFlowPage toast={toast} />}
          {route === 'payment-plans' && <PaymentPlansPage toast={toast} />}
          {route === 'client-app' && <ClientAppPreview toast={toast} />}
          {route === 'website' && <WebsitePage toast={toast} />}
          {route === 'settings' && <SettingsPage toast={toast} onSaved={loadDashboard} />}
        </main>
      </div>

      <Toast message={toastMsg} onClose={() => setToastMsg(null)} />
    </div>
  );
}
