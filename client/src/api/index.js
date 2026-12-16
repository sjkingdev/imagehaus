export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(url, { json, ...options } = {}) {
  const init = { credentials: 'same-origin', ...options };
  if (json !== undefined) {
    init.body = JSON.stringify(json);
    init.headers = { 'Content-Type': 'application/json' };
  }
  const res = await fetch(url, init);
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error || 'Something went wrong', res.status);
  return data;
}

export const api = {
  me: () => request('/api/auth/me'),
  signup: (json) => request('/api/auth/signup', { method: 'POST', json }),
  login: (json) => request('/api/auth/login', { method: 'POST', json }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  folders: () => request('/api/folders'),
  folder: (id) => request(`/api/folders/${id}`),
  createFolder: (json) => request('/api/folders', { method: 'POST', json }),
  updateFolder: (id, json) => request(`/api/folders/${id}`, { method: 'PATCH', json }),
  deleteFolder: (id) => request(`/api/folders/${id}`, { method: 'DELETE' }),
  uploadImages: (folderId, files) => {
    const body = new FormData();
    files.forEach((file) => body.append('images', file));
    return request(`/api/folders/${folderId}/images`, { method: 'POST', body });
  },

  tags: () => request('/api/tags'),
  image: (id) => request(`/api/images/${id}`),
  updateImage: (id, json) => request(`/api/images/${id}`, { method: 'PATCH', json }),
  deleteImage: (id) => request(`/api/images/${id}`, { method: 'DELETE' }),
};
