import { useAuth } from '../context/AuthContext.jsx';

const BASE = '/api';

async function safeJson(res) {
  const text = await res.text();
  if (!text || text.trim() === '') return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Server returned invalid JSON: ${text.substring(0, 120)}`);
  }
}

export function useApi() {
  const { token, logout } = useAuth();

  async function request(method, path, body) {
    let res;
    try {
      const opts = {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      };
      res = await fetch(`${BASE}${path}`, opts);
    } catch (networkErr) {
      throw new Error('Cannot reach server. Is the backend running on port 4000?');
    }

    if (res.status === 401) { logout(); return null; }

    const data = await safeJson(res);

    if (!res.ok) {
      throw new Error(data?.error || `HTTP ${res.status}: ${res.statusText}`);
    }

    return data;
  }

  return {
    get:   (path)       => request('GET',    path),
    post:  (path, body) => request('POST',   path, body),
    put:   (path, body) => request('PUT',    path, body),
    patch: (path, body) => request('PATCH',  path, body),
    del:   (path)       => request('DELETE', path),
  };
}
