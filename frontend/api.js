// Tiny fetch helper for the Haven Care API.
// Usage:  const doctors = await api.get('/doctors?specialty=Cardiology');
//         await api.post('/doctors', { name: 'Dr. ...', ... });
//         await api.put(`/doctors/${id}`, { years: 13 });
//         await api.del(`/doctors/${id}`);
// Errors throw an Error whose message is the server's error text (err.status holds the HTTP code).
(() => {
  const SERVER_PORT = '3000';
  // Same origin when the page is served by the Express server; otherwise (file:// or Live Server) call it directly.
  const BASE = location.port === SERVER_PORT ? '/api' : `http://localhost:${SERVER_PORT}/api`;

  async function request(method, path, body) {
    const options = { method, headers: {} };
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    const response = await fetch(BASE + path, options);
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message = (data && (data.details ? `${data.error}: ${data.details.join(', ')}` : data.error)) || `Request failed (${response.status})`;
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }
    return data;
  }

  window.api = {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    del: (path) => request('DELETE', path),
  };
})();
