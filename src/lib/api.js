// Talks to the Cloudflare Worker. Replaces base44.functions.invoke.
// Behaves the same way: resolves { data } on success, and throws an error
// carrying err.response.data on failure, so the components didn't change.

const KEY = "mib-device-id";
let memoryId = null;

// A random ID for this browser. Bans and daily limits follow it instead of
// the IP address, so people sharing a mobile-network IP aren't punished together.
export function getDeviceId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    // Private mode or storage blocked: keep one ID for this visit.
    return (memoryId ||= crypto.randomUUID());
  }
}

async function post(path, body = {}) {
  let res;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-device-id": getDeviceId(),
        // so "today" and midnight follow the person's own clock
        "x-tz-offset": String(new Date().getTimezoneOffset()),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the ocean. Check your connection.");
  }

  let data = {};
  try {
    data = await res.json();
  } catch {
    /* non-JSON error page */
  }

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.response = { status: res.status, data };
    throw err;
  }
  return { data };
}

export const api = { post };
