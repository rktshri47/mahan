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
  }, [user]);

  const isPro = !!membership;

  const createMembership = async (plan: 'monthly' | 'annual', amount: number) => {
    if (!user) return { error: 'No user found' };

    try {
      const expiresAt = plan === 'monthly' 
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) 
        : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

      const { data, error } = await supabase
        .from('user_memberships')
        .insert({
          user_id: user.id,
          plan: plan,
          status: 'active',
          started_at: new Date().toISOString(),
          expires_at: expiresAt.toISOString(),
          amount_paid: amount,
          payment_method: 'demo_payment'
        })
        .select()
        .single();

      if (error) {
        return { error: error.message };
      }

      setMembership(data);
      return { error: null, data };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      return { error: errorMessage };
    }
  };

  return {
    membership,
    loading,
    error,
    isPro,
    createMembership,
  };
}
