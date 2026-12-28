import { useLocation } from 'react-router';
import { useOrgName } from '../lib/site';

const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? window.location.origin).replace(/\/$/, '');

/** Short name for the browser tab. Shared links keep the full church name. */
const TAB_NAME = 'DZ MKC';

/** Page title, description, canonical URL and social metadata (React 19 hoists these into <head>). */
export function Seo({ title, description, image, noindex }: { title?: string; description?: string | null; image?: string | null; noindex?: boolean }) {
  const org = useOrgName();
  const { pathname } = useLocation();
  const fullTitle = title ? `${title} | ${org}` : org;
  const canonical = `${SITE_URL}${pathname}`;
  const desc = description?.slice(0, 160) ?? undefined;
  return (
    <>
      <title>{title ? `${title} | ${TAB_NAME}` : TAB_NAME}</title>
      {desc && <meta name="description" content={desc} />}
      <link rel="canonical" href={canonical} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:site_name" content={org} />
      <meta property="og:url" content={canonical} />
      <meta property="og:type" content="website" />
      {desc && <meta property="og:description" content={desc} />}
      {image && <meta property="og:image" content={image} />}
      <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
      {noindex && <meta name="robots" content="noindex" />}
    </>
  );
}
