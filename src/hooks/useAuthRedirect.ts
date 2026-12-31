import { useNavigate, useLocation } from '@/lib/router-compat';
import { useUserRole } from './useUserRole';
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { staffRoleQuery } from '@/lib/staff';

interface UseAuthRedirectOptions {
  enabled?: boolean;
  defaultPath?: string;
}

/**
 * Centralized authentication redirect logic
 * Handles post-login navigation based on user role and previous location
 */
export function useAuthRedirect(options: UseAuthRedirectOptions = {}) {
  const { enabled = true, defaultPath } = options;
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { role, loading: roleLoading } = useUserRole();
  const { data: staffRole, isLoading: staffLoading } = useQuery(staffRoleQuery(user?.id));
  const loading = roleLoading || staffLoading;

  const state = (location.state ?? {}) as { from?: string; serviceId?: string };

  const getRedirectPath = (): string => {
    // Check if user was navigating from a specific page (e.g., service booking)
    const from = state.from;
    
    // If user came from service selection and is a customer, go back to that page
    if (from && role === 'customer') {
      return from;
    }

    // If there's a service context (booking a specific service), go to booking page
    const serviceId = state.serviceId;
    if (serviceId && role === 'customer') {
      return `/book-service?service=${serviceId}`;
    }

    // Role-based default redirects
    if (role === 'admin') {
      return '/admin';
    }

    // Staff with a limited role start on their own dashboard.
    if (staffRole && !from && !serviceId) {
      return '/admin';
    }
    
    if (role === 'provider') {
      return '/provider';
    }

    // Customer or default case
    if (defaultPath) {
      return defaultPath;
    }
    
    return '/dashboard';
  };

  const redirect = () => {
    if (!enabled || loading || !role) return;
    
    const path = getRedirectPath();
    navigate(path, { replace: true });
  };

  // Auto-redirect when enabled
  useEffect(() => {
    if (enabled && !loading && role) {
      redirect();
    }
  }, [role, loading, enabled, staffRole]);

  return {
    redirect,
    redirectPath: getRedirectPath(),
    isRedirecting: enabled && !loading && !!role,
  };
}
