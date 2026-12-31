import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { validWorkingHours } from '@/lib/provider-onboarding';
import { toast } from 'sonner';

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function ProviderAvailability({ providerId, acceptingJobs, onSaved }: { providerId: string; acceptingJobs: boolean; onSaved: () => void }) {
  const client = useQueryClient();
  const [accepting, setAccepting] = useState(acceptingJobs);
  const [saving, setSaving] = useState(false);
  const [schedule, setSchedule] = useState(days.map((_, day) => ({ day_of_week: day, start_time: '09:00', end_time: '18:00', is_available: false })));
  const { data, isPending, error } = useQuery({ queryKey: ['provider-schedule', providerId], queryFn: async () => {
    const result = await supabase.from('provider_availability').select('*').eq('provider_id', providerId).order('day_of_week').order('id');
    if (result.error) throw result.error; return result.data;
  } });
  useEffect(() => {
    if (data) setSchedule(days.map((_, day) => {
      const row = data.find(r => r.day_of_week === day);
      return { day_of_week: day, start_time: row?.start_time.slice(0, 5) ?? '09:00', end_time: row?.end_time.slice(0, 5) ?? '18:00', is_available: row?.is_available ?? false };
    }));
  }, [data]);
  useEffect(() => setAccepting(acceptingJobs), [acceptingJobs]);
  const save = async () => {
    if (schedule.some(row => !validWorkingHours(row.start_time, row.end_time))) { toast.error('End time must be after start time for each day.'); return; }
    setSaving(true);
    try {
      const result = await supabase.rpc('save_provider_schedule', { p_provider_id: providerId, p_schedule: schedule, p_accepting: accepting });
      if (result.error) throw result.error;
      await client.invalidateQueries({ queryKey: ['provider-schedule', providerId] });
      onSaved(); toast.success('Working hours and availability saved.');
    } catch { toast.error('Could not save availability. Please try again.'); }
    finally { setSaving(false); }
  };
  return <Card><CardHeader><CardTitle>Working hours & availability</CardTitle><CardDescription>Times are in India Standard Time. Pausing new jobs does not stop work already accepted.</CardDescription></CardHeader><CardContent className="space-y-5">
    <div className="flex gap-3 items-center"><Switch id={`accepting-${providerId}`} checked={accepting} onCheckedChange={setAccepting} /><Label htmlFor={`accepting-${providerId}`}>Available for new jobs</Label></div>
    {isPending ? <p>Loading schedule...</p> : error ? <p className="text-destructive">Could not load schedule. <Button variant="link" onClick={() => client.invalidateQueries({ queryKey: ['provider-schedule', providerId] })}>Retry</Button></p> :
      <div className="space-y-3">{schedule.map((row, index) => <div key={row.day_of_week} className="grid grid-cols-1 sm:grid-cols-[140px_1fr_1fr] gap-3 border-b pb-3">
        <div className="flex gap-2 items-center"><Switch id={`day-${providerId}-${index}`} checked={row.is_available} onCheckedChange={value => setSchedule(prev => prev.map((r, i) => i === index ? { ...r, is_available: value } : r))} /><Label htmlFor={`day-${providerId}-${index}`}>{days[index]}</Label></div>
        <Input type="time" aria-label={`${days[index]} start time`} value={row.start_time} disabled={!row.is_available} onChange={e => setSchedule(prev => prev.map((r, i) => i === index ? { ...r, start_time: e.target.value } : r))} />
        <Input type="time" aria-label={`${days[index]} end time`} value={row.end_time} disabled={!row.is_available} onChange={e => setSchedule(prev => prev.map((r, i) => i === index ? { ...r, end_time: e.target.value } : r))} />
      </div>)}</div>}
    <Button disabled={saving || isPending || !!error} onClick={save}>{saving ? 'Saving...' : 'Save availability'}</Button>
  </CardContent></Card>;
}
