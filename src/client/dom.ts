/** Small DOM helpers shared by the tool scripts. */
export const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function readData<T>(id: string): T {
  return JSON.parse($(id).textContent || '{}') as T;
}

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

/** {name} placeholders; values are HTML-escaped, the template is trusted (our own dictionary). */
export function fmtHtml(template: string, vars: Record<string, string>): string {
  return esc(template).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? `<strong>${esc(vars[k])}</strong>` : m));
}

/** "21 marzo 1990": `months` comes from monthNames() at build time (see lib/format.ts). */
export const dateFormatter = (months: string[]) => (y: number, m: number, d: number) => `${d} ${months[m - 1]} ${y}`;
export const dayMonthFormatter = (months: string[]) => (m: number, d: number) => `${d} ${months[m - 1]}`;

export function showError(el: HTMLElement, msg: string | null) {
  el.textContent = msg ?? '';
  el.hidden = !msg;
}
