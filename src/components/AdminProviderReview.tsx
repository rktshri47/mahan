import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { providerReadiness, reviewNeedsReason } from '@/lib/provider-onboarding';
import { ProviderKycDocuments } from '@/components/ProviderKycDocuments';
import { recommendationError, recommendationLabel, staffRoleLabel } from '@/lib/staff';
import { toast } from 'sonner';
import { visibleEmail } from '@/lib/profile';

interface AdminProviderReviewProps {
  providerId: string;
  status: string;
  onClose: () => void;
  onSaved: () => void;
  /** decide = headquarters approves or rejects; recommend = City/State Manager recommends; read = look only. */
  mode?: 'decide' | 'recommend' | 'read';
}

const errorText = (err: unknown, fallback: string): string =>
  err && typeof err === 'object' && 'message' in err && typeof err.message === 'string' ? err.message : fallback;

export function AdminProviderReview({ providerId, status, onClose, onSaved, mode = 'decide' }: AdminProviderReviewProps) {
  const [notes, setNotes] = useState('');
  const [choice, setChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['admin-provider-review', providerId], staleTime: 0, queryFn: async () => {
    const [profile, services, recommendation] = await Promise.all([
      supabase.from('service_providers').select('*').eq('id', providerId).single(),
      supabase.from('provider_services').select('services!inner(is_active,title)', { count: 'exact' }).eq('provider_id', providerId).eq('is_active', true).eq('services.is_active', true),
      supabase.from('provider_recommendations').select('recommendation, note, recommender_name, recommender_role, updated_at').eq('provider_id', providerId).eq('status', 'open').maybeSingle(),
    ]);
    if (profile.error || services.error || recommendation.error) throw profile.error ?? services.error ?? recommendation.error;
    return { profile: profile.data, services: services.count ?? 0, serviceNames: (services.data ?? []).map(row => row.services.title), recommendation: recommendation.data };
  } });

  const profileChecks = data ? providerReadiness(data.profile, data.services, false, null).slice(0, 4) : [];
  const incomplete = profileChecks.some(c => !c.done);
  const isPendingApplication = data?.profile.status === 'pending';
  const deciding = mode === 'decide';
  // A recommendation is only possible while the application waits for headquarters.
  const recommending = mode === 'recommend' && isPendingApplication;
  const current = data?.recommendation ?? null;
  const picked = choice ?? current?.recommendation ?? null;

  const decide = async () => {
    if (reviewNeedsReason(status) && notes.trim().length < 3) { toast.error('Please give a reason.'); return; }
    setBusy(true);
    try {
      const result = await supabase.rpc('admin_review_provider', { p_provider_id: providerId, p_status: status, p_notes: notes.trim() });
      if (result.error) throw result.error;
      toast.success(`Provider status changed to ${status}.`); onSaved(); onClose();
    } catch (err) { toast.error(errorText(err, 'Could not review this provider.')); }
    finally { setBusy(false); }
  };

  const recommend = async () => {
    const problem = recommendationError(picked, notes);
    if (problem || !picked) { toast.error(problem ?? 'Choose to recommend approval or rejection.'); return; }
    setBusy(true);
    try {
      const result = await supabase.rpc('staff_recommend_provider', { p_provider_id: providerId, p_recommendation: picked, p_note: notes.trim() });
      if (result.error) throw result.error;
      toast.success('Recommendation sent to headquarters.'); onSaved(); onClose();
    } catch (err) { toast.error(errorText(err, 'Could not send the recommendation.')); }
    finally { setBusy(false); }
  };

  const title = deciding ? `Review provider · ${status}` : recommending ? 'Review and recommend' : 'Provider application';
  const description = deciding
    ? 'Review contact, photo, location and services. KYC is optional; wallet and availability are checked separately before assigning work.'
    : recommending
      ? 'Check the application and documents, then send your recommendation. Headquarters gives the final approval.'
      : 'Contact, photo, location, services and documents. Approval is given by headquarters.';

  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
    {isPending ? <p>Loading application...</p> : error ? <p className="text-destructive">Could not load application. <Button variant="link" onClick={() => refetch()}>Retry</Button></p> : data && <div className="space-y-4"><h3 className="font-semibold">{data.profile.business_name}</h3>
      <dl className="text-sm space-y-2 break-words">
        <div><dt className="text-muted-foreground">Contact</dt><dd>{data.profile.contact_phone} · {visibleEmail(data.profile.contact_email) ?? 'Contact email needed'}</dd></div>
        <div><dt className="text-muted-foreground">Location</dt><dd>{data.profile.address ?? 'Not set'} · {data.profile.city ?? ''}, {data.profile.state ?? ''} · {data.profile.service_radius ?? 10} km</dd></div>
        <div><dt className="text-muted-foreground">Active services</dt><dd>{data.serviceNames.join(', ') || 'No services selected'}</dd></div>
        {data.profile.profile_photo_url && <div><a href={data.profile.profile_photo_url} target="_blank" rel="noopener noreferrer" className="text-primary underline">View profile photo</a></div>}
      </dl>
      <ul className="space-y-1 text-sm">{profileChecks.map(c => <li key={c.label}>{c.done ? '✓' : '○'} {c.label}</li>)}</ul>
      {data.profile.verification_notes && <p className="text-sm">Previous review: {data.profile.verification_notes}</p>}
      {isPendingApplication && <div className="rounded-md bg-muted px-3 py-2 text-sm">
        <p className="text-muted-foreground">City recommendation</p>
        {current ? <>
          <p className="font-medium">{recommendationLabel(current.recommendation)}</p>
          <p className="text-muted-foreground">{current.recommender_name ?? 'Staff'} · {staffRoleLabel(current.recommender_role)} · {new Date(current.updated_at).toLocaleDateString()}</p>
          {current.note && <p className="mt-1 break-words">{current.note}</p>}
        </> : <p>{deciding ? 'None yet. You can still decide without it.' : 'Not sent yet.'}</p>}
      </div>}
      <ProviderKycDocuments userId={data.profile.user_id} admin={deciding} viewOnly={!deciding} />
      {recommending && <RadioGroup value={picked ?? ''} onValueChange={setChoice} aria-label="Your recommendation" className="gap-3">
        <div className="flex items-center gap-2"><RadioGroupItem value="approve" id="recommend-approve" disabled={incomplete} /><Label htmlFor="recommend-approve">Recommend approval{incomplete ? ' (application is incomplete)' : ''}</Label></div>
        <div className="flex items-center gap-2"><RadioGroupItem value="reject" id="recommend-reject" /><Label htmlFor="recommend-reject">Recommend rejection</Label></div>
      </RadioGroup>}
    </div>}
    {deciding && <Textarea aria-label="Provider review reason" placeholder={reviewNeedsReason(status) ? 'Reason (required)' : 'Review note (optional)'} value={notes} onChange={e => setNotes(e.target.value)} />}
    {recommending && <Textarea aria-label="Note for headquarters" placeholder={picked === 'reject' ? 'Reason (required)' : 'Note for headquarters (optional)'} value={notes} onChange={e => setNotes(e.target.value)} />}
    <DialogFooter>
      <Button variant="outline" disabled={busy} onClick={onClose}>{deciding || recommending ? 'Cancel' : 'Close'}</Button>
      {deciding && <Button disabled={busy || isPending || !!error || (status === 'approved' && incomplete)} onClick={decide}>{busy ? 'Saving...' : `Confirm ${status}`}</Button>}
      {recommending && <Button disabled={busy || !picked || (picked === 'approve' && incomplete)} onClick={recommend}>{busy ? 'Sending...' : 'Send to headquarters'}</Button>}
    </DialogFooter>
  </DialogContent></Dialog>;
}
