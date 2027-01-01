import React, { useState } from 'react';
import { User, ShieldCheck, ArrowLeft } from 'lucide-react';
import { ClientApp } from './client/ClientApp';
import { AdminMobileApp } from './admin/AdminMobileApp';

export function MobileApp() {
  const params = new URLSearchParams(window.location.search);
  const initialMode = params.get('mode') === 'admin' ? 'admin' : 'client';
  const initialTab = params.get('tab') || 'home';
  const isEmbed = params.get('embed') === '1';

  const [mode, setMode] = useState<'client' | 'admin'>(initialMode);

  const shell = (
    <div className="flex flex-col h-full w-full bg-white overflow-hidden">
      {/* Dual-View Switcher (Client View <-> Admin/Coach View) */}
      <div className="px-3 py-1.5 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0 border-b border-white/10">
        {!isEmbed ? (
          <a href="/" className="inline-flex items-center gap-1 text-[10px] text-slate-300 hover:text-white">
            <ArrowLeft className="w-3 h-3" /> Web
          </a>
        ) : (
          <span className="text-[10px] font-bold text-slate-400 tracking-wide">MYFIT</span>
        )}
        <div className="inline-flex bg-white/10 p-0.5 rounded-full">
          <button
            onClick={() => setMode('client')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold transition ${
              mode === 'client' ? 'bg-coral-500 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <User className="w-3 h-3" /> Client View
          </button>
          <button
            onClick={() => setMode('admin')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold transition ${
              mode === 'admin' ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3 h-3" /> Admin View
          </button>
        </div>
        <span className="w-8" />
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        {mode === 'client' ? <ClientApp initialTab={initialTab} /> : <AdminMobileApp />}
      </div>
    </div>
  );

  if (isEmbed) {
    return <div className="h-screen w-screen overflow-hidden">{shell}</div>;
  }

  return (
    <div className="min-h-screen w-full bg-slate-900 flex items-center justify-center sm:p-6">
      <div className="w-full h-screen sm:w-[390px] sm:h-[812px] sm:rounded-[42px] overflow-hidden sm:shadow-phone bg-white sm:border sm:border-slate-700">
        {shell}
      </div>
    </div>
  );
}
