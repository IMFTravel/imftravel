import { useState, useCallback, useRef } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export function useApi() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const seq = useRef(0); // only the latest request may write state

  const reset = useCallback(() => {
    seq.current++;
    setLoading(false); setError(null); setData(null); setMeta(null);
  }, []);

  const request = useCallback(async (method, path, body = null) => {
    const mine = ++seq.current;
    setLoading(true); setError(null); setData(null); setMeta(null);
    try {
      const opts = { method, headers: { 'Content-Type': 'application/json' } };
      if (body) opts.body = JSON.stringify(body);
      const resp = await fetch(`${API_BASE}${path}`, opts);
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(json.error || `HTTP ${resp.status}`);
      if (mine !== seq.current) return null;
      setData(json.data ?? json);
      setMeta(json);
      return json;
    } catch (err) {
      if (mine === seq.current) setError(err.message);
      return null;
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  return { loading, error, data, meta, request, reset };
}
