/** Reject browser cross-origin writes; native calls explicitly identify the app origin. */
export function isMobileWriteAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  const trustedWebOrigin = process.env.BETTER_AUTH_URL
    ? new URL(process.env.BETTER_AUTH_URL).origin
    : new URL(request.url).origin;
  return origin === "winwinback://" || origin === trustedWebOrigin;
}

export function mobilePage(value: string | null): number {
  const page = Number(value ?? 1);
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 100_000) : 1;
}

export function mobileDate(value: string | null, end = false): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(
    `${value}T${end ? "23:59:59.999" : "00:00:00.000"}+07:00`,
  );
  if (!Number.isFinite(date.getTime())) return null;
  // Reject rolled-over dates such as February 31.
  const localDay = new Date(date.getTime() + 7 * 3600_000)
    .toISOString()
    .slice(0, 10);
  return localDay === value ? date : null;
}

export async function readMobileJson(
  request: Request,
  maxBytes = 12_000,
): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("INVALID_BODY");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("BODY_TOO_LARGE");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const data = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(data));
}
