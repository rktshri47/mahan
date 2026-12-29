import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export function ProviderServicesManagement({ providerId, onSaved }: { providerId: string; onSaved: () => void }) {
  const client = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const [area, setArea] = useState('');
  const [busy, setBusy] = useState(false);
  const { data, isPending, error } = useQuery({ queryKey: ['provider-services-setup', providerId], queryFn: async () => {
    const [catalogue, services, areas] = await Promise.all([
      supabase.from('services').select('id,title').eq('is_active', true).order('title').order('id'),
      supabase.from('provider_services').select('service_id,is_active').eq('provider_id', providerId),
      supabase.from('provider_service_areas').select('id,area_name').eq('provider_id', providerId).eq('is_active', true).order('area_name').order('id'),
    ]);
    if (catalogue.error || services.error || areas.error) throw catalogue.error ?? services.error ?? areas.error;
    return { catalogue: catalogue.data, services: services.data, areas: areas.data };
  } });
  useEffect(() => { if (data) setSelected(data.services.filter(row => row.is_active).map(row => row.service_id)); }, [data]);
  const refresh = async () => { await client.invalidateQueries({ queryKey: ['provider-services-setup', providerId] }); onSaved(); };
  const save = async () => {
    if (!selected.length) { toast.error('Select at least one service.'); return; }
    setBusy(true);
    try { const result = await supabase.rpc('save_provider_services', { p_provider_id: providerId, p_service_ids: selected }); if (result.error) throw result.error; await refresh(); toast.success('Services saved.'); }
    catch { toast.error('Could not save services.'); } finally { setBusy(false); }
  };
  const addArea = async () => {
    const name = area.trim(); if (name.length < 2) { toast.error('Enter an area name.'); return; }
    if (data?.areas.some(row => row.area_name.toLowerCase() === name.toLowerCase())) { toast.error('This area is already listed.'); return; }
    setBusy(true);
    try { const result = await supabase.from('provider_service_areas').insert({ provider_id: providerId, area_name: name, area_type: 'locality' }); if (result.error) throw result.error; setArea(''); await refresh(); }
    catch { toast.error('Could not add this area.'); } finally { setBusy(false); }
  };
  const removeArea = async (id: string) => {
    setBusy(true);
    try { const result = await supabase.from('provider_service_areas').update({ is_active: false }).eq('id', id).eq('provider_id', providerId); if (result.error) throw result.error; await refresh(); }
    catch { toast.error('Could not remove this area.'); } finally { setBusy(false); }
  };
  return <Card><CardHeader><CardTitle>Services & areas</CardTitle><CardDescription>Choose from the live service catalogue. Your location and service radius can be updated in Profile.</CardDescription></CardHeader><CardContent className="space-y-5">
    {isPending ? <p>Loading services...</p> : error ? <p className="text-destructive">Could not load services. <Button variant="link" onClick={refresh}>Retry</Button></p> : <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{data?.catalogue.map(service => <div key={service.id} className="flex items-center gap-2"><Checkbox id={`service-${providerId}-${service.id}`} checked={selected.includes(service.id)} onCheckedChange={checked => setSelected(prev => checked === true ? [...prev, service.id] : prev.filter(id => id !== service.id))} /><Label htmlFor={`service-${providerId}-${service.id}`}>{service.title}</Label></div>)}</div>
      <Button disabled={busy} onClick={save}>Save services</Button>
      <div className="border-t pt-4 space-y-3"><h3 className="font-medium">Named service areas (optional)</h3><p className="text-sm text-muted-foreground">List localities you serve. Distance matching still uses your saved location.</p>
        {data?.areas.map(row => <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2"><span className="truncate">{row.area_name}</span><Button variant="ghost" size="sm" disabled={busy} onClick={() => removeArea(row.id)}>Remove {row.area_name}</Button></div>)}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><Input aria-label="New service area" placeholder="City locality or area" maxLength={120} value={area} onChange={e => setArea(e.target.value)} /><Button variant="outline" disabled={busy} onClick={addArea}>Add area</Button></div>
      </div>
    </>}
  </CardContent></Card>;
}
