import type { APIRoute, GetStaticPaths } from 'astro';
import { LOCALES, type Locale, type RouteId } from '../../i18n';
import { OG_ROUTES, ogCard, ogName, renderOg } from '../../lib/og';

export const getStaticPaths: GetStaticPaths = () =>
  LOCALES.flatMap((locale) => OG_ROUTES.map((route) => ({ params: { name: ogName(route, locale) }, props: { route, locale } })));

export const GET: APIRoute = async ({ props }) => {
  const { route, locale } = props as { route: RouteId; locale: Locale };
  const body = await renderOg(ogCard(route, locale));
  return new Response(new Uint8Array(body), { headers: { 'Content-Type': 'image/jpeg' } });
};
