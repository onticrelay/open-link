import { describe, expect, it } from 'vitest';
import { APPLICATION_IDENTIFIER, BUILD_IDENTIFIER, CACHE_VERIFICATION_TOKEN, cacheVerificationStatus, PHASE_IDENTIFIER } from '../src/config/build-identity';

describe('runtime build identity', () => {
  it('exposes the immutable 1.0.0 release identity', () => {
    expect(APPLICATION_IDENTIFIER).toBe('Open-Link');
    expect(PHASE_IDENTIFIER).toBe('Release');
    expect(BUILD_IDENTIFIER).toBe('open-link-1.0.0');
  });

  it('distinguishes matching, missing and stale cache-check URLs', () => {
    expect(cacheVerificationStatus(`?build=${CACHE_VERIFICATION_TOKEN}`)).toBe('MATCH');
    expect(cacheVerificationStatus('')).toBe('MISSING');
    expect(cacheVerificationStatus('?build=older-build')).toBe('MISMATCH');
  });
});
