import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../services/api';

export default function Home() {
  const [stats, setStats] = useState({ totalDonors: 120, totalHospitals: 15, totalRequests: 45 });
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (token && user.role) {
      if (user.role === 'hospital') navigate('/hospital-dashboard');
      else if (user.role === 'donor') navigate('/donor-dashboard');
      else if (user.role === 'admin') navigate('/admin-dashboard');
    }

    fetchPublicStats();
  }, [navigate]);

  const fetchPublicStats = async () => {
    try {
      const res = await API.get('/admin/stats');
      setStats(res.data);
    } catch (err) {
      setStats({ totalDonors: 120, totalHospitals: 15, totalRequests: 45 });
    }
  };

  const handleLanguageChange = (e) => {
    const selectedLang = e.target.value;

    if (selectedLang === 'en') {
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=" + document.domain + "; path=/;";
      window.location.reload();
      return;
    }

    const applyGoogleTranslate = () => {
      const googleSelect = document.querySelector('.goog-te-combo');
      if (googleSelect) {
        googleSelect.value = selectedLang;
        googleSelect.dispatchEvent(new Event('change'));
        return true;
      }
      return false;
    };

    if (!applyGoogleTranslate()) {
      const interval = setInterval(() => {
        if (applyGoogleTranslate()) {
          clearInterval(interval);
        }
      }, 30);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-red-600 selection:text-white flex flex-col justify-between">
      
      {/* 1. LUXURY FIXED NAVBAR */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 px-6 lg:px-16 py-4 flex justify-between items-center shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-red-600 text-white rounded-2xl flex items-center justify-center text-xl font-black shadow-md shadow-red-200">
            🩸
          </div>
          <div>
            <span className="font-black text-lg text-slate-900 tracking-tight">SBDN Enterprise</span>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ethiopian National Health Grid</p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-8 text-xs font-extrabold text-slate-600">
          <a href="#about" className="hover:text-red-600 transition">About System</a>
          <a href="#importance" className="hover:text-red-600 transition">Why Donate</a>
          <a href="#history" className="hover:text-red-600 transition">Ethiopian Legacy</a>
          <a href="#how-it-works" className="hover:text-red-600 transition">Operations</a>
        </div>

        <div className="flex items-center gap-3">
          {/* 👉 Google Translate Navbar Switcher */}
          <select
            onChange={handleLanguageChange}
            defaultValue="en"
            className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer focus:outline-none"
          >
            <option value="en">English</option>
            <option value="am">አማርኛ</option>
            <option value="om">Afaan Oromoo</option>
          </select>

          <Link to="/login" className="px-4 py-2.5 text-xs font-extrabold text-slate-700 hover:text-red-600 transition hidden sm:inline-block">
            Sign In
          </Link>
          <Link to="/register" className="px-5 py-2.5 bg-red-600 text-white rounded-2xl text-xs font-extrabold shadow-md shadow-red-200 hover:bg-red-700 transition">
            Become a Donor Hero
          </Link>
        </div>
      </nav>

      {/* 2. HERO SECTION */}
      <header className="max-w-6xl mx-auto px-6 py-20 lg:py-28 text-center space-y-8">
        <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 px-4 py-2 rounded-full text-red-700 font-extrabold text-xs uppercase tracking-wider shadow-xs">
          <span>⚡ Official National Blood & Emergency Coordination Grid</span>
        </div>
        
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-slate-900 tracking-tight leading-[1.1]">
          Saving Lives Across Ethiopia Through <span className="text-red-600">Real-Time</span> Blood Mobilization.
        </h1>
        
        <p className="text-base sm:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed font-medium">
          Powered by the Smart Blood Donation Network (SBDN), our platform connects regional hospitals with verified standby donors instantly—eliminating critical delays during surgical procedures, trauma care, and maternal emergencies.
        </p>

        <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
          <Link to="/register" className="bg-red-600 text-white px-8 py-4 rounded-2xl font-black shadow-xl shadow-red-200 hover:bg-red-700 transition text-sm sm:text-base flex items-center justify-center gap-2">
            <span>Register as a Donor Hero</span>
            <span>❤️</span>
          </Link>
          <Link to="/login" className="bg-white text-slate-800 border border-slate-200 px-8 py-4 rounded-2xl font-black hover:bg-slate-100 transition text-sm sm:text-base flex items-center justify-center gap-2 shadow-xs">
            <span>Hospital Portal Access</span>
            <span>🏥</span>
          </Link>
        </div>
      </header>

      {/* 3. LIVE METRICS BAR */}
      <section className="max-w-6xl mx-auto px-6 pb-16 w-full">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white p-8 lg:p-10 rounded-3xl shadow-sm border border-slate-200/80 text-center">
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Standby Donors</p>
            <h3 className="notranslate text-4xl lg:text-5xl font-black text-slate-900">{stats.totalDonors || 120}+</h3>
            <p className="text-xs text-emerald-600 font-semibold pt-1">🟢 Verified & Ready to Respond</p>
          </div>
          <div className="border-y md:border-y-0 md:border-x border-slate-100 py-6 md:py-0 space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Partner Hospitals</p>
            <h3 className="notranslate text-4xl lg:text-5xl font-black text-slate-900">{stats.totalHospitals || 15}+</h3>
            <p className="text-xs text-blue-600 font-semibold pt-1">⚡ Inter-Hospital Blood Exchange</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Emergencies Handled</p>
            <h3 className="notranslate text-4xl lg:text-5xl font-black text-red-600">{stats.totalRequests || 45}+</h3>
            <p className="text-xs text-slate-500 font-semibold pt-1">🌟 Lives Saved & Restocked</p>
          </div>
        </div>
      </section>

      {/* 4. EXTENSIVE SCROLLABLE INFORMATION & GALLERY SECTIONS */}
      <section id="importance" className="max-w-6xl mx-auto px-6 py-16 space-y-28 w-full">
        
        {/* Gallery Block 1: The Vital Importance of Blood Donation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="bg-red-50 text-red-600 font-extrabold text-xs px-3.5 py-1.5 rounded-full uppercase tracking-wider border border-red-200">
              🩸 National Health Priority
            </span>
            <h2 className="text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">The Vital Importance of Blood Donation in Ethiopia</h2>
            <p className="text-slate-600 leading-relaxed text-sm lg:text-base">
              Blood is an irreplaceable medical lifeline. Across Addis Ababa and regional healthcare centers, constant blood supplies are urgently needed to treat surgical trauma, postpartum hemorrhage, childhood anemia, and chronic hematological disorders. 
            </p>
            <p className="text-slate-600 leading-relaxed text-sm lg:text-base">
              Because whole blood has a limited shelf life (typically 35 to 42 days), maintaining a steady, uninterrupted reserve requires continuous voluntary mobilization rather than relying solely on emergency replacement during crises.
            </p>
            <ul className="space-y-3 text-sm font-bold text-slate-700">
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs shrink-0">✓</span>
                <span>Immediate availability for emergency trauma and major surgery units.</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs shrink-0">✓</span>
                <span>Substantially lowers maternal mortality risks during childbirth complications.</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs shrink-0">✓</span>
                <span>Supplies vital platelets and plasma components for cancer and oncology patients.</span>
              </li>
            </ul>
          </div>
          <div className="relative group overflow-hidden rounded-3xl shadow-xl border border-slate-200 bg-slate-100">
            <img 
              src="https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&q=80&w=1000" 
              alt="Voluntary Blood Donation Drive" 
              className="w-full h-80 lg:h-[420px] object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex items-end p-8">
              <div>
                <p className="text-white font-extrabold text-base">Voluntary Solidarity</p>
                <p className="text-slate-300 text-xs mt-1">Community blood drives are the cornerstone of safe national healthcare systems.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Gallery Block 2: Historical Legacy & Humanitarian Milestones */}
        <div id="history" className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="order-2 lg:order-1 relative group overflow-hidden rounded-3xl shadow-xl border border-slate-200 bg-slate-100">
            <img 
              src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=1000" 
              alt="Medical Laboratory Testing" 
              className="w-full h-80 lg:h-[420px] object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex items-end p-8">
              <div>
                <p className="text-white font-extrabold text-base">Rigorous Laboratory Screening</p>
                <p className="text-slate-300 text-xs mt-1">Every unit undergoes strict serological testing to guarantee 100% transfusion safety.</p>
              </div>
            </div>
          </div>
          <div className="order-1 lg:order-2 space-y-6">
            <span className="bg-blue-50 text-blue-600 font-extrabold text-xs px-3.5 py-1.5 rounded-full uppercase tracking-wider border border-blue-200">
              📜 Ethiopian Humanitarian Legacy
            </span>
            <h2 className="text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">Building on Decades of Blood Banking History</h2>
            <p className="text-slate-600 leading-relaxed text-sm lg:text-base">
              Blood banking services in Ethiopia trace their pioneering roots back to 1969, initially established under the auspices of the Ethiopian Red Cross Society (ERCS). Over the decades, humanitarian organizations and government health bureaus have worked hand-in-hand to expand blood collection centers and build public awareness.
            </p>
            <p className="text-slate-600 leading-relaxed text-sm lg:text-base">
              Today, SBDN builds upon this proud heritage by introducing modern digital infrastructure—integrating real-time web sockets, automated inventory synchronization, and direct donor-to-hospital coordination to ensure no emergency request goes unanswered.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
                <h4 className="font-black text-slate-900 text-sm">🏛️ Institutional Growth</h4>
                <p className="text-xs text-slate-500">Expanding from centralized clinics to nationwide regional networks.</p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
                <h4 className="font-black text-slate-900 text-sm">⚡ Digital Modernization</h4>
                <p className="text-xs text-slate-500">Replacing manual phone trees with instant WebSocket emergency pings.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Gallery Block 3: Safety, Cooldowns & Community Rewards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="bg-emerald-50 text-emerald-600 font-extrabold text-xs px-3.5 py-1.5 rounded-full uppercase tracking-wider border border-emerald-200">
              🛡️ Donor Welfare & Safety Protocols
            </span>
            <h2 className="text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">Protecting Donors Through Scientific Cooldowns</h2>
            <p className="text-slate-600 leading-relaxed text-sm lg:text-base">
              At SBDN, donor health and physiological recovery are paramount. Donating whole blood is entirely safe, and our system enforces a strict **56-day health recovery cooldown** automatically after each successful donation.
            </p>
            <p className="text-slate-600 leading-relaxed text-sm lg:text-base">
              This cooldown period allows your body adequate time to replenish red blood cells and iron levels. Simultaneously, our gamified milestone program rewards your civic dedication with points, tier badges (*Active Hero*, *Gold Contributor*, *Elite Lifesaver*), and community recognition.
            </p>
            <ul className="space-y-3 text-sm font-bold text-slate-700">
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs shrink-0">✓</span>
                <span>Automatic health recovery tracking with personalized countdown indicators.</span>
              </li>
              <li className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs shrink-0">✓</span>
                <span>Earn +50 reward points and climb regional impact leaderboards.</span>
              </li>
            </ul>
          </div>
          <div className="relative group overflow-hidden rounded-3xl shadow-xl border border-slate-200 bg-slate-100">
            <img 
              src="https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=1000" 
              alt="Community Donors Together" 
              className="w-full h-80 lg:h-[420px] object-cover group-hover:scale-105 transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex items-end p-8">
              <div>
                <p className="text-white font-extrabold text-base">Heroes of Tomorrow</p>
                <p className="text-slate-300 text-xs mt-1">Join thousands of Ethiopian citizens committed to health, empathy, and national resilience.</p>
              </div>
            </div>
          </div>
        </div>

      </section>

      {/* 5. STEP-BY-STEP HOW IT WORKS */}
      <section id="how-it-works" className="bg-white border-y border-slate-200 py-20 px-6">
        <div className="max-w-6xl mx-auto space-y-16">
          <div className="text-center space-y-3">
            <h2 className="text-3xl lg:text-4xl font-black text-slate-900">How the SBDN Network Operates</h2>
            <p className="text-sm text-slate-500 max-w-lg mx-auto">A seamless 3-step digital bridge connecting hospitals and donors in real time.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-50 p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="w-12 h-12 bg-red-600 text-white rounded-2xl flex items-center justify-center font-black text-lg shadow-md shadow-red-200">1</div>
              <h3 className="font-extrabold text-xl text-slate-900">Donors Register</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Sign up with your blood group, contact details, and precise location coordinates. Toggle your standby availability anytime.
              </p>
            </div>
            <div className="bg-slate-50 p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center font-black text-lg shadow-md shadow-blue-200">2</div>
              <h3 className="font-extrabold text-xl text-slate-900">Hospitals Broadcast</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                During critical shortages, hospitals issue verified emergency requests specifying blood group, units needed, and urgency level.
              </p>
            </div>
            <div className="bg-slate-50 p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="w-12 h-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center font-black text-lg shadow-md shadow-emerald-200">3</div>
              <h3 className="font-extrabold text-xl text-slate-900">Heroes Respond</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Nearby compatible donors receive instant notifications, commit to donate, schedule drop-offs, and save precious lives.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CALL TO ACTION BANNER */}
      <section className="max-w-6xl mx-auto px-6 py-20 w-full">
        <div className="bg-gradient-to-r from-red-600 to-rose-700 p-8 lg:p-14 rounded-3xl text-white shadow-xl flex flex-col lg:flex-row justify-between items-center gap-8">
          <div className="space-y-4 max-w-2xl">
            <span className="bg-white/20 text-white text-xs font-black px-4 py-2 rounded-full uppercase tracking-wider">
              ❤️ Your Community Needs You
            </span>
            <h2 className="text-3xl lg:text-5xl font-black tracking-tight leading-tight">Ready to Make an Impact? Register Today.</h2>
            <p className="text-red-100 text-sm lg:text-base leading-relaxed">
              Join Ethiopia's premier digital health network. Whether you are an individual wanting to donate blood or a hospital seeking reliable inventory management, SBDN is here for you.
            </p>
          </div>
          <div className="shrink-0 flex flex-col sm:flex-row gap-3">
            <Link to="/register" className="bg-white text-red-600 hover:bg-slate-100 px-8 py-4 rounded-2xl font-black text-sm lg:text-base shadow-lg transition text-center">
              Register as Donor 🚀
            </Link>
            <Link to="/login" className="bg-red-800 text-white hover:bg-red-900 px-8 py-4 rounded-2xl font-black text-sm lg:text-base shadow-lg transition text-center border border-red-700">
              Staff Sign In 🏥
            </Link>
          </div>
        </div>
      </section>

      {/* 7. FOOTER */}
      <footer className="border-t border-slate-200 bg-white py-12 px-6 text-center text-xs text-slate-400 space-y-2">
        <p className="font-extrabold text-slate-700 text-sm">Smart Blood Donation Network (SBDN) Enterprise Infrastructure</p>
        <p>© 2026 SBDN Ethiopia. All rights reserved. Secure Health Communications Enabled.</p>
      </footer>

    </div>
  );
}