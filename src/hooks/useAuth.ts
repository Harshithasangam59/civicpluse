import { useCallback, useEffect, useState } from 'react';
import { getCurrentSession, subscribeToAuthChanges } from '../lib/api';
import type { UserSession } from '../types/civic';

export function useAuth() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const next = await getCurrentSession();
      setSession(next);
    } catch (err) {
      console.error('[CivicPulse Auth] Failed to resolve session:', err);
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const unsubscribe = subscribeToAuthChanges(() => {
      refresh();
    });
    return unsubscribe;
  }, [refresh]);

  return { session, loading, refresh };
}
