import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { providerReadiness, type ReadinessProfile } from '@/lib/provider-onboarding';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Circle } from 'lucide-react';

export function ProviderReadiness({ profile, walletBlocked, refreshKey = 0 }: { profile: ReadinessProfile & { id: string }; walletBlocked: string | null; refreshKey?: number }) {
  const { data, error, isPending, refetch } = useQuery({ queryKey: ['provider-readiness', profile.id, refreshKey], queryFn: async () => {
    const [services, schedule] = await Promise.all([
      supabase.from('provider_services').select('services!inner(is_active)', { count: 'exact', head: true }).eq('provider_id', profile.id).eq('is_active', true).eq('services.is_active', true),
      supabase.from('provider_availability').select('id', { count: 'exact', head: true }).eq('provider_id', profile.id).eq('is_available', true),
    ]);
    if (services.error || schedule.error) throw services.error ?? schedule.error;
    return { services: services.count ?? 0, scheduleSet: (schedule.count ?? 0) > 0 };
  } });
  const checks = providerReadiness(profile, data?.services ?? 0, data?.scheduleSet ?? false, walletBlocked);
  const completed = checks.filter(c => c.done).length;
  return <Card className="mb-6"><CardHeader><CardTitle>{completed === checks.length && data ? 'Ready for new jobs' : 'Your onboarding checklist'}</CardTitle><CardDescription>Complete your setup before taking new work. KYC is optional and can be verified later.</CardDescription></CardHeader><CardContent>
    {isPending ? <p>Checking your setup...</p> : error ? <p className="text-destructive">Could not check setup. <Button variant="link" onClick={() => refetch()}>Retry</Button></p> : <><p className="text-sm font-medium mb-3">{completed} of {checks.length} complete</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{checks.map(check => <div key={check.label} className="flex gap-2 items-start text-sm">{check.done ? <CheckCircle2 className="text-primary w-4 h-4 shrink-0 mt-0.5" /> : <Circle className="text-muted-foreground w-4 h-4 shrink-0 mt-0.5" />}<span>{check.label}</span></div>)}</div></>}
  </CardContent></Card>;
}
