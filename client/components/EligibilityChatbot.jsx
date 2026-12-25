import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

const BOT_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
  .sbc { max-width: 34rem; margin: 0 auto; overflow: hidden; border-radius: 24px; border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; box-shadow: 0 30px 60px -36px rgba(42,7,13,.45); }
  .sbc-serif { font-family: 'Fraunces', Georgia, serif; }
  .sbc-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 18px 20px; color: #FBF7F0; background: radial-gradient(260px 160px at 100% 0%, rgba(184,23,47,.75), transparent 70%), #2A070D; }
  .sbc-avatar { width: 44px; height: 44px; border-radius: 15px; display: grid; place-items: center; flex-shrink: 0; color: #E7D3A8; border: 1px solid rgba(231,211,168,.4); background: rgba(251,247,240,.07); }
  .sbc-close { width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0; cursor: pointer; background: transparent; color: #FBF7F0; border: 1px solid rgba(231,211,168,.35); }
  .sbc-bar { height: 4px; background: #F3ECE0; }
  .sbc-bar i { display: block; height: 100%; background: linear-gradient(90deg, #B8924F, #A3122A); transition: width .5s cubic-bezier(.2,.7,.2,1); }
  .sbc-bubble { padding: 14px 16px; border-radius: 4px 18px 18px 18px; background: #F3ECE0; font-size: 13.5px; font-weight: 500; line-height: 1.6; animation: sbc-in .4s ease both; }
  .sbc-options { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-top: 14px; animation: sbc-in .4s .12s ease both; }
  .sbc-option { min-height: 50px; padding: 10px 14px; border-radius: 16px; border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; font-size: 13px; font-weight: 600; cursor: pointer; transition: all .2s; }
  .sbc-option:hover { border-color: #A3122A; color: #A3122A; transform: translateY(-2px); box-shadow: 0 12px 20px -14px rgba(124,13,31,.6); }
  .sbc-result { padding: 22px 20px; border-radius: 18px; text-align: center; border: 1px solid #E7D3A8; background: linear-gradient(180deg, #FBF3E1, #FFFDF9); animation: sbc-in .4s ease both; }
  .sbc-result.deferred { border-color: rgba(163,18,42,.3); background: linear-gradient(180deg, #FCEEEE, #FFFDF9); }
  .sbc-mark { width: 54px; height: 54px; margin: 0 auto 12px; border-radius: 50%; display: grid; place-items: center; color: #FFF8EE; background: linear-gradient(135deg, #B8924F, #8D6A2F); }
  .sbc-result.deferred .sbc-mark { background: linear-gradient(135deg, #B8172F, #7C0D1F); }
  .sbc-primary { width: 100%; min-height: 48px; border: 0; border-radius: 999px; cursor: pointer; font-size: 13px; font-weight: 600; color: #FFF8EE; background: linear-gradient(135deg, #B8172F, #7C0D1F); }
  .sbc button:focus-visible { outline: 2px solid #B8924F; outline-offset: 2px; }
  @keyframes sbc-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .sbc-bubble, .sbc-options, .sbc-result { animation: none; } .sbc-bar i, .sbc-option { transition: none; } }
`;

export default function EligibilityChatbot({ onClose }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    age: null,
    weight: null,
    feelingWell: null,
    medications: null,
    recentTattoo: null,
  });
  const [result, setResult] = useState(null);
  const { t } = useLanguage();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const handleAnswer = (key, value) => {
    const updated = { ...answers, [key]: value };
    setAnswers(updated);

    if (key === 'age' && value < 16) {
      setResult({
        status: 'deferred',
        reason: tr(
          'eligAgeDeferralReason',
          'You must be at least 16 years old to donate blood (16-17 requires parental consent).'
        ),
      });
      setStep(5);
      return;
    }
    if (key === 'weight' && value < 50) {
      setResult({
        status: 'deferred',
        reason: tr('eligWeightDeferralReason', 'The minimum weight requirement for blood donation is 50 kg (110 lbs).'),
      });
      setStep(5);
      return;
    }
    if (key === 'feelingWell' && value === false) {
      setResult({
        status: 'deferred',
        reason: tr('eligHealthDeferralReason', 'You must be in good general health and feeling well on the day of donation.'),
      });
      setStep(5);
      return;
    }
    if (key === 'recentTattoo' && value === true) {
      setResult({
        status: 'deferred',
        reason: tr(
          'eligTattooDeferralReason',
          'If you got a tattoo or piercing from an unregulated facility, there is a standard 3-month temporary deferral period.'
        ),
      });
      setStep(5);
      return;
    }

    if (key === 'medications' && value === true) {
      setResult({
        status: 'deferred',
        reason: tr(
          'eligMedicationDeferralReason',
          'Please wait until your antibiotics are finished and the infection has cleared, then confirm with the blood bank.'
        ),
      });
      setStep(5);
      return;
    }

    if (step < 4) {
      setStep(step + 1);
    } else {
      setResult({
        status: 'eligible',
        reason: tr(
          'eligEligibleReason',
          'Fantastic news! Based on your responses, you meet the preliminary health and safety guidelines to donate blood. You can toggle your status to Available or accept an appointment!'
        ),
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
    <div className="sbc relative">
      <style>{BOT_STYLES}</style>

      <div className="sbc-head">
        <div className="flex items-center gap-3 min-w-0">
          <div className="sbc-avatar">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              <path d="M8 14h2l1.5-3 2 6 1.2-3H16" />
            </svg>
          </div>
          <div className="min-w-0">
            <h3 className="sbc-serif font-semibold text-base">{tr('eligBotHeading', 'Eligibility AI Assistant')}</h3>
            <p className="text-xs" style={{ color: 'rgba(251,247,240,.7)' }}>
              {tr('eligBotSub', 'Quick 1-minute pre-donation health screening')}
            </p>
          </div>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label={tr('closeScreeningAriaLabel', 'Close screening assistant')} className="sbc-close">
            ✕
          </button>
        )}
      </div>

      <div className="sbc-bar" role="progressbar" aria-valuemin={0} aria-valuemax={5} aria-valuenow={step}>
        <i style={{ width: `${(step / 5) * 100}%` }} />
      </div>

      <div className="p-5 sm:p-6 space-y-4" aria-live="polite">
        {step === 0 && (
          <div key={step}>
            <div className="sbc-bubble">
              {tr(
                'eligStep0Prompt',
                "Hi there. I am your SBDN Medical Screening Assistant. Let's check if you are eligible to donate blood today. How old are you?"
              )}
            </div>
            <div className="sbc-options">
              <button type="button" onClick={() => handleAnswer('age', 15)} className="sbc-option">
                {tr('eligUnderPrefix', 'Under')} <span>16</span> {tr('eligYearsOldSuffix', 'years old')}
              </button>
              <button type="button" onClick={() => handleAnswer('age', 22)} className="sbc-option">
                <span>16</span> {tr('eligYearsOrOlderSuffix', 'years or older')}
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div key={step}>
            <div className="sbc-bubble">
              {tr('eligStep1PromptPrefix', 'Great. Do you weigh at least')} <span>50 kg</span> (<span>110 lbs</span>)?
            </div>
            <div className="sbc-options">
              <button type="button" onClick={() => handleAnswer('weight', 45)} className="sbc-option">
                {tr('eligNoPrefix', 'No')} (<span>less than 50 kg</span>)
              </button>
              <button type="button" onClick={() => handleAnswer('weight', 65)} className="sbc-option">
                {tr('eligYesPrefix', 'Yes')} (<span>50 kg or more</span>)
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div key={step}>
            <div className="sbc-bubble">
              {tr(
                'eligStep2Prompt',
                'Are you in good general health and feeling well today (no active cold, flu, or fever)?'
              )}
            </div>
            <div className="sbc-options">
              <button type="button" onClick={() => handleAnswer('feelingWell', false)} className="sbc-option">
                {tr('eligNoFeelingUnwellBtn', 'No, feeling unwell')}
              </button>
              <button type="button" onClick={() => handleAnswer('feelingWell', true)} className="sbc-option">
                {tr('eligYesFeelingGreatBtn', 'Yes, feeling great')}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div key={step}>
            <div className="sbc-bubble">
              {tr('eligStep3Prompt', 'Are you currently taking strong antibiotics for an active bacterial infection?')}
            </div>
            <div className="sbc-options">
              <button type="button" onClick={() => handleAnswer('medications', true)} className="sbc-option">
                {tr('eligYesAntibioticsBtn', 'Yes, taking antibiotics')}
              </button>
              <button type="button" onClick={() => handleAnswer('medications', false)} className="sbc-option">
                {tr('eligNoVitaminsOnlyBtn', 'No / Only standard vitamins')}
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div key={step}>
            <div className="sbc-bubble">
              {tr('eligStep4PromptPrefix', 'Have you received a new tattoo or body piercing within the last')}{' '}
              <span>3</span>{' '}
              {tr('eligStep4PromptSuffix', 'months from an unlicensed parlor?')}
            </div>
            <div className="sbc-options">
              <button type="button" onClick={() => handleAnswer('recentTattoo', true)} className="sbc-option">
                {tr('eligYesWithinPrefix', 'Yes, within')} <span>3</span> {tr('eligMonthsSuffix', 'months')}
              </button>
              <button type="button" onClick={() => handleAnswer('recentTattoo', false)} className="sbc-option">
                {tr('eligNoMoreThanPrefix', 'No / More than')} <span>3</span> {tr('eligMonthsAgoSuffix', 'months ago')}
              </button>
            </div>
          </div>
        )}

        {step === 5 && result && (
          <div className="space-y-4">
            <div className={`sbc-result ${result.status === 'eligible' ? '' : 'deferred'}`}>
              <div className="sbc-mark" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d={result.status === 'eligible' ? 'M5 12.5l4.5 4.5L19 7.5' : 'M12 7v6M12 17h.01'} />
                </svg>
              </div>
              <div className="sbc-serif font-semibold text-lg">
                {result.status === 'eligible'
                  ? tr('eligPassedTitle', 'Preliminary Screening Passed')
                  : tr('eligDeferredTitle', 'Temporary Deferral Notice')}
              </div>
              <p className="text-[13px] leading-relaxed mt-2" style={{ color: '#6B605C' }}>
                {result.reason}
              </p>
            </div>
            <button type="button" onClick={resetQuiz} className="sbc-primary">
              {tr('eligStartOverBtn', 'Start Screening Over')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}