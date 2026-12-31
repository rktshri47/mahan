import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

type UserRole = 'customer' | 'provider' | 'admin' | null;

// Simple in-memory cache to avoid redundant DB calls
const roleCache = new Map<string, { role: UserRole; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export function useUserRole() {
  const { user } = useAuth();
  const [role, setRole] = useState<UserRole>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchedRef = useRef(false);
  // The user this role was looked up for; until it matches the signed-in user the role is still loading.
  const [resolvedFor, setResolvedFor] = useState<string | null>(null);

  useEffect(() => {
    async function fetchUserRole() {
      if (!user) {
        setRole(null);
        setResolvedFor(null);
        setLoading(false);
        return;
      }

      // Check cache first
      const cached = roleCache.get(user.id);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        setRole(cached.role);
        setResolvedFor(user.id);
        setLoading(false);
        return;
      }

      // Avoid duplicate fetches
      if (fetchedRef.current) return;
      fetchedRef.current = true;

      try {
        setLoading(true);
        setError(null);
        
        // Use the optimized database function that returns the highest priority role in a single query
        const { data, error: rpcError } = await supabase
          .rpc('get_current_user_role');
          
        if (rpcError) {
          // If function call fails or no role found, default to customer
          console.warn('Role fetch error:', rpcError);
          setRole('customer');
          roleCache.set(user.id, { role: 'customer', timestamp: Date.now() });
          return;
        }
        
        const userRole = (data as string) || 'customer';
        setRole(userRole as UserRole);
        
        // Cache the result
        roleCache.set(user.id, { role: userRole as UserRole, timestamp: Date.now() });
      } catch (err) {
        console.error('Error fetching user role:', err);
        setError(err instanceof Error ? err.message : 'An error occurred');
        // Default to customer on error
        setRole('customer');
      } finally {
        setResolvedFor(user.id);
        setLoading(false);
        fetchedRef.current = false;
      }
    }

    fetchUserRole();
  }, [user?.id]);

  const hasRole = (targetRole: UserRole) => {
    if (!role || !targetRole) return false;
    
    // Admin has access to everything
    if (role === 'admin') return true;
    
    // Provider has access to provider and customer features
    if (role === 'provider' && (targetRole === 'provider' || targetRole === 'customer')) return true;
    
    // Customer only has access to customer features
    if (role === 'customer' && targetRole === 'customer') return true;
    
    return false;
  };

  // A signed-in user whose role has not been looked up yet counts as loading, so guarded pages wait instead of redirecting.
  const roleLoading = loading || (!!user && resolvedFor !== user.id);

  return {
    role,
    loading: roleLoading,
    error,
    hasRole,
    isAdmin: role === 'admin',
    isProvider: role === 'provider',
    isCustomer: role === 'customer',
  };
}