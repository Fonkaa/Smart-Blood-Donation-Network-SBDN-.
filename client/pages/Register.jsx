import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';

const LICENSE_REGEX = /^ABC-\d+$/i;
const ETH_PHONE_REGEX = /^(07|09)\d{8}$|^\+251(7|9)\d{8}$/;

function calculateAge(dobString) {
  if (!dobString) return null;
  const dob = new Date(dobString);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

function normalizePhone(rawPhone) {
  const cleaned = rawPhone.replace(/\s+/g, '').trim();
  if (/^\+251(7|9)\d{8}$/.test(cleaned)) {
    return '0' + cleaned.slice(4);
  }
  return cleaned;
}

export default function Register() {
  const [role, setRole] = useState('donor');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    blood_group: 'A+',
    date_of_birth: '',
    weight_kg: '',
    gender: 'Male',
    address: '',
    hospital_name: '',
    license_number: '',
    latitude: '9.0300',
    longitude: '38.7400',
  });
  const [error, setError] = useState('');
  const [selectedLang, setSelectedLang] = useState('en');
  const navigate = useNavigate();

  useEffect(() => {
    const match = document.cookie.match(/googtrans=\/en\/([a-z]{2})/);
    if (match && match[1]) {
      setSelectedLang(match[1]);
    }
  }, []);

  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    setSelectedLang(lang);

    if (lang === 'en') {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=' + document.domain + '; path=/;';
      window.location.reload();
      return;
    }

    const applyGoogleTranslate = () => {
      const googleSelect = document.querySelector('.goog-te-combo');
      if (googleSelect) {
        googleSelect.value = lang;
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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    setError('');
  };

  const validateForm = () => {
    const normalizedPhone = normalizePhone(formData.phone);
    if (!ETH_PHONE_REGEX.test(normalizedPhone)) {
      return 'Please enter a valid unique phone number (10 digits starting with 07 or 09, or +2517 / +2519).';
    }

    if (role === 'donor') {
      const issues = [];
      const age = calculateAge(formData.date_of_birth);
      const weight = parseFloat(formData.weight_kg);

      if (age === null || age < 18) {
        issues.push(
          age === null
            ? 'Please enter a valid date of birth (donor must be at least 18 years old).'
            : `Donor must be at least 18 years old (current age: ${age}).`
        );
      }

      if (Number.isNaN(weight) || weight <= 0 || weight < 50) {
        issues.push(
          Number.isNaN(weight) || weight <= 0
            ? 'Please enter a valid weight (50 kg or greater required).'
            : `Registration blocked: donor weight must be 50 kg or greater (entered: ${weight} kg).`
        );
      }

      if (issues.length > 0) {
        return issues.join(' ');
      }
    }

    if (role === 'hospital') {
      const normalizedLicense = formData.license_number.trim().toUpperCase();
      if (!LICENSE_REGEX.test(normalizedLicense)) {
        return 'Hospital license number must start with "ABC-" followed by numbers (for example, ABC-1024) and be unique.';
      }
    }

    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationMessage = validateForm();
    if (validationMessage) {
      setError(validationMessage);
      toast.error(validationMessage);
      return;
    }

    const loadingToast = toast.loading('Creating your secure account...');
    const normalizedPhone = normalizePhone(formData.phone);

    try {
      const payload = {
        ...formData,
        phone: normalizedPhone,
        role,
        ...(role === 'hospital'
          ? { license_number: formData.license_number.trim().toUpperCase() }
          : {}),
      };

      await API.post('/auth/register', payload);
      toast.dismiss(loadingToast);
      toast.success('Registration successful! Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.dismiss(loadingToast);
      const backendError = err.response?.data?.error || '';
      const isDuplicatePhone =
        /phone/i.test(backendError) &&
        /(unique|already exists|duplicate|in use|registered)/i.test(backendError);
      const isDuplicateLicense =
        role === 'hospital' &&
        /license/i.test(backendError) &&
        /(unique|already exists|duplicate|in use|registered)/i.test(backendError);

      let errorMsg = backendError || 'Registration failed. Please check your inputs.';
      if (isDuplicatePhone) {
        errorMsg = `Phone number "${normalizedPhone}" is already registered. Please enter a unique phone number.`;
      } else if (isDuplicateLicense) {
        errorMsg = `License number "${formData.license_number.trim().toUpperCase()}" is already registered. Please enter a unique ABC-<number> license.`;
      }

      setError(errorMsg);
      toast.error(errorMsg);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-between py-10 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: '#F5EEE2',
        color: '#1E2421',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        fontSize: '18px',
        lineHeight: 1.6,
        overflowX: 'clip',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
        .sbdn-serif { font-family: 'Fraunces', Georgia, serif; }
        .sbdn-input {
          width: 100%;
          padding: 12px 16px;
          background-color: #F5EEE2;
          border: 1px solid #DDD5C5;
          border-radius: 12px;
          font-weight: 500;
          color: #1E2421;
          font-size: 16px;
          transition: border-color 150ms ease;
        }
        .sbdn-input:focus {
          outline: none;
          border-color: #1F5C4D;
        }
        .goog-te-banner-frame.skiptranslate, body > .skiptranslate { display: none !important; }
        body { top: 0px !important; }
      `}</style>

      {/* Top Bar */}
      <div className="max-w-lg w-full mx-auto flex items-center justify-between gap-3 mb-6">
        <Link to="/" className="inline-flex items-center gap-2.5 text-sm font-semibold" style={{ color: '#1F5C4D' }}>
          <span
            className="w-10 h-10 rounded-[14px] inline-flex items-center justify-center"
            style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </span>
          <span className="sbdn-serif font-bold text-lg" style={{ color: '#1E2421' }}>SBDN Enterprise</span>
        </Link>

        <select
          aria-label="Select language"
          value={selectedLang}
          onChange={handleLanguageChange}
          className="notranslate cursor-pointer text-sm font-medium px-4 py-2 rounded-full"
          style={{
            backgroundColor: '#EDE5D5',
            color: '#1E2421',
            border: '1px solid #DDD5C5',
          }}
        >
          <option value="en">English</option>
          <option value="am">አማርኛ</option>
          <option value="om">Afaan Oromoo</option>
        </select>
      </div>

      {/* Registration Card */}
      <div
        className="max-w-lg w-full mx-auto space-y-6 p-7 sm:p-10"
        style={{
          backgroundColor: '#EDE5D5',
          border: '1px solid #DDD5C5',
          borderRadius: '18px',
        }}
      >
        <div className="text-center space-y-2">
          <div
            className="w-12 h-12 rounded-[14px] flex items-center justify-center mx-auto"
            style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
          <h2 className="sbdn-serif text-2xl sm:text-3xl font-semibold" style={{ color: '#1E2421' }}>
            Create an Account
          </h2>
          <p className="text-sm" style={{ color: '#55605B' }}>
            Join the Smart Blood Donation Network
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-[12px] text-sm font-medium"
            style={{
              backgroundColor: '#F5EEE2',
              border: '1px solid #1F5C4D',
              color: '#17463A',
            }}
          >
            {error}
          </div>
        )}

        {/* Role Switcher */}
        <div
          className="grid grid-cols-2 gap-2 p-1.5 rounded-[12px]"
          style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5' }}
        >
          <button
            type="button"
            onClick={() => handleRoleSwitch('donor')}
            className="py-2.5 text-sm font-semibold rounded-[10px] transition cursor-pointer"
            style={
              role === 'donor'
                ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                : { backgroundColor: 'transparent', color: '#55605B' }
            }
          >
            Standby Donor
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch('hospital')}
            className="py-2.5 text-sm font-semibold rounded-[10px] transition cursor-pointer"
            style={
              role === 'hospital'
                ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                : { backgroundColor: 'transparent', color: '#55605B' }
            }
          >
            Hospital Portal
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
              Full Name
            </label>
            <input
              name="name"
              type="text"
              required
              value={formData.name}
              onChange={handleChange}
              className="sbdn-input"
              placeholder="Abebe Kebede"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
              Email Address
            </label>
            <input
              name="email"
              type="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="sbdn-input"
              placeholder="name@example.com"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
              Password
            </label>
            <input
              name="password"
              type="password"
              required
              value={formData.password}
              onChange={handleChange}
              className="sbdn-input"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
              Unique Phone Number
            </label>
            <input
              name="phone"
              type="text"
              required
              value={formData.phone}
              onChange={handleChange}
              className="notranslate sbdn-input"
              placeholder="0912345678 or +251912345678"
            />
          </div>

          {role === 'donor' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                    Blood Group
                  </label>
                  <select
                    name="blood_group"
                    value={formData.blood_group}
                    onChange={handleChange}
                    className="notranslate sbdn-input cursor-pointer"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                    Gender
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="sbdn-input cursor-pointer"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                    Date of Birth (18+ required)
                  </label>
                  <input
                    name="date_of_birth"
                    type="date"
                    required
                    value={formData.date_of_birth}
                    onChange={handleChange}
                    className="sbdn-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                    Weight (kg, min 50 kg)
                  </label>
                  <input
                    name="weight_kg"
                    type="number"
                    step="0.1"
                    min="50"
                    required
                    value={formData.weight_kg}
                    onChange={handleChange}
                    className="sbdn-input"
                    placeholder="50"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                  Hospital Name
                </label>
                <input
                  name="hospital_name"
                  type="text"
                  required
                  value={formData.hospital_name}
                  onChange={handleChange}
                  className="sbdn-input"
                  placeholder="St. Paul Hospital"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                  Unique License Number (ABC-Number)
                </label>
                <input
                  name="license_number"
                  type="text"
                  required
                  value={formData.license_number}
                  onChange={handleChange}
                  pattern="ABC-\d+"
                  title="Must start with ABC- followed by numbers (e.g., ABC-1024)"
                  className="notranslate sbdn-input"
                  placeholder="ABC-1024"
                />
                <p className="text-xs mt-1" style={{ color: '#55605B' }}>
                  Format: <span className="notranslate font-semibold">ABC-</span> followed by a unique number.
                </p>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
              Address / Location
            </label>
            <input
              name="address"
              type="text"
              required
              value={formData.address}
              onChange={handleChange}
              className="sbdn-input"
              placeholder="Addis Ababa, Bole Sub-City"
            />
          </div>

          <button
            type="submit"
            className="w-full h-14 px-6 font-semibold text-base rounded-[12px] transition cursor-pointer mt-2"
            style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
          >
            Register as {role === 'donor' ? 'Donor Hero' : 'Hospital Portal'} →
          </button>
        </form>

        <div className="text-center pt-3 space-y-3" style={{ borderTop: '1px solid #DDD5C5' }}>
          <p className="text-sm" style={{ color: '#55605B' }}>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold underline" style={{ color: '#1F5C4D' }}>
              Login here
            </Link>
          </p>
          <div>
            <Link to="/" className="text-sm font-medium" style={{ color: '#55605B' }}>
              ← Back to Homepage
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-lg w-full mx-auto mt-6 text-center text-xs" style={{ color: '#55605B' }}>
        © 2026 SBDN Ethiopia. All rights reserved.
      </div>
    </div>
  );
}