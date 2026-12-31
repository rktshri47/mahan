import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export function ProviderKycDocuments({ userId, admin = false, viewOnly = false }: { userId: string; admin?: boolean; viewOnly?: boolean }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { data: documents = [], isPending, error } = useQuery({
    queryKey: ['provider-kyc', userId],
    queryFn: async () => {
      const result = await supabase.from('provider_kyc_documents').select('*').eq('user_id', userId).order('created_at', { ascending: false }).order('id').limit(50);
      if (result.error) throw result.error;
      return result.data;
    },
    enabled: !!userId,
  });
  const upload = async (file: File | undefined) => {
    if (!file || !userId) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast.error('Select a PDF, JPG or PNG up to 5 MB.'); return;
    }
    setBusy(true);
    const extension = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : 'jpg';
    const path = `${userId}/${crypto.randomUUID()}.${extension}`;
    let uploaded = false;
    try {
      const { error: uploadError } = await supabase.storage.from('provider-kyc').upload(path, file, { upsert: false });
      if (uploadError) throw uploadError;
      uploaded = true;
      const { error: saveError } = await supabase.from('provider_kyc_documents').insert({ user_id: userId, storage_path: path, file_name: file.name.slice(0, 200) });
      if (saveError) throw saveError;
      await queryClient.invalidateQueries({ queryKey: ['provider-kyc', userId] });
      toast.success('Document submitted for later verification.');
    } catch {
      if (uploaded) await supabase.storage.from('provider-kyc').remove([path]);
      toast.error('Could not submit the document. Please try again.');
    } finally { setBusy(false); if (inputRef.current) inputRef.current.value = ''; }
  };
  const open = async (path: string) => {
    // A short-lived link is created only after an authenticated click, never stored in the provider profile.
    const tab = window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    const result = await supabase.storage.from('provider-kyc').createSignedUrl(path, 60);
    if (result.error || !result.data) { tab?.close(); toast.error('Could not open this document.'); return; }
    if (tab) tab.location.href = result.data.signedUrl;
    else toast.error('Allow a new tab to view the document.');
  };
  const review = async (id: string, verified: boolean) => {
    const note = notes[id]?.trim() ?? '';
    if (!verified && note.length < 3) { toast.error('Add a reason before rejecting.'); return; }
    setBusy(true);
    try {
      const { error: reviewError } = await supabase.rpc('admin_review_provider_document', { p_document_id: id, p_verified: verified, p_notes: note });
      if (reviewError) throw reviewError;
      await queryClient.invalidateQueries({ queryKey: ['provider-kyc', userId] });
      toast.success(verified ? 'Document verified.' : 'Document rejected with a note.');
    } catch { toast.error('Could not review the document.'); }
    finally { setBusy(false); }
  };
  return <section className="space-y-3">
    <div><h3 className="font-semibold">KYC documents <span className="text-muted-foreground font-normal">(optional)</span></h3>
      <p className="text-sm text-muted-foreground">Join without documents and upload them later. Only you and admins can access these files.</p></div>
    {isPending && <p className="text-sm">Loading documents...</p>}
    {error && <p className="text-sm text-destructive">Could not load documents. <Button type="button" variant="link" onClick={() => queryClient.invalidateQueries({ queryKey: ['provider-kyc', userId] })}>Retry</Button></p>}
    {!isPending && !error && documents.length === 0 && <p className="text-sm text-muted-foreground">{viewOnly ? 'No documents submitted yet.' : 'No documents submitted. This does not prevent joining.'}</p>}
    {documents.map(doc => <div key={doc.id} className="border rounded-lg p-3 space-y-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-center"><Button type="button" variant="link" className="h-auto p-0 justify-start min-w-0" onClick={() => open(doc.storage_path)}><span className="truncate">{doc.file_name}</span></Button><Badge variant="outline">{doc.status}</Badge></div>
      {doc.admin_notes && <p className="text-sm">Admin note: {doc.admin_notes}</p>}
      {admin && <><Input aria-label={`Review note for ${doc.file_name}`} placeholder="Review note (required for rejection)" value={notes[doc.id] ?? ''} onChange={e => setNotes(prev => ({ ...prev, [doc.id]: e.target.value }))} />
        <div className="flex gap-2"><Button type="button" size="sm" disabled={busy} onClick={() => review(doc.id, true)}>Verify document</Button><Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => review(doc.id, false)}>Reject document</Button></div></>}
    </div>)}
    {!admin && !viewOnly && <><input ref={inputRef} type="file" accept="application/pdf,image/jpeg,image/png" className="hidden" aria-label="Upload optional KYC document" onChange={e => upload(e.target.files?.[0])} />
      <Button type="button" variant="outline" disabled={busy || !userId} onClick={() => inputRef.current?.click()}>{busy ? 'Uploading...' : 'Upload optional document'}</Button><p className="text-xs text-muted-foreground">PDF, JPG or PNG · up to 5 MB each. You can submit a replacement if a document is rejected.</p></>}
  </section>;
}
