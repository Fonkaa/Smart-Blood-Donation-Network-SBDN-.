import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

const STEP_MS = 3800;

// Text lives here so the animation needs no changes to the locale files.
const TEXT = {
  en: {
    label: 'How one request saves a life',
    live: 'Example',
    pause: 'Pause animation',
    play: 'Play animation',
    step: 'Step',
    steps: [
      ['A hospital asks for blood', 'It sends one request: blood group O−, 2 units needed.'],
      ['SBDN finds matching donors', 'The network picks out donors with the right blood group.'],
      ['Donors are alerted', 'The alert reaches them in the app, by SMS and by email.'],
      ['Donors come to give', 'They respond, get an appointment and donate.'],
      ['Request fulfilled', 'Both units are in. The request closes and donors earn points.'],
    ],
    hospital: 'Hospital',
  },
  am: {
    label: 'አንድ ጥሪ እንዴት ሕይወት እንደሚያድን',
    live: 'ምሳሌ',
    pause: 'እንቅስቃሴውን አቁም',
    play: 'እንቅስቃሴውን አጫውት',
    step: 'ደረጃ',
    steps: [
      ['ሆስፒታል ደም ይጠይቃል', 'አንድ ጥሪ ይልካል፦ የደም ዓይነት O−፣ 2 ዩኒት ያስፈልጋል።'],
      ['SBDN ተስማሚ ለጋሾችን ያገኛል', 'አውታረ መረቡ ትክክለኛ የደም ዓይነት ያላቸውን ለጋሾች ይመርጣል።'],
      ['ለጋሾች ይነገራቸዋል', 'ማሳወቂያው በመተግበሪያ፣ በSMS እና በኢሜይል ይደርሳቸዋል።'],
      ['ለጋሾች ደም ለመስጠት ይመጣሉ', 'ምላሽ ይሰጣሉ፣ ቀጠሮ ይይዛሉ እና ይለግሳሉ።'],
      ['ጥሪው ተሟልቷል', 'ሁለቱም ዩኒቶች ተገኝተዋል። ጥሪው ይዘጋል፤ ለጋሾች ነጥብ ያገኛሉ።'],
    ],
    hospital: 'ሆስፒታል',
  },
  om: {
    label: "Gaaffiin tokko akkamitti lubbuu oolcha",
    live: 'Fakkeenya',
    pause: 'Sochii dhaabi',
    play: 'Sochii taphachiisi',
    step: 'Sadarkaa',
    steps: [
      ['Hospitaalli dhiiga gaafata', 'Gaaffii tokko erga: gosa dhiigaa O−, yuunitii 2 barbaachisa.'],
      ['SBDN arjoomtota walsiman barbaada', 'Neetworkiin arjoomtota gosa dhiigaa sirrii qaban filata.'],
      ['Arjoomtonni beeksifamu', "Beeksisni appii, SMS fi iimeeliin isaan bira ga'a."],
      ['Arjoomtonni kennuuf dhufu', 'Deebii kennu, beellama qabatu, dhiiga arjoomu.'],
      ['Gaaffiin guutameera', "Yuunitiin lamaan argameera. Gaaffiin ni cufama, arjoomtonni qabxii argatu."],
    ],
    hospital: 'Hospitaala',
  },
};

const HUB = { x: 200, y: 196 };
const DONORS = [
  { x: 64, y: 150, group: 'O−', match: true },
  { x: 336, y: 150, group: 'A+', match: false },
  { x: 78, y: 308, group: 'B+', match: false },
  { x: 322, y: 308, group: 'O−', match: true },
];

const PATHS = {
  request: 'M200 92 L200 160',
  alertA: 'M168 184 Q122 144 88 156',
  alertB: 'M226 220 Q292 244 312 284',
  giveA: 'M82 130 Q112 62 168 60',
  giveB: 'M306 286 C250 250 232 150 226 80',
};

