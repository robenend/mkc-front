# MKC website

Public website and management area (`/manage`) for Meserete Kristos Church. React 19, TypeScript, Vite, Tailwind CSS 4. It needs the API from [mkc-backend](https://github.com/robenend/mkc-backend).

## Development

Needs Node.js 22.18 or newer, and the API on http://localhost:3000.

```bash
npm ci
npm run dev        # http://localhost:5173, management at /manage
```

## Deploy

**CI:** every push and pull request is type-checked and built ([ci.yml](.github/workflows/ci.yml)). The finished site can be downloaded from the run page as `site`.

**Vercel:** import this repository and set two environment variables:

| Variable | Value |
|---|---|
| `BACKEND_URL` | The API's address, e.g. `https://mkc-backend.onrender.com` |
| `VITE_SITE_URL` | This site's address |

Leave `VITE_API_URL` unset. [middleware.js](middleware.js) forwards `/api` to the backend, so sign-in cookies work although the two are on different domains. Vercel deploys each push to `main`.

**Shared or managed hosting:** build and upload the contents of `dist`, including the hidden `.htaccess` file:

```bash
VITE_API_URL=https://api.example.org/api/v1 VITE_SITE_URL=https://www.example.org npm run build
```

These two are fixed at build time. For the CI download, set them as repository variables instead. The API must be under the same domain as the site (`www.example.org` and `api.example.org`), otherwise staff cannot stay signed in. Hosts that ignore `.htaccess` must serve `index.html` for unknown paths.

**Docker:** see the first line of the [Dockerfile](Dockerfile).

## End-to-end tests

With the API and website running on sample data:

```bash
npx playwright install chromium
E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npm run test:e2e
```

Have native speakers review the Amharic and Afaan Oromoo text in `src/locales`.
