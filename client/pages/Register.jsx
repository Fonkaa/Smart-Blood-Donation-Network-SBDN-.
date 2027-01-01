import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import AuthLayout, { PasswordInput } from './AuthLayout';

const LICENSE_REGEX = /^ABC-\d+$/i;
const PLUS251_PHONE_REGEX = /^\+251[79]\d{8}$/;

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

function formatPhoneWithPlus251(rawPhone) {
  const digitsOnly = String(rawPhone || '').replace(/\D/g, '');
  if (!digitsOnly) return '+251';

  let subscriberDigits = digitsOnly;
  if (subscriberDigits.startsWith('251')) {
    subscriberDigits = subscriberDigits.slice(3);
  }
  // Also covers "+251 0912..." typed after the country code.
  if (subscriberDigits.startsWith('0')) {
    subscriberDigits = subscriberDigits.slice(1);
  }

  return `+251${subscriberDigits}`;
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
  const [fieldErrors, setFieldErrors] = useState({});
  const { t } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const focusField = (name) => {
    const el = document.getElementById(`reg-${name}`);
    if (el) {
      el.focus({ preventScroll: false });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone') {
      // Keep what was typed so it can be edited and deleted; it is converted to +251 on submit.
      const nextPhone = value.replace(/[^\d+\s]/g, '');
      setFormData((prev) => ({ ...prev, phone: nextPhone }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (error) setError('');
  };

  const handleRoleSwitch = (nextRole) => {
    setRole(nextRole);
    setError('');
    setFieldErrors({});
  };

  const validateForm = () => {
    const nextFieldErrors = {};

    if (!formData.name.trim()) {
      nextFieldErrors.name = tr('regNameRequiredError', 'Please enter your full name.');
    }

    const emailTrimmed = formData.email.trim();
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      nextFieldErrors.email = tr('regEmailInvalidError', 'Please enter a valid email address.');
    }

    const normalizedPhone = formatPhoneWithPlus251(formData.phone);
    if (!PLUS251_PHONE_REGEX.test(normalizedPhone)) {
      nextFieldErrors.phone = tr(
        'regPhoneValidationError',
        'Please enter a valid unique phone number in +251 format (9 digits after +251 starting with 7 or 9).'
      );
    }

    if (!formData.password || formData.password.length < 6) {
      nextFieldErrors.password = tr(
        'regPasswordLengthError',
        'Password must be at least 6 characters long.'
      );
    }

    if (role === 'donor') {
      const age = calculateAge(formData.date_of_birth);
      const weight = parseFloat(formData.weight_kg);

      if (age === null || age < 18) {
        nextFieldErrors.date_of_birth =
          age === null
            ? tr('regDobInvalidError', 'Please enter a valid date of birth (donor must be at least 18 years old).')
            : tr('regAgeUnder18Error', 'Donor must be at least 18 years old (current age: {age}).').replace('{age}', age);
      }

      if (Number.isNaN(weight) || weight <= 0 || weight < 50) {
        nextFieldErrors.weight_kg =
          Number.isNaN(weight) || weight <= 0
            ? tr('regWeightInvalidError', 'Please enter a valid weight (50 kg or greater required).')
            : tr('regWeightUnder50Error', 'Registration blocked: donor weight must be 50 kg or greater (entered: {weight} kg).').replace('{weight}', weight);
      }
    }

    if (role === 'hospital') {
      if (!formData.hospital_name.trim()) {
        nextFieldErrors.hospital_name = tr('regHospitalNameRequiredError', 'Please enter the hospital name.');
      }
      const normalizedLicense = formData.license_number.trim().toUpperCase();
      if (!LICENSE_REGEX.test(normalizedLicense)) {
        nextFieldErrors.license_number = tr(
          'regLicenseFormatError',
          'Hospital license number must start with "ABC-" followed by numbers (for example, ABC-1024) and be unique.'
        );
      }
    }

    if (!formData.address.trim()) {
      nextFieldErrors.address = tr('regAddressRequiredError', 'Please enter your address or location.');
    }

    return nextFieldErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    const nextFieldErrors = validateForm();
    const errorKeys = Object.keys(nextFieldErrors);
    if (errorKeys.length > 0) {
      const summaryMessage = Object.values(nextFieldErrors).join(' ');
      setFieldErrors(nextFieldErrors);
      setError(summaryMessage);
      toast.error(nextFieldErrors[errorKeys[0]]);
      focusField(errorKeys[0]);
      return;
    }

    const loadingToast = toast.loading(tr('creatingAccountToast', 'Creating your secure account...'));
    const normalizedPhone = formatPhoneWithPlus251(formData.phone);

    try {
      const payload = {
        ...formData,
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        address: formData.address.trim(),
        phone: normalizedPhone,
        role,
        ...(role === 'hospital'
          ? {
              hospital_name: formData.hospital_name.trim(),
              license_number: formData.license_number.trim().toUpperCase(),
            }
          : {}),
      };

      await API.post('/auth/register', payload);
      toast.dismiss(loadingToast);
      toast.success(tr('registrationSuccessToast', 'Registration successful! Please sign in.'));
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
      const isDuplicateEmail =
        /email/i.test(backendError) &&
        /(unique|already exists|duplicate|in use|registered)/i.test(backendError);

      let errorMsg = '';
      const mappedFieldErrors = {};

      if (!err.response) {
        errorMsg = tr(
          'regServerUnreachable',
          'Cannot reach the backend server. Please make sure the server is running and try again.'
        );
      } else if (isDuplicatePhone) {
        errorMsg = tr(
          'duplicatePhoneError',
          'Phone number "{phone}" is already registered. Please enter a unique phone number.'
        ).replace('{phone}', normalizedPhone);
        mappedFieldErrors.phone = errorMsg;
      } else if (isDuplicateLicense) {
        errorMsg = tr(
          'duplicateLicenseError',
          'License number "{license}" is already registered. Please enter a unique ABC-<number> license.'
        ).replace('{license}', formData.license_number.trim().toUpperCase());
        mappedFieldErrors.license_number = errorMsg;
      } else if (isDuplicateEmail) {
        errorMsg = backendError;
        mappedFieldErrors.email = errorMsg;
      } else if (backendError) {
        errorMsg = backendError;
        if (/email/i.test(backendError)) mappedFieldErrors.email = errorMsg;
        else if (/phone/i.test(backendError)) mappedFieldErrors.phone = errorMsg;
        else if (/password/i.test(backendError)) mappedFieldErrors.password = errorMsg;
        else if (/name/i.test(backendError) && /hospital/i.test(backendError)) mappedFieldErrors.hospital_name = errorMsg;
        else if (/name/i.test(backendError)) mappedFieldErrors.name = errorMsg;
        else if (/license/i.test(backendError)) mappedFieldErrors.license_number = errorMsg;
        else if (/18|birth|age/i.test(backendError)) mappedFieldErrors.date_of_birth = errorMsg;
        else if (/weight|50/i.test(backendError)) mappedFieldErrors.weight_kg = errorMsg;
      } else {
        errorMsg = tr(
          'regUnexpectedServerError',
          'Server returned an unexpected response (HTTP {status}). Please make sure the backend API is running on the right port.'
        ).replace('{status}', err.response.status);
      }

      setError(errorMsg);
      setFieldErrors(mappedFieldErrors);
      const firstMappedField = Object.keys(mappedFieldErrors)[0];
      if (firstMappedField) focusField(firstMappedField);
      toast.error(errorMsg);
    }
  };

  const [busy, setBusy] = useState(false);

  // UI only: shows a spinner while handleSubmit runs and blocks double submits.
  const onFormSubmit = async (e) => {
    setBusy(true);
    try {
      await handleSubmit(e);
    } finally {
      setBusy(false);
    }
  };

  // 'idle' | 'loading' | 'done' | 'error'
  const [locationState, setLocationState] = useState('idle');

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationState('error');
      return;
    }
    setLocationState('loading');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setFormData((prev) => ({ ...prev, latitude: String(coords.latitude), longitude: String(coords.longitude) }));
        setLocationState('done');
      },
      () => setLocationState('error'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // The drop in the side panel fills as the required fields are completed.
  const requiredFields = [
    'name', 'email', 'phone', 'password', 'address',
    ...(role === 'donor' ? ['date_of_birth', 'weight_kg'] : ['hospital_name', 'license_number']),
  ];
  const filled = requiredFields.filter((key) => String(formData[key]).trim()).length;
  const level = busy ? 0.97 : 0.2 + (0.7 * filled) / requiredFields.length;

  const field = (name, label, props = {}) => {
    const fieldError = fieldErrors[name];
    return (
      <div>
        <label htmlFor={`reg-${name}`} className="sbdn-label">
          {label}
        </label>
        <input
          id={`reg-${name}`}
          name={name}
          type="text"
          required
          value={formData[name]}
          onChange={handleChange}
          aria-invalid={fieldError ? 'true' : undefined}
          aria-describedby={fieldError ? `reg-${name}-error` : undefined}
          className="sbdn-input"
          {...props}
        />
        {fieldError && (
          <p id={`reg-${name}-error`} className="sbdn-field-error">
            {fieldError}
          </p>
        )}
      </div>
    );
  };

  const chip = (name, value, label) => (
    <label key={value} className="sbdn-chip">
      <input type="radio" name={name} value={value} checked={formData[name] === value} onChange={handleChange} />
      <span>{label}</span>
    </label>
  );

  return (
    <AuthLayout page="register" level={level}>
      <div className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="sbdn-title">{tr('createAccountTitle', 'Create an Account')}</h2>
            <p className="sbdn-sub">{tr('joinSbdnSubtitle', 'Join the Smart Blood Donation Network')}</p>
          </div>

          <div className="sbdn-seg shrink-0">
            <button type="button" aria-pressed={role === 'donor'} onClick={() => handleRoleSwitch('donor')}>
              {tr('standbyDonorTab', 'Standby Donor')}
            </button>
            <button type="button" aria-pressed={role === 'hospital'} onClick={() => handleRoleSwitch('hospital')}>
              {t('hospitalPortal')}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="sbdn-alert">
            {error}
          </div>
        )}

        <form className="space-y-5" onSubmit={onFormSubmit} noValidate>
          <section>
            <h3 className="sbdn-section">{tr('regAccountSection', 'Account details')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1fr_1.25fr_1fr_1fr] gap-3">
              {field('name', t('fullName'), { autoComplete: 'name', placeholder: tr('fullNamePlaceholder', 'Abebe Kebede') })}
              {field('email', t('emailAddress'), { type: 'email', autoComplete: 'email', placeholder: 'name@example.com' })}
              {field('phone', tr('uniquePhoneLabel', 'Unique Phone Number'), {
                inputMode: 'tel',
                autoComplete: 'tel',
                placeholder: '0912345678',
              })}
              <div>
                <label htmlFor="reg-password" className="sbdn-label">
                  {t('password')}
                </label>
                <PasswordInput
                  id="reg-password"
                  name="password"
                  required
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                  aria-invalid={fieldErrors.password ? 'true' : undefined}
                  aria-describedby={fieldErrors.password ? 'reg-password-error' : undefined}
                  placeholder="••••••••"
                  showLabel={tr('showPassword', 'Show password')}
                  hideLabel={tr('hidePassword', 'Hide password')}
                />
                {fieldErrors.password && (
                  <p id="reg-password-error" className="sbdn-field-error">
                    {fieldErrors.password}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section>
            <h3 className="sbdn-section">
              {role === 'donor' ? tr('regDonorSection', 'Donor health profile') : tr('regHospitalSection', 'Hospital details')}
            </h3>
            <div className="space-y-3">
              {role === 'donor' ? (
                <>
                  <fieldset>
                    <legend className="sbdn-label">{t('bloodGroup')}</legend>
                    <div className="grid grid-cols-4 md:grid-cols-8 gap-2 notranslate">
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => chip('blood_group', bg, bg))}
                    </div>
                  </fieldset>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <fieldset>
                      <legend className="sbdn-label">{t('gender')}</legend>
                      <div className="grid grid-cols-2 gap-2">
                        {chip('gender', 'Male', t('male'))}
                        {chip('gender', 'Female', t('female'))}
                      </div>
                    </fieldset>
                    {field('date_of_birth', tr('dobLabel', 'Date of Birth (18+)'), { type: 'date' })}
                    {field('weight_kg', tr('weightLabel', 'Weight (min 50 kg)'), { type: 'number', step: '0.1', min: '50', placeholder: '50' })}
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {field('hospital_name', t('hospitalName'), { placeholder: tr('hospitalNamePlaceholder', 'St. Paul Hospital') })}
                  {field('license_number', tr('uniqueLicenseLabel', 'License (ABC-Number)'), {
                    pattern: 'ABC-\\d+',
                    title: tr('licensePatternTitle', 'Must start with ABC- followed by numbers (e.g., ABC-1024)'),
                    placeholder: 'ABC-1024',
                  })}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start gap-x-3 gap-y-1">
                {field('address', tr('addressLocationLabel', 'Address / Location'), {
                  placeholder: tr('addressPlaceholder', 'Addis Ababa, Bole Sub-City'),
                })}
                <button type="button" className="sbdn-link text-xs sm:h-10 sm:mt-5 text-left" onClick={useMyLocation} disabled={locationState === 'loading'}>
                  📍 {tr('useMyLocationBtn', 'Use my current location')}
                </button>
                <span className="text-xs sm:col-span-2 empty:hidden" role="status" style={{ color: locationState === 'error' ? '#A3122A' : '#6B605C' }}>
                  {locationState === 'loading' && tr('locationLoading', 'Getting your location...')}
                  {locationState === 'done' && `✓ ${tr('locationSaved', 'Location saved')}`}
                  {locationState === 'error' && tr('locationError', 'Location unavailable. Allow location access and try again.')}
                </span>
              </div>
            </div>
          </section>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="au-eligibility text-xs" style={{ color: '#6B605C' }}>
              {role === 'hospital'
                ? `${tr('licenseFormatHintPrefix', 'Format:')} ABC- ${tr('licenseFormatHintSuffix', 'followed by a unique number.')}`
                : tr('donorEligibilityHint', '18+ age and 50+ kg weight required for standby eligibility.')}
            </p>
            <button type="submit" className="sbdn-btn w-full sm:w-auto shrink-0" disabled={busy}>
              {busy && <span className="sbdn-spinner" aria-hidden="true" />}
              {role === 'donor' ? `${t('registerAsDonor')} →` : `${tr('registerAsHospitalBtn', 'Register as Hospital Portal')} →`}
            </button>
          </div>
        </form>

        <div className="sbdn-foot">
          <span>
            {t('alreadyHaveAccount')}{' '}
            <Link to="/login" className="sbdn-link">
              {t('loginHere')}
            </Link>
          </span>
          <Link to="/" className="sbdn-muted-link">
            ← {tr('backToHomepage', 'Back to Homepage')}
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}