const CSS = `
.sbl-card { position: relative; border-radius: 30px; padding: 16px 16px 18px; max-width: 540px; margin: 0 auto; color: #FBF7F0;
  background: linear-gradient(165deg, rgba(46,9,16,.58), rgba(28,5,9,.46));
  backdrop-filter: blur(18px) saturate(145%); -webkit-backdrop-filter: blur(18px) saturate(145%);
  border: 1px solid rgba(231,211,168,.34);
  box-shadow: 0 40px 80px -36px rgba(0,0,0,.78), inset 0 1px 0 rgba(255,248,238,.2); }
.sbl-card::before { content: ''; position: absolute; inset: 8% 8% 22%; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, rgba(231,56,82,.34), transparent 68%); animation: sbl-breathe 4s ease-in-out infinite; }
.sbl-svg { display: block; width: 100%; height: auto; position: relative; overflow: visible; }
.sbl-link { stroke: rgba(231,211,168,.28); stroke-width: 1.2; stroke-dasharray: 2 7; stroke-linecap: round; animation: sbl-flow 2.4s linear infinite; }
.sbl-route { fill: none; stroke: #E7D3A8; stroke-width: 1.6; stroke-linecap: round; stroke-dasharray: 100; animation: sbl-draw .9s ease forwards; }
.sbl-drop { offset-rotate: 0deg; opacity: 0; animation: sbl-travel 1.7s cubic-bezier(.45,.05,.35,1) infinite; }
.sbl-orbit { transform-origin: 200px 196px; animation: sbl-spin 18s linear infinite; }
.sbl-orbit-back { transform-origin: 200px 196px; animation: sbl-spin 30s linear infinite reverse; }
.sbl-ripple { fill: none; stroke: #FF6B7E; stroke-width: 1.6; transform-box: fill-box; transform-origin: center; animation: sbl-ripple 2s ease-out infinite; opacity: 0; }
.sbl-sweep { transform-origin: 200px 196px; animation: sbl-spin 2.2s linear infinite; }
.sbl-node { transition: opacity .5s ease; }
.sbl-pop { transform-box: fill-box; transform-origin: center; animation: sbl-pop .6s cubic-bezier(.2,1.5,.4,1) both; }
.sbl-heart { transform-origin: 200px 196px; animation: sbl-heart 1.6s ease-in-out infinite; }
.sbl-ecg { fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 100; animation: sbl-beat 2.4s linear infinite; }
.sbl-rise { animation: sbl-rise 2.4s ease-out infinite; opacity: 0; }
.sbl-fill { transition: transform 1.1s cubic-bezier(.3,.9,.3,1); transform-box: fill-box; transform-origin: bottom; }
.sbl-caption { animation: sbl-in .5s ease both; }
.sbl-seg { flex: 1; min-height: 28px; display: flex; align-items: center; cursor: pointer; background: none; border: 0; padding: 0; }
.sbl-seg > span { display: block; width: 100%; height: 4px; border-radius: 9px; background: rgba(251,247,240,.2); overflow: hidden; }
.sbl-seg i { display: block; height: 100%; background: linear-gradient(90deg, #E7D3A8, #FF6B7E); transform-origin: left; transform: scaleX(0); }
.sbl-seg.done i { transform: scaleX(1); }
.sbl-seg.now i { animation: sbl-progress ${STEP_MS}ms linear forwards; }
.sbl-btn { width: 40px; height: 40px; flex-shrink: 0; border-radius: 99px; border: 1px solid rgba(251,247,240,.35); background: transparent; color: #FBF7F0; cursor: pointer; display: flex; align-items: center; justify-content: center; }
.sbl-btn:focus-visible, .sbl-seg:focus-visible { outline: 2px solid #E7D3A8; outline-offset: 2px; }
.sbl-still, .sbl-still *, .sbl-still::before { animation-play-state: paused !important; }
@keyframes sbl-breathe { 50% { opacity: .55; transform: scale(1.08); } }
@keyframes sbl-flow { to { stroke-dashoffset: -18; } }
@keyframes sbl-draw { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
@keyframes sbl-travel { 0% { offset-distance: 0%; opacity: 0; } 12%, 88% { opacity: 1; } 100% { offset-distance: 100%; opacity: 0; } }
@keyframes sbl-spin { to { transform: rotate(360deg); } }
@keyframes sbl-ripple { 0% { transform: scale(1); opacity: .9; } 100% { transform: scale(2.1); opacity: 0; } }
@keyframes sbl-pop { from { transform: scale(.3); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@keyframes sbl-heart { 0%, 40%, 100% { transform: scale(1); } 12% { transform: scale(1.07); } 26% { transform: scale(1.03); } }
@keyframes sbl-beat { 0% { stroke-dashoffset: 100; } 65% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -100; } }
@keyframes sbl-rise { 0% { transform: translateY(0); opacity: 0; } 20% { opacity: 1; } 100% { transform: translateY(-70px); opacity: 0; } }
@keyframes sbl-progress { to { transform: scaleX(1); } }
@keyframes sbl-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .sbl-card *, .sbl-card::before { animation: none !important; transition: none !important; }
  .sbl-ripple, .sbl-drop, .sbl-rise { display: none; }
}
`;

const DROP = 'M0 -9C3.6 -3.8 6.5 -.6 6.5 2.6A6.5 6.5 0 1 1 -6.5 2.6C-6.5 -.6 -3.6 -3.8 0 -9Z';

