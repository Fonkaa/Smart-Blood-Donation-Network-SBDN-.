import React, { useState } from 'react';
import toast from 'react-hot-toast';

export default function EligibilityChatbot({ onClose }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    age: null,
    weight: null,
    feelingWell: null,
    medications: null,
    recentTattoo: null
  });
  const [result, setResult] = useState(null);

  const handleAnswer = (key, value) => {
    const updated = { ...answers, [key]: value };
    setAnswers(updated);

    // Evaluate rules dynamically
    if (key === 'age' && value < 16) {
      setResult({ status: 'deferred', reason: 'You must be at least 16 years old to donate blood (16-17 requires parental consent).' });
      setStep(5);
      return;
    }
    if (key === 'weight' && value < 50) { // ~110 lbs
      setResult({ status: 'deferred', reason: 'The minimum weight requirement for blood donation is 50 kg (110 lbs).' });
      setStep(5);
      return;
    }
    if (key === 'feelingWell' && value === false) {
      setResult({ status: 'deferred', reason: 'You must be in good general health and feeling well on the day of donation.' });
      setStep(5);
      return;
    }
    if (key === 'recentTattoo' && value === true) {
      setResult({ status: 'deferred', reason: 'If you got a tattoo or piercing from an unregulated facility, there is a standard 3-month temporary deferral period.' });
      setStep(5);
      return;
    }

    // Move to next step or complete
    if (step < 4) {
      setStep(step + 1);
    } else {
      setResult({ 
        status: 'eligible', 
        reason: 'Fantastic news! Based on your responses, you meet the preliminary health and safety guidelines to donate blood. You can toggle your status to Available or accept an appointment!' 
      });
      setStep(5);
    }
  };

  const resetQuiz = () => {
    setStep(0);
    setAnswers({ age: null, weight: null, feelingWell: null, medications: null, recentTattoo: null });
    setResult(null);
  };

  return (
    <div className="bg-white border border-slate-200/80 p-6 rounded-3xl shadow-xl max-w-lg mx-auto space-y-6 font-sans relative">
      
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-red-600 text-white rounded-2xl flex items-center justify-center text-xl shadow-md shadow-red-200">
            🤖
          </div>
          <div>
            <h3 className="font-black text-slate-900 text-base">Eligibility AI Assistant</h3>
            <p className="text-[11px] text-slate-500">Quick 1-minute pre-donation health screening</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 text-sm font-bold p-2 cursor-pointer">
            ✕
          </button>
        )}
      </div>

      {/* Chat / Step Content */}
      <div className="space-y-4">
        {step === 0 && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-slate-50 p-4 rounded-2xl text-xs text-slate-700 font-medium leading-relaxed">
              👋 Hi there! I'm your SBDN Medical Screening Assistant. Let's check if you are eligible to donate blood today. How old are you?
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button onClick={() => handleAnswer('age', 15)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                Under 16 years old
              </button>
              <button onClick={() => handleAnswer('age', 22)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                16 years or older
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-slate-50 p-4 rounded-2xl text-xs text-slate-700 font-medium leading-relaxed">
              ⚖️ Great. Do you weigh at least 50 kg (110 lbs)?
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button onClick={() => handleAnswer('weight', 45)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                No (&lt; 50 kg)
              </button>
              <button onClick={() => handleAnswer('weight', 65)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                Yes (&ge; 50 kg)
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-slate-50 p-4 rounded-2xl text-xs text-slate-700 font-medium leading-relaxed">
              🩺 Are you in good general health and feeling well today (no active cold, flu, or fever)?
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button onClick={() => handleAnswer('feelingWell', false)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                No, feeling unwell
              </button>
              <button onClick={() => handleAnswer('feelingWell', true)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                Yes, feeling great!
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-slate-50 p-4 rounded-2xl text-xs text-slate-700 font-medium leading-relaxed">
              💊 Are you currently taking strong antibiotics for an active bacterial infection?
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button onClick={() => handleAnswer('medications', true)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                Yes, taking antibiotics
              </button>
              <button onClick={() => handleAnswer('medications', false)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                No / Only standard vitamins
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3 animate-fade-in">
            <div className="bg-slate-50 p-4 rounded-2xl text-xs text-slate-700 font-medium leading-relaxed">
              🎨 Have you received a new tattoo or body piercing within the last 3 months from an unlicensed parlor?
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button onClick={() => handleAnswer('recentTattoo', true)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                Yes, within 3 months
              </button>
              <button onClick={() => handleAnswer('recentTattoo', false)} className="p-3 bg-white border border-slate-200 hover:border-red-600 rounded-xl text-xs font-bold text-slate-800 transition cursor-pointer">
                No / More than 3 months ago
              </button>
            </div>
          </div>
        )}

        {step === 5 && result && (
          <div className="space-y-4 animate-fade-in">
            <div className={`p-5 rounded-2xl border ${result.status === 'eligible' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
              <div className="flex items-center gap-2 font-black text-sm mb-1">
                <span>{result.status === 'eligible' ? '🎉' : '⚠️'}</span>
                <span>{result.status === 'eligible' ? 'Preliminary Screening Passed!' : 'Temporary Deferral Notice'}</span>
              </div>
              <p className="text-xs leading-relaxed mt-2">{result.reason}</p>
            </div>

            <button 
              onClick={resetQuiz}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-sm"
            >
              Start Screening Over
            </button>
          </div>
        )}
      </div>

    </div>
  );
}