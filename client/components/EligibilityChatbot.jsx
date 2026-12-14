import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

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
    <div
      className="p-6 max-w-lg mx-auto space-y-6 relative"
      style={{
        backgroundColor: '#EDE5D5',
        color: '#1E2421',
        border: '1px solid #DDD5C5',
        borderRadius: '18px',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
        .sbdn-serif { font-family: 'Fraunces', Georgia, serif; }
        .sbdn-option {
          padding: 12px;
          background-color: #F5EEE2;
          border: 1px solid #DDD5C5;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 600;
          color: #1E2421;
          transition: border-color 150ms ease, background-color 150ms ease;
          cursor: pointer;
        }
        .sbdn-option:hover {
          border-color: #B91C1C;
        }
      `}</style>

      {/* Header */}
      <div className="flex justify-between items-center pb-4" style={{ borderBottom: '1px solid #DDD5C5' }}>
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
            style={{ backgroundColor: '#B91C1C', color: '#F5EEE2' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 8V4H8" />
              <rect width="16" height="12" x="4" y="8" rx="2" />
              <path d="M2 14h2M20 14h2M15 13v2M9 13v2" />
            </svg>
          </div>
          <div>
            <h3 className="sbdn-serif font-semibold text-base" style={{ color: '#1E2421' }}>
              {tr('eligBotHeading', 'Eligibility AI Assistant')}
            </h3>
            <p className="text-xs" style={{ color: '#55605B' }}>
              {tr('eligBotSub', 'Quick 1-minute pre-donation health screening')}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('closeScreeningAriaLabel', 'Close screening assistant')}
            className="text-sm font-semibold p-2 rounded-[10px] cursor-pointer"
            style={{ backgroundColor: '#F5EEE2', color: '#55605B', border: '1px solid #DDD5C5' }}
          >
            ✕
          </button>
        )}
      </div>

      {/* Chat / Step Content */}
      <div className="space-y-4">
        {step === 0 && (
          <div className="space-y-3">
            <div
              className="p-4 rounded-[14px] text-xs font-medium leading-relaxed"
              style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5', color: '#1E2421' }}
            >
              {tr(
                'eligStep0Prompt',
                "Hi there. I am your SBDN Medical Screening Assistant. Let's check if you are eligible to donate blood today. How old are you?"
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button type="button" onClick={() => handleAnswer('age', 15)} className="sbdn-option">
                {tr('eligUnderPrefix', 'Under')} <span>16</span> {tr('eligYearsOldSuffix', 'years old')}
              </button>
              <button type="button" onClick={() => handleAnswer('age', 22)} className="sbdn-option">
                <span>16</span> {tr('eligYearsOrOlderSuffix', 'years or older')}
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <div
              className="p-4 rounded-[14px] text-xs font-medium leading-relaxed"
              style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5', color: '#1E2421' }}
            >
              {tr('eligStep1PromptPrefix', 'Great. Do you weigh at least')} <span>50 kg</span> (<span>110 lbs</span>)?
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button type="button" onClick={() => handleAnswer('weight', 45)} className="sbdn-option">
                {tr('eligNoPrefix', 'No')} (<span>less than 50 kg</span>)
              </button>
              <button type="button" onClick={() => handleAnswer('weight', 65)} className="sbdn-option">
                {tr('eligYesPrefix', 'Yes')} (<span>50 kg or more</span>)
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div
              className="p-4 rounded-[14px] text-xs font-medium leading-relaxed"
              style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5', color: '#1E2421' }}
            >
              {tr(
                'eligStep2Prompt',
                'Are you in good general health and feeling well today (no active cold, flu, or fever)?'
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button type="button" onClick={() => handleAnswer('feelingWell', false)} className="sbdn-option">
                {tr('eligNoFeelingUnwellBtn', 'No, feeling unwell')}
              </button>
              <button type="button" onClick={() => handleAnswer('feelingWell', true)} className="sbdn-option">
                {tr('eligYesFeelingGreatBtn', 'Yes, feeling great')}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div
              className="p-4 rounded-[14px] text-xs font-medium leading-relaxed"
              style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5', color: '#1E2421' }}
            >
              {tr('eligStep3Prompt', 'Are you currently taking strong antibiotics for an active bacterial infection?')}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button type="button" onClick={() => handleAnswer('medications', true)} className="sbdn-option">
                {tr('eligYesAntibioticsBtn', 'Yes, taking antibiotics')}
              </button>
              <button type="button" onClick={() => handleAnswer('medications', false)} className="sbdn-option">
                {tr('eligNoVitaminsOnlyBtn', 'No / Only standard vitamins')}
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <div
              className="p-4 rounded-[14px] text-xs font-medium leading-relaxed"
              style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5', color: '#1E2421' }}
            >
              {tr('eligStep4PromptPrefix', 'Have you received a new tattoo or body piercing within the last')}{' '}
              <span>3</span>{' '}
              {tr('eligStep4PromptSuffix', 'months from an unlicensed parlor?')}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button type="button" onClick={() => handleAnswer('recentTattoo', true)} className="sbdn-option">
                {tr('eligYesWithinPrefix', 'Yes, within')} <span>3</span> {tr('eligMonthsSuffix', 'months')}
              </button>
              <button type="button" onClick={() => handleAnswer('recentTattoo', false)} className="sbdn-option">
                {tr('eligNoMoreThanPrefix', 'No / More than')} <span>3</span> {tr('eligMonthsAgoSuffix', 'months ago')}
              </button>
            </div>
          </div>
        )}

        {step === 5 && result && (
          <div className="space-y-4">
            <div
              className="p-5 rounded-[14px]"
              style={{
                backgroundColor: '#F5EEE2',
                border: '1px solid #B91C1C',
                color: '#1E2421',
              }}
            >
              <div className="sbdn-serif font-semibold text-sm mb-1" style={{ color: '#B91C1C' }}>
                {result.status === 'eligible'
                  ? tr('eligPassedTitle', 'Preliminary Screening Passed')
                  : tr('eligDeferredTitle', 'Temporary Deferral Notice')}
              </div>
              <p className="text-xs leading-relaxed mt-2" style={{ color: '#55605B' }}>
                {result.reason}
              </p>
            </div>

            <button
              type="button"
              onClick={resetQuiz}
              className="w-full py-3 rounded-[12px] text-xs font-semibold transition cursor-pointer"
              style={{ backgroundColor: '#B91C1C', color: '#F5EEE2' }}
            >
              {tr('eligStartOverBtn', 'Start Screening Over')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}