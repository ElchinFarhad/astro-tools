import type { APIRoute } from 'astro';
import { LOCALES, type Locale } from '../../i18n';
import { monthNames, weekdayNames } from '../../lib/format';
import type { MyDayText } from '../../client/my-day';

const TEXTS = import.meta.glob<MyDayText['horoscope']>('../../content/*/horoscope.json', { import: 'default', eager: true });

/** What the home page needs to show a saved sign's reading; loaded only when a sign is saved. */
export const getStaticPaths = () => LOCALES.map((lang) => ({ params: { lang } }));
export const GET: APIRoute = ({ params }) => {
  const locale = params.lang as Locale;
  const { overall, moonStage, reflection } = TEXTS[`../../content/${locale}/horoscope.json`];
  const body: MyDayText = { months: monthNames(locale), weekdays: weekdayNames(locale), horoscope: { overall, moonStage, reflection } };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
