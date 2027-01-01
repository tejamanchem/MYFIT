import React, { useEffect, useState } from 'react';
import { Globe, CheckCircle2, ArrowRight } from 'lucide-react';
import { api } from '../../lib/api';
import { PaymentPlan } from '../../lib/types';
import { Button, Field, inputCls } from '../../components/UI';
import { MyFitLogo } from '../../components/MediaAssets';
import { formatCurrency } from '../../lib/format';

export function WebsitePage({ toast }: { toast: (msg: string) => void }) {
  const [settings, setSettings] = useState<any>({});
  const [plans, setPlans] = useState<PaymentPlan[]>([]);

  useEffect(() => {
    api.get<any>('/config/app_settings').then(setSettings);
    api.get<PaymentPlan[]>('/payment-plans').then(setPlans);
  }, []);

  const save = async () => {
    await api.put('/config/app_settings', settings);
    toast('Website changes published');
  };

  return (
    <div className="p-6 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-card space-y-4 h-fit">
        <div className="flex items-center gap-2 font-bold text-slate-900">
          <Globe className="w-5 h-5 text-blue-600" /> Website Editor
        </div>
        <Field label="Hero Headline">
          <input className={inputCls} value={settings.website_headline || ''} onChange={(e) => setSettings({ ...settings, website_headline: e.target.value })} />
        </Field>
        <Field label="Subheadline">
          <textarea rows={3} className={inputCls} value={settings.website_subheadline || ''} onChange={(e) => setSettings({ ...settings, website_subheadline: e.target.value })} />
        </Field>
        <Field label="About Coach">
          <textarea rows={4} className={inputCls} value={settings.website_about || ''} onChange={(e) => setSettings({ ...settings, website_about: e.target.value })} />
        </Field>
        <Field label="Primary CTA Text">
          <input className={inputCls} value={settings.website_cta || ''} onChange={(e) => setSettings({ ...settings, website_cta: e.target.value })} />
        </Field>
        <Button variant="coral" className="w-full" onClick={save}>Publish Website</Button>
      </div>

      {/* Live Preview */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-elevated overflow-hidden">
        <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex items-center gap-2 text-xs text-slate-500">
          <span className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </span>
          <span className="ml-2 bg-white px-3 py-0.5 rounded-full border border-slate-200 text-[11px]">https://myfit.app/coach-teja</span>
        </div>

        <div className="bg-gradient-to-br from-sidebar via-slate-900 to-coral-700 text-white p-10">
          <MyFitLogo light size={30} />
          <h1 className="text-3xl font-extrabold mt-8 max-w-xl leading-tight">
            {settings.website_headline || 'Transform Your Body & Mind'}
          </h1>
          <p className="text-sm text-white/80 mt-3 max-w-lg leading-relaxed">
            {settings.website_subheadline}
          </p>
          <button className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-coral-500 text-white text-sm font-bold shadow-lg">
            {settings.website_cta || 'Start Your Transformation'} <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="p-8 space-y-8">
          <div>
            <h2 className="text-lg font-bold text-slate-900">About {settings.coach_name || 'Coach Teja'}</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{settings.website_about}</p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-4">Coaching Programs</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plans.map((p) => (
                <div key={p.id} className="border border-slate-200 rounded-2xl p-4 flex flex-col">
                  <div className="font-bold text-slate-900">{p.title}</div>
                  <div className="text-2xl font-extrabold text-coral-600 mt-1">
                    {formatCurrency(p.price)}<span className="text-xs font-normal text-slate-500">/{p.billing_cycle}</span>
                  </div>
                  <ul className="mt-3 space-y-1 text-xs text-slate-600 flex-1">
                    {(p.includes || []).slice(0, 3).map((x, i) => (
                      <li key={i} className="flex gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" /> {x}</li>
                    ))}
                  </ul>
                  <button className="mt-4 w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">Enroll Now</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
