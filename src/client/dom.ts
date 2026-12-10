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

export function dateFormatter(intl: string) {
  const f = new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (y: number, m: number, d: number) => {
    const dt = new Date(Date.UTC(2000, m - 1, d));
    dt.setUTCFullYear(y);
    return f.format(dt);
  };
}

export function showError(el: HTMLElement, msg: string | null) {
  el.textContent = msg ?? '';
  el.hidden = !msg;
}
