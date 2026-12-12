const request = async (path, options = {}, responseType = "json") => {
  const response = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    ...options,
  });

  if (response.status === 204) return null;
  if (response.ok && responseType === "blob") return response.blob();
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error?.message ?? "Request failed.");
    error.code = body.error?.code;
    error.status = response.status;
    throw error;
  }
  return body;
};

export const api = {
  me: () => request("/api/auth/me"),
  login: (email, password) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  items: (q = "") => request(q.trim() ? `/api/items?q=${encodeURIComponent(q.trim())}` : "/api/items"),
  utilization: () => request("/api/reports/utilization"),
  utilizationCsv: (signal) => request("/api/reports/utilization.csv", { signal }, "blob"),
  createItem: (input) =>
    request("/api/items", { method: "POST", body: JSON.stringify(input) }),
  requests: () => request("/api/borrow-requests"),
  requestEvents: (id, signal) => request(`/api/borrow-requests/${encodeURIComponent(id)}/events`, { signal }),
  createRequest: (input) =>
    request("/api/borrow-requests", { method: "POST", body: JSON.stringify(input) }),
  approve: (id) => request(`/api/borrow-requests/${id}/approve`, { method: "POST" }),
  reject: (id, reason) =>
    request(`/api/borrow-requests/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  returnItem: (id) => request(`/api/borrow-requests/${id}/return`, { method: "POST" }),
  confirmReturn: (id) => request(`/api/borrow-requests/${id}/confirm-return`, { method: "POST" }),
  overdue: () => request("/api/borrow-requests/overdue"),
};
