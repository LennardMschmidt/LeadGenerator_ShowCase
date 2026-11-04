import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import { AppAlertToast } from '../ui/AppAlertToast';
import {
  clearBusinessProfileInBackend,
  fetchBusinessProfileFromBackend,
  saveBusinessProfileToBackend,
} from './api';
import {
  clearBusinessProfile,
  getBusinessProfile,
  saveBusinessProfile,
} from './businessProfileStorage';
import {
  BusinessProfile,
  PreferredContactMethod,
  PrimaryProblem,
  TargetCustomerType,
} from './types';
import { toFriendlyErrorFromUnknown } from '../../lib/errorMessaging';

interface BusinessProfilePageProps {
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
  onNavigateBusinessProfile: () => void;
  onNavigateSavedSearches: () => void;
  onNavigateBilling: () => void;
  onNavigateAccountSettings: () => void;
  onLogout: () => void;
}

interface BusinessProfileFormState {
  businessName: string;
  businessCategory: string;
  businessLocation: string;
  serviceDescription: string;
  targetCustomerType: TargetCustomerType | '';
  primaryProblemsYouSolve: PrimaryProblem[];
  preferredContactMethod: PreferredContactMethod | '';
}

const TARGET_CUSTOMER_TYPE_OPTIONS: TargetCustomerType[] = [
  'Local Services',
  'Restaurants',
  'Clinics',
  'E-commerce',
  'SaaS',
  'Agencies',
];

const PRIMARY_PROBLEM_OPTIONS: PrimaryProblem[] = [
  'No Website',
  'Low Google Rating',
  'Outdated Branding',
  'Low Review Count',
  'No Social Media',
  'Poor SEO',
];

const CONTACT_METHOD_OPTIONS: PreferredContactMethod[] = ['Email', 'Phone', 'Both'];

const createEmptyForm = (): BusinessProfileFormState => ({
  businessName: '',
  businessCategory: '',
  businessLocation: '',
  serviceDescription: '',
  targetCustomerType: '',
  primaryProblemsYouSolve: [],
  preferredContactMethod: '',
});

const toFormState = (profile: BusinessProfile): BusinessProfileFormState => ({
  businessName: profile.businessName,
  businessCategory: profile.businessCategory,
  businessLocation: profile.businessLocation,
  serviceDescription: profile.serviceDescription,
  targetCustomerType: profile.targetCustomerType,
  primaryProblemsYouSolve: profile.primaryProblemsYouSolve,
  preferredContactMethod: profile.preferredContactMethod,
});

