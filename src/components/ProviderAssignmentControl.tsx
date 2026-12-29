import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function ProviderAssignmentControl({ bookingId, reassignment = false, onAssign }: { bookingId: string; reassignment?: boolean; onAssign: (bookingId: string, providerId: string) => void }) {
  const { data, isPending, error, refetch } = useQuery({ queryKey: ['admin-assignment-options', bookingId], staleTime: 0, queryFn: async () => {
    const result = await supabase.rpc('admin_provider_assignment_options', { p_booking_id: bookingId });
    if (result.error) throw result.error; return result.data;
  } });
  return <div className="space-y-1"><Select onOpenChange={open => { if (open) refetch(); }} onValueChange={id => onAssign(bookingId, id)}><SelectTrigger className="w-full min-w-[180px]" aria-label={reassignment ? 'Reassign Provider' : 'Assign Provider'}><SelectValue placeholder={isPending ? 'Checking providers...' : error ? 'Could not load providers' : reassignment ? 'Reassign Provider' : 'Assign Provider'} /></SelectTrigger><SelectContent>
    {data?.map(p => <SelectItem key={p.provider_id} value={p.provider_id} disabled={p.block_reason !== null}>{p.business_name}{p.block_reason ? ` · ${p.block_reason}` : ' · Ready'}</SelectItem>)}
    {!isPending && !error && data?.length === 0 && <SelectItem value="none" disabled>No approved providers</SelectItem>}
  </SelectContent></Select>{error && <Button size="sm" variant="link" onClick={() => refetch()}>Retry provider check</Button>}</div>;
}
