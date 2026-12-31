import { visibleEmail } from './profile';

export interface ReadinessProfile {
  business_name: string;
  contact_phone: string;
  contact_email: string;
  profile_photo_url?: string | null;
  city?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status: string;
  accepting_jobs?: boolean;
}

/** KYC deliberately is not a prerequisite for joining or taking work. */
export function providerReadiness(profile: ReadinessProfile, serviceCount: number, scheduleSet: boolean, walletBlocked: string | null) {
  return [
    { label: 'Business name, phone and real contact email', done: !!profile.business_name.trim() && profile.contact_phone.trim().length >= 10 && !!visibleEmail(profile.contact_email) },
    { label: 'Profile photo', done: !!profile.profile_photo_url },
    { label: 'Service location', done: !!profile.city && profile.latitude != null && profile.longitude != null },
    { label: 'At least one active service', done: serviceCount > 0 },
    { label: 'Approved by admin', done: profile.status === 'approved' },
    { label: 'Working hours saved and new jobs enabled', done: scheduleSet && profile.accepting_jobs !== false },
    { label: 'Wallet ready for new jobs', done: !walletBlocked },
  ];
}

export function reviewNeedsReason(status: string): boolean {
  return status === 'rejected' || status === 'suspended';
}

export function validWorkingHours(start: string, end: string): boolean {
  return /^\d{2}:\d{2}$/.test(start) && /^\d{2}:\d{2}$/.test(end) && start < end;
}
