// Vercel only: forwards /api to the backend, so the browser sees one site. Sign-in needs this, because
// browsers do not send the session cookie to a backend on an unrelated address (vercel.app → onrender.com).
// Set BACKEND_URL in the Vercel project, e.g. https://mkc-backend.onrender.com, and leave VITE_API_URL unset.
import { rewrite } from '@vercel/functions';

export const config = { matcher: '/api/:path*' };

export default function middleware(request) {
  const backend = process.env.BACKEND_URL;
  if (!backend) return Response.json({ statusCode: 503, message: 'BACKEND_URL is not set' }, { status: 503 });
  const { pathname, search } = new URL(request.url);
  return rewrite(new URL(pathname + search, backend));
}
