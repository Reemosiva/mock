const API_BASE = '/api/v1';

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  let body = options.body;

  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }
  return data;
}

export const api = {
  signup: (payload) => request('/signup', { method: 'POST', body: payload }),
  signin: (payload) => request('/signin', { method: 'POST', body: payload }),
  forgotPassword: (email) =>
    request('/forgot-password', { method: 'POST', body: { email } }),
  verifyOtp: (email, otp) =>
    request('/verify-otp', { method: 'POST', body: { email, otp } }),
  resetPassword: (payload) =>
    request('/reset-password', { method: 'PUT', body: payload }),
  uploadResume: (userId, file) => {
    const form = new FormData();
    form.append('userId', userId);
    form.append('file', file);
    return request('/upload-resume', { method: 'POST', body: form });
  },
  evaluateResume: (userid, query) =>
    request('/resume-evaluation', {
      method: 'POST',
      body: query ? { userid, query } : { userid },
    }),
  createChatSession: (userId) =>
    request('/chat-session', { method: 'POST', body: { userId } }),
  getProfile: (userId) => request(`/profile/${userId}`),
  updateProfile: (userId, payload) =>
    request(`/profile/${userId}`, { method: 'PUT', body: payload }),
  getResume: (userId) => request(`/resume/${userId}`),
};

