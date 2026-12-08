export function pushTestInput(
  value: unknown,
): { email: string; requestId: string } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (typeof input.email !== "string" || typeof input.requestId !== "string")
    return null;
  const email = input.email.trim().toLowerCase();
  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(input.requestId)
  )
    return null;
  return { email, requestId: input.requestId };
}
