import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';

const EVENT_NAME = 'athletetrack-data-changed';

/** Called by dataService after every successful write so open hooks refetch — same-tab instant refresh. */
export function notifyDataChanged(table) {
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { table } }));
}

/**
 * Fetches a table's rows for the signed-in user and keeps them fresh: refetches on mount,
 * and again whenever any dataService write touches this table (this tab) — plus whenever the
 * page becomes visible again, so switching back from another device's changes picks them up.
 */
export function useSupabaseTable(table, fetchFn, initialValue = []) {
  const { user } = useAuth();
  const [data, setData] = useState(initialValue);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    if (!user) {
      setData(initialValue);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await fetchFn();
      setData(result);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    const handler = (e) => {
      if (e.detail?.table === table) refetch();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') refetch();
    };
    window.addEventListener(EVENT_NAME, handler);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener(EVENT_NAME, handler);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [table, refetch]);

  return { data, loading, error, refetch };
}
