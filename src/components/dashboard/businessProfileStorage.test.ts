import { beforeEach, describe, expect, it } from 'vitest';
import {
  BUSINESS_PROFILE_STORAGE_KEY,
  clearBusinessProfile,
  getBusinessProfile,
  saveBusinessProfile,
} from './businessProfileStorage';
import type { BusinessProfile } from './types';

const validProfile: BusinessProfile = {
  businessName: 'Demo Web Studio',
  businessCategory: 'Web Agency',
  businessLocation: 'Berlin',
  serviceDescription: 'Websites for local businesses.',
  targetCustomerType: 'Local Services',
  primaryProblemsYouSolve: ['No Website', 'Poor SEO'],
  preferredContactMethod: 'Email',
};

const store = (value: unknown) =>
  window.localStorage.setItem(BUSINESS_PROFILE_STORAGE_KEY, JSON.stringify(value));

describe('business profile storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('round-trips a valid profile', () => {
    saveBusinessProfile(validProfile);

    expect(getBusinessProfile()).toEqual(validProfile);
  });

  it('returns null when nothing is stored', () => {
    expect(getBusinessProfile()).toBeNull();
  });

  it('clears the stored profile', () => {
    saveBusinessProfile(validProfile);
    clearBusinessProfile();

    expect(getBusinessProfile()).toBeNull();
  });

  it('rejects a profile with a blank required field', () => {
    store({ ...validProfile, businessName: '   ' });

    expect(getBusinessProfile()).toBeNull();
  });

  it('rejects unknown enum values', () => {
    store({ ...validProfile, targetCustomerType: 'Aliens' });
    expect(getBusinessProfile()).toBeNull();

    store({ ...validProfile, primaryProblemsYouSolve: ['No Website', 'Too Many Customers'] });
    expect(getBusinessProfile()).toBeNull();

    store({ ...validProfile, preferredContactMethod: 'Fax' });
    expect(getBusinessProfile()).toBeNull();
  });

  it('returns null for data that is not valid JSON', () => {
    window.localStorage.setItem(BUSINESS_PROFILE_STORAGE_KEY, '{broken');

    expect(getBusinessProfile()).toBeNull();
  });
});
