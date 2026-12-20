import { lastPinFor } from '@/auth/send-pin';

/** Test-only: the last sign-in PIN "sent" to an email. Exists only in e2e runs, never in production. */
export async function GET(request: Request) {
  if (process.env.E2E !== '1' || process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 });
  const email = new URL(request.url).searchParams.get('email') ?? '';
  return Response.json({ pin: lastPinFor(email) ?? null });
}