export function BusinessProfilePage({
  onNavigateHome,
  onNavigateDashboard,
  onNavigateBusinessProfile,
  onNavigateSavedSearches,
  onNavigateBilling,
  onNavigateAccountSettings,
  onLogout,
}: BusinessProfilePageProps) {
  const { t, tm } = useI18n();
  const [form, setForm] = useState<BusinessProfileFormState>(createEmptyForm);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isResettingProfile, setIsResettingProfile] = useState(false);
  const successTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const localProfile = getBusinessProfile();
    if (localProfile) {
      setForm(toFormState(localProfile));
    }

    let isMounted = true;
    const loadProfile = async () => {
      try {
        const backendProfile = await fetchBusinessProfileFromBackend();
        if (!isMounted) {
          return;
        }

        if (backendProfile) {
          setForm(toFormState(backendProfile));
          saveBusinessProfile(backendProfile);
          return;
        }

        if (localProfile) {
          try {
            await saveBusinessProfileToBackend(localProfile);
          } catch {
            // Best effort sync for existing local users.
          }
        }
      } catch {
        // Silent fallback to local profile.
      }
    };

    void loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(
    () => () => {
      if (successTimerRef.current) {
        window.clearTimeout(successTimerRef.current);
      }
    },
    [],
  );

  const inputClassName = useMemo(
    () =>
      'w-full rounded-lg border text-base text-slate-100 outline-none transition-all focus:border-transparent focus:ring-2 focus:ring-blue-500',
    [],
  );

  const toggleProblem = (problem: PrimaryProblem) => {
    setForm((currentForm) => {
      const exists = currentForm.primaryProblemsYouSolve.includes(problem);
      return {
        ...currentForm,
        primaryProblemsYouSolve: exists
          ? currentForm.primaryProblemsYouSolve.filter((item) => item !== problem)
          : [...currentForm.primaryProblemsYouSolve, problem],
      };
    });
  };

  const handleSaveProfile = async () => {
    if (isSavingProfile) {
      return;
    }

    const nextForm = {
      ...form,
      businessName: form.businessName.trim(),
      businessCategory: form.businessCategory.trim(),
      businessLocation: form.businessLocation.trim(),
      serviceDescription: form.serviceDescription.trim(),
    };

    if (
      !nextForm.businessName ||
      !nextForm.businessCategory ||
      !nextForm.businessLocation ||
      !nextForm.serviceDescription
    ) {
      setErrorMessage(t('dashboard.businessProfile.requiredFieldsError'));
      setSuccessMessage(null);
      return;
    }

    if (!nextForm.targetCustomerType) {
      setErrorMessage(t('dashboard.businessProfile.targetTypeRequired'));
      setSuccessMessage(null);
      return;
    }

    if (!nextForm.preferredContactMethod) {
      setErrorMessage(t('dashboard.businessProfile.preferredContactRequired'));
      setSuccessMessage(null);
      return;
    }

    const profileToSave: BusinessProfile = {
      businessName: nextForm.businessName,
      businessCategory: nextForm.businessCategory,
      businessLocation: nextForm.businessLocation,
      serviceDescription: nextForm.serviceDescription,
      targetCustomerType: nextForm.targetCustomerType,
      primaryProblemsYouSolve: nextForm.primaryProblemsYouSolve,
      preferredContactMethod: nextForm.preferredContactMethod,
    };

    setIsSavingProfile(true);
    try {
      const persistedProfile = await saveBusinessProfileToBackend(profileToSave);
      saveBusinessProfile(persistedProfile);
      setForm(toFormState(persistedProfile));
      setErrorMessage(null);
      setSuccessMessage(t('dashboard.businessProfile.profileSaved'));

      if (successTimerRef.current) {
        window.clearTimeout(successTimerRef.current);
      }
      successTimerRef.current = window.setTimeout(() => {
        setSuccessMessage(null);
      }, 2500);
    } catch (error) {
      setErrorMessage(toFriendlyErrorFromUnknown(error, t('dashboard.businessProfile.requiredFieldsError')));
      setSuccessMessage(null);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleResetProfile = async () => {
    if (isResettingProfile) {
      return;
    }

    setIsResettingProfile(true);
    try {
      await clearBusinessProfileInBackend();
      clearBusinessProfile();
      setForm(createEmptyForm());
      setErrorMessage(null);
      setSuccessMessage(t('dashboard.businessProfile.profileCleared'));

      if (successTimerRef.current) {
        window.clearTimeout(successTimerRef.current);
      }
      successTimerRef.current = window.setTimeout(() => {
        setSuccessMessage(null);
      }, 2500);
    } catch (error) {
      setErrorMessage(toFriendlyErrorFromUnknown(error, t('dashboard.businessProfile.requiredFieldsError')));
      setSuccessMessage(null);
    } finally {
      setIsResettingProfile(false);
    }
  };

  return (
    <>
      <main
        className="relative w-full overflow-x-clip px-4 py-8 sm:px-8"
        style={{ paddingBottom: 'calc(4rem + 20px)', fontFamily: 'Inter, sans-serif' }}
      >
        <div className="mx-auto max-w-4xl" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <section style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <h1 className="text-4xl text-slate-100" style={{ fontWeight: 900, letterSpacing: '-0.02em' }}>
              {t('dashboard.businessProfile.title')}
            </h1>
            <p className="text-lg text-slate-400">{t('dashboard.businessProfile.subtitle')}</p>
          </section>

          <section
            className="rounded-xl p-8"
            style={{
              background: 'rgba(22, 27, 34, 0.72)',
              border: '1px solid rgba(60, 131, 246, 0.12)',
              backdropFilter: 'blur(12px)',
              boxShadow: '0 24px 48px rgba(2, 6, 23, 0.35)',
            }}
          >
            <div style={{ display: 'grid', gap: '2rem' }}>
              <div className="grid gap-8 md:grid-cols-2">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <label htmlFor="business-name" className="text-sm font-semibold text-slate-300">
                    {t('dashboard.businessProfile.businessNameLabel')}
                  </label>
                  <input
                    id="business-name"
                    value={form.businessName}
                    onChange={(event) =>
                      setForm((currentForm) => ({
                        ...currentForm,
                        businessName: event.target.value,
                      }))
                    }
                    placeholder={t('dashboard.businessProfile.businessNamePlaceholder')}
                    className={inputClassName}
                    style={{
                      backgroundColor: '#161b22',
                      borderColor: '#21262d',
                      padding: '12px 16px',
                      minHeight: '48px',
                      lineHeight: 1.35,
                    }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <label htmlFor="business-category" className="text-sm font-semibold text-slate-300">
                    {t('dashboard.businessProfile.businessCategoryLabel')}
                  </label>
                  <input
                    id="business-category"
                    value={form.businessCategory}
                    onChange={(event) =>
                      setForm((currentForm) => ({
                        ...currentForm,
                        businessCategory: event.target.value,
                      }))
                    }
                    placeholder={t('dashboard.businessProfile.businessCategoryPlaceholder')}
                    className={inputClassName}
                    style={{
                      backgroundColor: '#161b22',
                      borderColor: '#21262d',
                      padding: '12px 16px',
                      minHeight: '48px',
                      lineHeight: 1.35,
                    }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <label htmlFor="business-location" className="text-sm font-semibold text-slate-300">
                    {t('dashboard.businessProfile.businessLocationLabel')}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <span
                      className="material-symbols-outlined"
                      style={{
                        position: 'absolute',
                        left: 12,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: '#94a3b8',
                        fontSize: 20,
                      }}
                    >
                      location_on
                    </span>
                    <input
                      id="business-location"
                      value={form.businessLocation}
                      onChange={(event) =>
                        setForm((currentForm) => ({
                          ...currentForm,
                          businessLocation: event.target.value,
                        }))
                      }
                      placeholder={t('dashboard.businessProfile.businessLocationPlaceholder')}
                      className={inputClassName}
                      style={{
                        backgroundColor: '#161b22',
                        borderColor: '#21262d',
                        padding: '12px 16px 12px 40px',
                        minHeight: '48px',
                        lineHeight: 1.35,
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <label htmlFor="target-customer-type" className="text-sm font-semibold text-slate-300">
                    {t('dashboard.businessProfile.targetCustomerTypeLabel')}
                  </label>
                  <select
                    id="target-customer-type"
                    value={form.targetCustomerType || '__none__'}
                    onChange={(event) =>
                      setForm((currentForm) => ({
                        ...currentForm,
                        targetCustomerType:
                          event.target.value === '__none__' ? '' : (event.target.value as TargetCustomerType),
                      }))
                    }
                    className={inputClassName}
                    style={{
                      backgroundColor: '#161b22',
                      borderColor: '#21262d',
                      padding: '12px 16px',
                      minHeight: '48px',
                      lineHeight: 1.35,
                    }}
                  >
                    <option value="__none__">{t('dashboard.businessProfile.selectTargetType')}</option>
                    {TARGET_CUSTOMER_TYPE_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {tm('targetCustomerTypes', option)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <label htmlFor="service-description" className="text-sm font-semibold text-slate-300">
                  {t('dashboard.businessProfile.serviceDescriptionLabel')}
                </label>
                <textarea
                  id="service-description"
                  value={form.serviceDescription}
                  onChange={(event) =>
                    setForm((currentForm) => ({
                      ...currentForm,
                      serviceDescription: event.target.value,
                    }))
                  }
                  rows={4}
                  placeholder={t('dashboard.businessProfile.serviceDescriptionPlaceholder')}
                  className={`${inputClassName} resize-none`}
                  style={{
                    backgroundColor: '#161b22',
                    borderColor: '#21262d',
                    padding: '14px 16px',
                    lineHeight: 1.45,
                    minHeight: '108px',
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p className="text-sm font-semibold text-slate-300">
                  {t('dashboard.businessProfile.primaryProblemsLabel')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {PRIMARY_PROBLEM_OPTIONS.map((problem) => {
                    const isSelected = form.primaryProblemsYouSolve.includes(problem);
                    return (
                      <button
                        key={problem}
                        type="button"
                        onClick={() => toggleProblem(problem)}
                        className="rounded-full border px-4 py-1.5 text-xs font-medium transition-all"
                        style={
                          isSelected
                            ? {
                                backgroundColor: '#3c83f6',
                                borderColor: '#3c83f6',
                                color: '#ffffff',
                              }
                            : {
                                backgroundColor: '#161b22',
                                borderColor: '#21262d',
                                color: '#cbd5e1',
                              }
                        }
                      >
                        {tm('primaryProblems', problem)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p className="text-sm font-semibold text-slate-300">
                  {t('dashboard.businessProfile.preferredContactMethodLabel')}
                </p>
                <div className="flex flex-wrap items-center gap-6">
                  {CONTACT_METHOD_OPTIONS.map((method) => (
                    <label key={method} className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-200">
                      <input
                        type="radio"
                        name="preferred-contact-method"
                        value={method}
                        checked={form.preferredContactMethod === method}
                        onChange={(event) =>
                          setForm((currentForm) => ({
                            ...currentForm,
                            preferredContactMethod: event.target.value as PreferredContactMethod,
                          }))
                        }
                        style={{ accentColor: '#3c83f6' }}
                      />
                      {tm('preferredContactMethods', method)}
                    </label>
                  ))}
                </div>
              </div>

              <div
                className="flex flex-wrap items-center gap-4 pt-4"
                style={{ borderTop: '1px solid #21262d' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    void handleSaveProfile();
                  }}
                  disabled={isSavingProfile || isResettingProfile}
                  className="inline-flex items-center gap-2 rounded-xl px-8 py-3 text-sm font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-70"
                  style={{
                    backgroundColor: '#3c83f6',
                    boxShadow: '0 10px 24px rgba(60, 131, 246, 0.2)',
                  }}
                >
                  <span className="material-symbols-outlined text-lg">save</span>
                  {isSavingProfile ? t('common.loading') : t('dashboard.businessProfile.saveProfile')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void handleResetProfile();
                  }}
                  disabled={isSavingProfile || isResettingProfile}
                  className="rounded-xl border px-8 py-3 text-sm font-bold text-slate-300 transition-all disabled:cursor-not-allowed disabled:opacity-70"
                  style={{ backgroundColor: '#161b22', borderColor: '#21262d' }}
                >
                  {isResettingProfile ? t('common.loading') : t('dashboard.businessProfile.reset')}
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
      <AppAlertToast
        message={errorMessage}
        onClose={() => setErrorMessage(null)}
        variant="error"
      />
      <AppAlertToast
        message={successMessage}
        onClose={() => setSuccessMessage(null)}
        variant="success"
      />
    </>
  );
}
