import { describe, expect, it } from 'vitest';
import {
  USER_GENERIC_ERROR_MESSAGE,
  toFriendlyErrorFromUnknown,
  toFriendlyErrorMessage,
} from './errorMessaging';

describe('toFriendlyErrorMessage', () => {
  it('passes a plain user message through, trimmed', () => {
    expect(toFriendlyErrorMessage('  Please enter a city.  ')).toBe('Please enter a city.');
  });

  it.each([
    'Failed to fetch',
    'Supabase auth error 500',
    'Stripe: No such customer cus_123',
    'postgres connection refused',
    'Request timeout after 30s',
  ])('hides technical details in "%s"', (message) => {
    expect(toFriendlyErrorMessage(message)).toBe(USER_GENERIC_ERROR_MESSAGE);
  });

  it('falls back for empty or missing messages', () => {
    expect(toFriendlyErrorMessage('')).toBe(USER_GENERIC_ERROR_MESSAGE);
    expect(toFriendlyErrorMessage('   ')).toBe(USER_GENERIC_ERROR_MESSAGE);
    expect(toFriendlyErrorMessage(null)).toBe(USER_GENERIC_ERROR_MESSAGE);
    expect(toFriendlyErrorMessage(undefined)).toBe(USER_GENERIC_ERROR_MESSAGE);
  });

  it('uses a custom fallback when one is given', () => {
    expect(toFriendlyErrorMessage('network down', 'Offline')).toBe('Offline');
  });
});

describe('toFriendlyErrorFromUnknown', () => {
  it('reads the message of an Error', () => {
    expect(toFriendlyErrorFromUnknown(new Error('Search name is required.'))).toBe(
      'Search name is required.',
    );
  });

  it('accepts a string', () => {
    expect(toFriendlyErrorFromUnknown('Backend unavailable')).toBe(USER_GENERIC_ERROR_MESSAGE);
  });

  it('falls back for anything else', () => {
    expect(toFriendlyErrorFromUnknown({ code: 42 })).toBe(USER_GENERIC_ERROR_MESSAGE);
    expect(toFriendlyErrorFromUnknown(undefined, 'Try again')).toBe('Try again');
  });
});
