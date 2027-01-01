import React, { useEffect, useState } from 'react';
import { Settings, CheckCircle2, Database, Shield } from 'lucide-react';
import { api } from '../../lib/api';
import { Badge, Button, Field, inputCls } from '../../components/UI';

export function SettingsPage({ toast, onSaved }: { toast: (msg: string) => void; onSaved?: () => void }) {
  const [settings, setSettings] = useState<any>({});

  useEffect(() => {
    api.get<any>('/config/app_settings').then(setSettings);
  }, []);

  const save = async () => {
    await api.put('/config/app_settings', settings);
    onSaved?.();
    toast('Settings saved successfully');
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card space-y-5">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-coral-500" />
          <h1 className="text-xl font-bold text-slate-900">MyFit Workspace Settings</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Brand / App Name"><input className={inputCls} value={settings.brand_name || 'MyFit'} onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })} /></Field>
          <Field label="Coach Display Name"><input className={inputCls} value={settings.coach_name || 'Teja Sai'} onChange={(e) => setSettings({ ...settings, coach_name: e.target.value })} /></Field>
          <Field label="Coach Email"><input className={inputCls} value={settings.coach_email || ''} onChange={(e) => setSettings({ ...settings, coach_email: e.target.value })} /></Field>
          <Field label="Default Currency">
            <select className={inputCls} value={settings.currency || 'USD'} onChange={(e) => setSettings({ ...settings, currency: e.target.value })}>
              <option value="USD">USD ($)</option>
              <option value="INR">INR (₹)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </Field>
          <Field label="Tagline"><input className={inputCls} value={settings.tagline || ''} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} /></Field>
          <Field label="Primary Accent Color"><input type="color" className="h-9 w-full rounded-lg border border-slate-200" value={settings.primary_color || '#F25C43'} onChange={(e) => setSettings({ ...settings, primary_color: e.target.value })} /></Field>
        </div>
        <Button variant="coral" onClick={save}><CheckCircle2 className="w-4 h-4" /> Save Settings</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900 flex items-center gap-2"><Database className="w-4 h-4 text-emerald-500" /> Backend &amp; Database</span>
            <Badge tone="green">Online</Badge>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Powered by <b>PostgreSQL (Neon)</b> via <code>node-postgres (pg)</code> with pooled queries, direct migrations, and real-time Server-Sent Events sync.
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900 flex items-center gap-2"><Shield className="w-4 h-4 text-blue-500" /> Demo Accounts</span>
            <Badge tone="blue">Ready</Badge>
          </div>
          <div className="text-xs text-slate-600 space-y-1">
            <div>Coach Admin: <code>coach@myfit.app</code> / <code>admin123</code></div>
            <div>Client App: <code>gaurav@myfit.app</code> / <code>client123</code></div>
          </div>
        </div>
      </div>
    </div>
  );
}
