function getSessionToken(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="cortana-token"]')?.content ?? '';
}

export async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { 'x-cortana-token': getSessionToken() },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function apiPost<T>(
  url: string,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-cortana-token': getSessionToken(),
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function apiDelete<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { 'x-cortana-token': getSessionToken() },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function apiGetText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'x-cortana-token': getSessionToken() },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}
