import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface Membership {
  id: string;
  user_id: string;
  plan: 'monthly' | 'annual';
  status: 'active' | 'cancelled' | 'expired';
  started_at: string;
  expires_at: string;
  cancelled_at: string | null;
  amount_paid: number;
  auto_renew: boolean;
  payment_method: string | null;
}

export function useMembership() {
  const { user } = useAuth();
  const [membership, setMembership] = useState<Membership | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function fetchMembership() {
      if (!user) {
        setMembership(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('user_memberships')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .gte('expires_at', new Date().toISOString())
          .maybeSingle();

        if (error) {
          setError(error.message);
          return;
        }

        setMembership(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchMembership();
  }, [user, reloadKey]);

  const isPro = !!membership;

  return {
    membership,
    loading,
    error,
    isPro,
    refresh: () => setReloadKey((key) => key + 1),
  };
}
