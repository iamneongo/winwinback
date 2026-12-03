export function GET() {
  return Response.json(
    {
      googleEnabled: Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      ),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
