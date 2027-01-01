import React, { useEffect, useState } from 'react';
import { Home, MessageSquare, BarChart2, LayoutGrid } from 'lucide-react';
import { api, useLiveEvents } from '../../lib/api';
import { ClientSnapshot, Workout } from '../../lib/types';
import { ClientHome } from './ClientHome';
import { ClientWorkouts } from './ClientWorkouts';
import { ClientNutrition } from './ClientNutrition';
import { ClientWater } from './ClientWater';
import { ClientMessages } from './ClientMessages';
import { ClientProgress } from './ClientProgress';
import { ClientExplore } from './ClientExplore';
import { ClientOnboarding } from './ClientOnboarding';

export function ClientApp({ initialTab = 'home' }: { initialTab?: string }) {
  const [snap, setSnap] = useState<ClientSnapshot | null>(null);
  const [tab, setTab] = useState(initialTab);
  const [activeWorkout, setActiveWorkout] = useState<Workout | null>(null);

  const load = () => api.get<ClientSnapshot>('/client-app/snapshot?client_id=1').then(setSnap);

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (initialTab === 'workouts' && snap?.workouts?.length) {
      setActiveWorkout(snap.workouts[0]);
      setTab('home');
    } else if (initialTab) {
      setTab(initialTab);
    }
  }, [initialTab, snap?.workouts?.length]);

  useLiveEvents((evt) => {
    if (['messages', 'client_log', 'check_ins', 'clients', 'meal_plans', 'workouts', 'config', 'live_sessions', 'payment-plans'].includes(evt.type)) {
      load();
    }
  });

  if (!snap) {
    return (
      <div className="h-full flex items-center justify-center bg-white text-sm text-slate-400">
        Loading MyFit Client App...
      </div>
    );
  }

  if (tab === 'onboarding') {
    return <ClientOnboarding onDone={() => setTab('home')} />;
  }

  if (activeWorkout) {
    return (
      <div className="h-full overflow-y-auto bg-white">
        <ClientWorkouts
          snap={snap}
          workout={activeWorkout}
          onBack={() => setActiveWorkout(null)}
          onLogged={load}
        />
      </div>
    );
  }

  if (tab === 'nutrition') {
    return (
      <div className="h-full overflow-y-auto bg-white">
        <ClientNutrition snap={snap} onBack={() => setTab('home')} onLogged={load} />
      </div>
    );
  }

  if (tab === 'water') {
    return (
      <div className="h-full overflow-y-auto">
        <ClientWater snap={snap} onBack={() => setTab('home')} onLogged={load} />
      </div>
    );
  }

  const unread = snap.messages.filter((m) => m.sender_role === 'coach' && !m.read_by_client).length;

  return (
    <div className="relative h-full flex flex-col bg-[#FAFAFA]">
      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'home' && (
          <ClientHome
            snap={snap}
            onOpenWorkout={(w) => setActiveWorkout(w)}
            onOpenNutrition={() => setTab('nutrition')}
            onOpenWater={() => setTab('water')}
            onOpenProgress={() => setTab('progress')}
          />
        )}
        {tab === 'messages' && <ClientMessages snap={snap} onSent={load} />}
        {tab === 'progress' && <ClientProgress snap={snap} onSubmitted={load} />}
        {tab === 'explore' && <ClientExplore snap={snap} onOpenWorkout={(w) => setActiveWorkout(w)} />}
      </div>

      {/* Floating Bottom Nav matching Screenshots 2 & 3! */}
      <nav className="absolute bottom-3 left-3 right-3 h-14 rounded-2xl bg-white/95 backdrop-blur border border-slate-200/80 shadow-elevated flex items-center justify-around px-2 z-20">
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'messages', label: 'Messages', icon: MessageSquare, dot: unread > 0 },
          { id: 'progress', label: 'Progress', icon: BarChart2 },
          { id: 'explore', label: 'Explore', icon: LayoutGrid },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl transition ${
                active ? 'text-coral-500' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="text-[10px] font-bold">{item.label}</span>
              {item.dot && <span className="w-2 h-2 rounded-full bg-coral-500 absolute top-1 right-3" />}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
