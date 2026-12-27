let refreshPromise = null;

const AUTH_NO_REFRESH = new Set([
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/refresh',
  '/api/auth/logout',
]);

async function doRefresh() {
  const res = await fetch('/api/auth/refresh', {
    method: 'POST',
    credentials: 'same-origin',
  });

  if (!res.ok) {
    localStorage.removeItem('krikbuzz_token');
    localStorage.removeItem('krikbuzz_user');
    window.dispatchEvent(new Event('krikbuzz:auth-expired'));
    return null;
  }

  const data = await res.json();
  if (data.token) {
    localStorage.setItem('krikbuzz_token', data.token);
  }
  if (data.user) {
    localStorage.setItem('krikbuzz_user', JSON.stringify(data.user));
  }
  return data.token || null;
}

export async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  const run = async () => {
    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
      return navigator.locks.request('krikbuzz_refresh_lock', doRefresh);
    }
    return doRefresh();
  };

  refreshPromise = run().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export async function apiFetch(url, options = {}) {
  const token = localStorage.getItem('krikbuzz_token');
  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'same-origin',
  });

  if (res.status !== 401 || AUTH_NO_REFRESH.has(url)) {
    return res;
  }

  const nextToken = await refreshAccessToken();
  if (!nextToken) {
    return res;
  }

  const retryHeaders = new Headers(options.headers || {});
  retryHeaders.set('Authorization', `Bearer ${nextToken}`);

  return fetch(url, {
    ...options,
    headers: retryHeaders,
    credentials: 'same-origin',
  });
}
