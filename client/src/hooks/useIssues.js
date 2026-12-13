import { useCallback, useEffect, useRef, useState } from 'react';
import { getIssues } from '../lib/api';
import { useSocket } from './useSocket';

export function useIssues(filters) {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError('');
    try {
      const result = await getIssues(filters);
      if (requestId === latestRequest.current) setIssues(result);
    } catch (err) {
      if (requestId === latestRequest.current) setError(err.message);
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [filters.category, filters.status, filters.sort]);

  useEffect(() => {
    load();
  }, [load]);

  useSocket({
    'issue:new': (issue) => {
      setIssues((current) => [issue, ...current.filter((item) => item.id !== issue.id)]);
    },
    'issue:upvoted': ({ id, upvoteCount }) => {
      setIssues((current) => current.map((item) => (item.id === id ? { ...item, upvoteCount } : item)));
    },
    'issue:statusChanged': ({ id, status }) => {
      setIssues((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
    }
  });

  return { issues, setIssues, loading, error, reload: load };
}
