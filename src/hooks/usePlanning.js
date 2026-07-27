import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { DEFAULT_PLANNING, getPlanning } from '../services/dataService.js';

const EVENT_NAME = 'athletetrack-data-changed';

export function usePlanning() {
  const { user } = useAuth();
  const [planning, setPlanning] = useState(DEFAULT_PLANNING);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    if (!user) {
      setPlanning(DEFAULT_PLANNING);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const p = await getPlanning();
      setPlanning(p);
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
      if (e.detail?.table === 'planning') refetch();
    };
    window.addEventListener(EVENT_NAME, handler);
    return () => window.removeEventListener(EVENT_NAME, handler);
  }, [refetch]);

  return { planning, loading, refetch };
}
