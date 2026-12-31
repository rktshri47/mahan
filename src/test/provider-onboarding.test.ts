import { describe, expect, it } from 'vitest';
import { providerReadiness, reviewNeedsReason, validWorkingHours } from '@/lib/provider-onboarding';
import { visibleEmail } from '@/lib/profile';

const ready = { business_name: 'Example Services', contact_phone: '9999999999', contact_email: 'provider@example.com', profile_photo_url: 'photo', city: 'Lucknow', latitude: 26.8, longitude: 80.9, status: 'approved', accepting_jobs: true };
describe('provider onboarding rules', () => {
  it('does not require KYC documents for a job-ready provider', () => {
    expect(providerReadiness(ready, 1, true, null).every(c => c.done)).toBe(true);
  });
  it('does not display the internal phone email as contact email', () => {
    expect(visibleEmail('9999999999@phone.mangalhands.temp')).toBeNull();
    expect(providerReadiness({ ...ready, contact_email: '9999999999@phone.mangalhands.temp' }, 1, true, null)[0]?.done).toBe(false);
  });
  it('requires a reason on rejection or suspension', () => {
    expect(reviewNeedsReason('rejected')).toBe(true); expect(reviewNeedsReason('suspended')).toBe(true); expect(reviewNeedsReason('approved')).toBe(false);
  });
  it('requires active services, availability, approval and wallet readiness', () => {
    expect(providerReadiness(ready, 0, true, null).every(c => c.done)).toBe(false);
    expect(providerReadiness(ready, 1, false, null).every(c => c.done)).toBe(false);
    expect(providerReadiness({ ...ready, status: 'pending' }, 1, true, null).every(c => c.done)).toBe(false);
    expect(providerReadiness(ready, 1, true, 'Low balance').every(c => c.done)).toBe(false);
  });
  it('pausing new jobs prevents readiness', () => {
    expect(providerReadiness({ ...ready, accepting_jobs: false }, 1, true, null).every(c => c.done)).toBe(false);
  });
  it('requires end time after start time', () => {
    expect(validWorkingHours('09:00', '18:00')).toBe(true); expect(validWorkingHours('09:00', '09:00')).toBe(false); expect(validWorkingHours('18:00', '09:00')).toBe(false);
  });
});
