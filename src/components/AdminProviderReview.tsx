import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { providerReadiness, reviewNeedsReason } from '@/lib/provider-onboarding';
import { ProviderKycDocuments } from '@/components/ProviderKycDocuments';
import { toast } from 'sonner';
import { visibleEmail } from '@/lib/profile';

export function AdminProviderReview({ providerId, status, onClose, onSaved, readOnly = false }: { providerId: string; status: string; onClose: () => void; onSaved: () => void; readOnly?: boolean }) {
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['admin-provider-review', providerId], staleTime: 0, queryFn: async () => {
    const [profile, services] = await Promise.all([
      supabase.from('service_providers').select('*').eq('id', providerId).single(),
      supabase.from('provider_services').select('services!inner(is_active,title)', { count: 'exact' }).eq('provider_id', providerId).eq('is_active', true).eq('services.is_active', true),
    ]);
    if (profile.error || services.error) throw profile.error ?? services.error;
    return { profile: profile.data, services: services.count ?? 0, serviceNames: (services.data ?? []).map(row => row.services.title) };
  } });
  const profileChecks = data ? providerReadiness(data.profile, data.services, false, null).slice(0, 4) : [];
  const save = async () => {
    if (reviewNeedsReason(status) && notes.trim().length < 3) { toast.error('Please give a reason.'); return; }
    setBusy(true);
    try {
      const result = await supabase.rpc('admin_review_provider', { p_provider_id: providerId, p_status: status, p_notes: notes.trim() });
      if (result.error) throw result.error;
      toast.success(`Provider status changed to ${status}.`); onSaved(); onClose();
    } catch (err) { toast.error(err && typeof err === 'object' && 'message' in err && typeof err.message === 'string' ? err.message : 'Could not review this provider.'); }
    finally { setBusy(false); }
  };
  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>{readOnly ? 'Provider application' : `Review provider · ${status}`}</DialogTitle><DialogDescription>{readOnly ? 'Contact, photo, location, services and documents. Approval is given by headquarters.' : 'Review contact, photo, location and services. KYC is optional; wallet and availability are checked separately before assigning work.'}</DialogDescription></DialogHeader>
    {isPending ? <p>Loading application...</p> : error ? <p className="text-destructive">Could not load application. <Button variant="link" onClick={() => refetch()}>Retry</Button></p> : data && <div className="space-y-4"><h3 className="font-semibold">{data.profile.business_name}</h3>
      <dl className="text-sm space-y-2 break-words">
        <div><dt className="text-muted-foreground">Contact</dt><dd>{data.profile.contact_phone} · {visibleEmail(data.profile.contact_email) ?? 'Contact email needed'}</dd></div>
        <div><dt className="text-muted-foreground">Location</dt><dd>{data.profile.address ?? 'Not set'} · {data.profile.city ?? ''}, {data.profile.state ?? ''} · {data.profile.service_radius ?? 10} km</dd></div>
        <div><dt className="text-muted-foreground">Active services</dt><dd>{data.serviceNames.join(', ') || 'No services selected'}</dd></div>
        {data.profile.profile_photo_url && <div><a href={data.profile.profile_photo_url} target="_blank" rel="noopener noreferrer" className="text-primary underline">View profile photo</a></div>}
      </dl>
      <ul className="space-y-1 text-sm">{profileChecks.map(c => <li key={c.label}>{c.done ? '✓' : '○'} {c.label}</li>)}</ul>
      {data.profile.verification_notes && <p className="text-sm">Previous review: {data.profile.verification_notes}</p>}
      <ProviderKycDocuments userId={data.profile.user_id} admin={!readOnly} viewOnly={readOnly} />
    </div>}
    {!readOnly && <Textarea aria-label="Provider review reason" placeholder={reviewNeedsReason(status) ? 'Reason (required)' : 'Review note (optional)'} value={notes} onChange={e => setNotes(e.target.value)} />}
    <DialogFooter><Button variant="outline" disabled={busy} onClick={onClose}>{readOnly ? 'Close' : 'Cancel'}</Button>{!readOnly && <Button disabled={busy || isPending || !!error || (status === 'approved' && profileChecks.some(c => !c.done))} onClick={save}>{busy ? 'Saving...' : `Confirm ${status}`}</Button>}</DialogFooter>
  </DialogContent></Dialog>;
}
