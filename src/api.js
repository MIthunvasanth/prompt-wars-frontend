// Thin fetch wrapper. All calls go through the Vite /api proxy.
async function req(method, path, body) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`/api${path}`, opts);
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const msg = (data && data.detail) || `Error ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // config: optional {provider, api_key, model, endpoint} — omit for built-in scorer
  createRoom: (config) => req("POST", "/rooms", config),
  join: (code, nickname) => req("POST", `/rooms/${code}/join`, { nickname }),
  start: (code) => req("POST", `/rooms/${code}/start`),
  submit: (code, nickname, prompt) =>
    req("POST", `/rooms/${code}/submit`, { nickname, prompt }),
  state: (code) => req("GET", `/rooms/${code}/state`),
};
