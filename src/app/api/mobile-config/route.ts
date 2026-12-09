import { appleAuthConfigured } from "@/lib/auth/apple-secret";

export function GET() {
  return Response.json(
    {
      appleEnabled: appleAuthConfigured(),
      googleEnabled: Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      ),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
