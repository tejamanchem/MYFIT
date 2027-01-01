import React, { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { MyFitLogo } from '../../components/MediaAssets';

export function ClientOnboarding({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState('Male');
  const [goal, setGoal] = useState('Build Lean Muscle');

  if (step === 0) {
    return (
      <div className="min-h-full bg-gradient-to-b from-slate-950 via-slate-900 to-black text-white flex flex-col justify-between p-7">
        <div className="pt-12 flex flex-col items-center text-center gap-3">
          <MyFitLogo size={46} light />
          <p className="text-xs text-slate-400 max-w-[240px]">Your personal coach, workouts, macros &amp; progress — all in one app.</p>
        </div>
        <button
          onClick={() => setStep(1)}
          className="w-full py-3.5 rounded-full bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm shadow-lg transition"
        >
          Get Started
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#FAFAFA] flex flex-col p-6">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => setStep(step - 1)} className="text-coral-500"><ArrowLeft className="w-5 h-5" /></button>
        <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full bg-slate-900 rounded-full transition-all" style={{ width: step === 1 ? '50%' : '100%' }} />
        </div>
      </div>

      {step === 1 ? (
        <div className="flex-1">
          <h1 className="text-xl font-bold text-slate-900 text-center mb-6">What is your gender</h1>
          <div className="space-y-3">
            {['Male', 'Female', 'Prefer not to say'].map((opt) => (
              <button
                key={opt}
                onClick={() => setGender(opt)}
                className={`w-full py-3.5 rounded-2xl text-sm font-semibold border transition ${
                  gender === opt ? 'border-coral-500 bg-coral-50/50 text-coral-600' : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1">
          <h1 className="text-xl font-bold text-slate-900 text-center mb-6">What is your primary goal?</h1>
          <div className="space-y-3">
            {['Lose Fat & Get Shredded', 'Build Lean Muscle', 'Improve Strength & Mobility', 'General Wellness'].map((opt) => (
              <button
                key={opt}
                onClick={() => setGoal(opt)}
                className={`w-full py-3.5 rounded-2xl text-sm font-semibold border transition ${
                  goal === opt ? 'border-coral-500 bg-coral-50/50 text-coral-600' : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end pt-4">
        <button
          onClick={() => (step === 1 ? setStep(2) : onDone())}
          className="w-12 h-12 rounded-full bg-coral-500 hover:bg-coral-600 text-white flex items-center justify-center shadow-lg"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