function Particles({ path, color = '#FF5C72' }) {
  return (
    <>
      <path className="sbl-route" pathLength="100" d={path} />
      {[0, 0.55, 1.1].map((delay) => (
        <path
          key={delay}
          className="sbl-drop"
          d={DROP}
          fill={color}
          stroke="#FFF8EE"
          strokeWidth="1"
          style={{ offsetPath: `path('${path}')`, animationDelay: `${delay}s` }}
        />
      ))}
    </>
  );
}

function Chip({ x, y, text, delay }) {
  return (
    <g className="sbl-pop" style={{ animationDelay: `${delay}s` }}>
      <rect x={x - 27} y={y - 12} width="54" height="24" rx="12" fill="#FFFDF9" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#7C0D1F">{text}</text>
    </g>
  );
}

export default function LifelineStory() {
  const { lang } = useLanguage();
  const text = TEXT[lang] || TEXT.en;
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0); // restarts the progress bar when a step is picked again
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const ref = useRef(null);

  // Rest while scrolled out of view.
  useEffect(() => {
    if (!ref.current || !window.IntersectionObserver) return undefined;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const goTo = (i) => {
    setStep(i);
    setRun((n) => n + 1);
  };

  const units = step >= 4 ? 2 : step === 3 ? 1 : 0;
  const saved = step === 4;
  const matched = step >= 1;
  const [title, detail] = text.steps[step];

  return (
    <figure ref={ref} className={`sbl-card ${paused || !visible ? 'sbl-still' : ''}`} aria-label={text.label}>
      <style>{CSS}</style>

      <div className="relative flex items-center justify-between gap-3 mb-1">
        <p className="text-[11px] font-bold uppercase tracking-[.14em] min-w-0" style={{ color: '#E7D3A8' }}>{text.label}</p>
        <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full shrink-0" style={{ border: '1px solid rgba(231,211,168,.4)' }}>{text.live}</span>
      </div>

      <svg className="sbl-svg" viewBox="0 0 400 388" role="img" aria-label={`${title}. ${detail}`}>
        <defs>
          <radialGradient id="sbl-hub" cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="#E8304A" />
            <stop offset="1" stopColor="#5C0A17" />
          </radialGradient>
          <linearGradient id="sbl-radar" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#E7D3A8" stopOpacity="0" />
            <stop offset="1" stopColor="#E7D3A8" stopOpacity=".5" />
          </linearGradient>
        </defs>

        <g fill="none" stroke="rgba(231,211,168,.2)">
          <circle className="sbl-orbit" cx={HUB.x} cy={HUB.y} r="66" strokeDasharray="90 24 8 24" />
          <circle className="sbl-orbit-back" cx={HUB.x} cy={HUB.y} r="134" strokeDasharray="3 11" />
        </g>

        {DONORS.map((d) => <line key={`${d.x}${d.y}`} className="sbl-link" x1={HUB.x} y1={HUB.y} x2={d.x} y2={d.y} />)}
        <line className="sbl-link" x1={HUB.x} y1={HUB.y} x2="200" y2="62" />

        {step === 1 && (
          <g className="sbl-sweep">
            <path d="M200 196 L200 40 A156 156 0 0 1 335 118 Z" fill="url(#sbl-radar)" />
          </g>
        )}

        <g key={`routes-${step}-${run}`}>
          {step === 0 && <Particles path={PATHS.request} />}
          {step === 2 && <><Particles path={PATHS.alertA} color="#E7D3A8" /><Particles path={PATHS.alertB} color="#E7D3A8" /></>}
          {step === 3 && <><Particles path={PATHS.giveA} /><Particles path={PATHS.giveB} /></>}
        </g>

        {/* Hospital */}
        <g>
          {step === 0 && [0, 0.65, 1.3].map((delay) => (
            <circle key={delay} className="sbl-ripple" cx="200" cy="60" r="30" style={{ animationDelay: `${delay}s` }} />
          ))}
          <circle cx="200" cy="60" r="32" fill="#FFFDF9" stroke={saved ? '#E7D3A8' : '#FF6B7E'} strokeWidth="3" />
          <path d="M194 46h12v8h8v12h-8v8h-12v-8h-8V54h8z" fill="#A3122A" />
          <text x="200" y="17" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FBF7F0">{text.hospital}</text>
        </g>

        {/* Blood bag: fills as units arrive */}
        <g transform="translate(262 30)">
          <rect x="0" y="0" width="34" height="50" rx="9" fill="rgba(255,248,238,.08)" stroke="rgba(231,211,168,.75)" strokeWidth="1.5" />
          <rect className="sbl-fill" x="3" y="3" width="28" height="44" rx="6" fill="#E8304A" style={{ transform: `scaleY(${units / 2})` }} />
          <text x="44" y="24" fontSize="15" fontWeight="800" fill="#FBF7F0">{units}/2</text>
          <text x="44" y="40" fontSize="11" fontWeight="700" fill="#E7D3A8">O−</text>
        </g>

        {/* Donors */}
        {DONORS.map((d) => {
          const chosen = d.match && matched;
          return (
            <g key={`${d.x}-${d.y}`} className="sbl-node" opacity={matched && !d.match ? 0.3 : 1}>
              {chosen && step === 2 && <circle className="sbl-ripple" cx={d.x} cy={d.y} r="25" style={{ stroke: '#E7D3A8' }} />}
              <circle cx={d.x} cy={d.y} r="26" fill={chosen ? '#FFFDF9' : '#4A0B14'} stroke={chosen ? '#E7D3A8' : 'rgba(231,211,168,.5)'} strokeWidth={chosen ? 3 : 1.5} />
              <circle cx={d.x} cy={d.y - 8} r="6" fill={chosen ? '#7C0D1F' : '#E7D3A8'} />
              <text x={d.x} y={d.y + 15} textAnchor="middle" fontSize="14" fontWeight="800" fill={chosen ? '#A3122A' : '#FBF7F0'}>{d.group}</text>
            </g>
          );
        })}

        {/* Network hub */}
        <g className="sbl-heart">
          <circle cx={HUB.x} cy={HUB.y} r="44" fill="url(#sbl-hub)" stroke="#E7D3A8" strokeWidth="2" />
          <path d={DROP} fill="#FFF8EE" transform="translate(200 186) scale(1.5)" />
          <text x="200" y="218" textAnchor="middle" fontSize="13" fontWeight="800" letterSpacing="1.5" fill="#FFF8EE">SBDN</text>
        </g>

        {step === 2 && (
          <g key={`chips-${run}`}>
            <Chip x={116} y={214} text="APP" delay={0.15} />
            <Chip x={200} y={274} text="SMS" delay={0.4} />
            <Chip x={284} y={214} text="EMAIL" delay={0.65} />
          </g>
        )}

        {saved && (
          <g key={`saved-${run}`}>
            {[40, 130, 270, 360, 165, 235].map((x, i) => (
              <g key={x} transform={`translate(${x} ${i % 2 ? 260 : 330})`}>
                <path className="sbl-rise" d={DROP} fill={i % 2 ? '#E7D3A8' : '#FF5C72'} style={{ animationDelay: `${i * 0.28}s` }} />
              </g>
            ))}
            <g className="sbl-pop">
              <circle cx="232" cy="86" r="15" fill="#E7D3A8" />
              <path d="M225 86l5 5 9-10" fill="none" stroke="#2A070D" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <Chip x={64} y={105} text="+50" delay={0.3} />
            <Chip x={322} y={263} text="+50" delay={0.5} />
          </g>
        )}

        {/* Heartbeat: urgent at first, calm once the request is met */}
        <path
          className="sbl-ecg"
          pathLength="100"
          stroke={saved ? '#E7D3A8' : '#FF6B7E'}
          style={{ animationDuration: saved ? '2.8s' : '1.7s' }}
          d="M8 366H112l9-6 8 6h16l8-18 11 30 10-18 7 6h42l9-9 9 9h30l8-18 11 30 10-18 7 6h85"
        />
      </svg>

      <figcaption key={step} className="sbl-caption relative text-center" style={{ minHeight: 76 }}>
        <p className="sbdn-serif text-lg sm:text-xl font-semibold leading-snug">{title}</p>
        <p className="text-[13px] sm:text-sm mt-1" style={{ color: 'rgba(251,247,240,.78)' }}>{detail}</p>
      </figcaption>

      <div className="relative flex items-center gap-3 mt-2">
        <button type="button" className="sbl-btn" aria-label={paused ? text.play : text.pause} onClick={() => setPaused((p) => !p)}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
            {paused ? <path d="M3 1.5v11L12.5 7z" /> : <path d="M2.5 1.5h3v11h-3zM8.5 1.5h3v11h-3z" />}
          </svg>
        </button>
        <div className="flex-1 flex gap-1.5">
          {text.steps.map((s, i) => (
            <button
              key={s[0]}
              type="button"
              className={`sbl-seg ${i < step ? 'done' : i === step ? 'now' : ''}`}
              aria-label={`${text.step} ${i + 1}: ${s[0]}`}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => goTo(i)}
            >
              <span>
                <i
                  key={i === step ? `run-${run}` : 'idle'}
                  onAnimationEnd={i === step ? () => goTo((step + 1) % text.steps.length) : undefined}
                />
              </span>
            </button>
          ))}
        </div>
      </div>
    </figure>
  );
}