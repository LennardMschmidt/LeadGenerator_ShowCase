import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  capturePendingCheckoutFromUrl,
  clearPendingCheckout,
  getPendingCheckout,
  savePendingCheckout,
} from './pendingCheckout';

const STORAGE_KEY = 'leadgen.billing.pending_checkout';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

describe('pending checkout', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('saves a checkout and normalises the email', () => {
    savePendingCheckout({ plan: 'PRO', email: '  Max@Example.COM ' });

    expect(getPendingCheckout()).toMatchObject({ plan: 'PRO', email: 'max@example.com' });
  });

  it('returns null when nothing is stored', () => {
    expect(getPendingCheckout()).toBeNull();
  });

  it('clears a stored checkout', () => {
    savePendingCheckout({ plan: 'STANDARD', email: 'a@example.com' });
    clearPendingCheckout();

    expect(getPendingCheckout()).toBeNull();
  });

  it('expires a checkout after seven days', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    savePendingCheckout({ plan: 'EXPERT', email: 'a@example.com' });

    vi.setSystemTime(Date.now() + SEVEN_DAYS_MS + 1);

    expect(getPendingCheckout()).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('drops corrupt or invalid stored data', () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    expect(getPendingCheckout()).toBeNull();

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ plan: 'FREE', email: 'a@example.com', createdAt: Date.now() }),
    );
    expect(getPendingCheckout()).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('captures plan and email from the URL and removes them from the address bar', () => {
    window.history.replaceState(
      {},
      '',
      '/billing?pending_checkout_plan=PRO&pending_checkout_email=a%40example.com&tab=plans#top',
    );

    capturePendingCheckoutFromUrl();

    expect(getPendingCheckout()).toMatchObject({ plan: 'PRO', email: 'a@example.com' });
    expect(`${window.location.pathname}${window.location.search}${window.location.hash}`).toBe(
      '/billing?tab=plans#top',
    );
  });

  it('ignores the URL when the plan is unknown', () => {
    window.history.replaceState(
      {},
      '',
      '/billing?pending_checkout_plan=FREE&pending_checkout_email=a%40example.com',
    );

    capturePendingCheckoutFromUrl();

    expect(getPendingCheckout()).toBeNull();
    expect(window.location.search).toContain('pending_checkout_plan=FREE');
  });
});
