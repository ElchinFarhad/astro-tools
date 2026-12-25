import type { APIRoute } from 'astro';
import { LOCALES, type Locale } from '../../i18n';
import { searchIndex } from '../../lib/search-index';

/** The site search's index for one language, loaded when someone starts to search. */
export const getStaticPaths = () => LOCALES.map((lang) => ({ params: { lang } }));
export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(searchIndex(params.lang as Locale)), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
