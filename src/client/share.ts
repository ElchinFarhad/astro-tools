/**
 * Share row used by the Oracle, the Big Three profile and the compatibility invite.
 * Only what the visitor chooses is shared: a link (and optionally an image)
 * that never contains a birth date, time or place. Nothing is posted automatically.
 */
import { esc } from './dom';
import { track, type ShareMethod, type Tool } from './track';

export interface ShareStrings {
  native: string; whatsapp: string; telegram: string; copy: string; copied: string;
  saveImage: string; imageHint: string; privacy: string;
}
export interface ShareOptions {
  /** Where the share row is, for the action counts. */
  from: Tool;
  url: string;
  text: string;
  title: string;
  strings: ShareStrings;
  /** Builds the image on demand (canvas) or fetches it (share images of pair pages). */
  image?: () => Promise<Blob>;
  fileName?: string;
}

const ICONS = {
  native: 'M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7.5h14V12',
  whatsapp: 'M4.5 20l1.2-4.2A8 8 0 1 1 9 19.2zM9.2 8.3c.3 2.9 2.6 5.3 5.6 5.8l1.2-1.4 2 1-.4 1.6c-4.5.4-9-4.1-8.6-8.6l1.6-.4 1 2z',
  telegram: 'M3.5 11.5 20.5 4l-3 16-5-4-2.5 3v-4.5l7.5-7-9.5 6z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  image: 'M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15.5 9.5h.01',
};
const icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

export function renderShare(container: HTMLElement, o: ShareOptions) {
  const s = o.strings;
  const message = `${o.text} ${o.url}`;
  const canNative = typeof navigator.share === 'function';
  container.innerHTML = `
    <div class="share-row">
      ${canNative ? `<button type="button" class="share-btn" data-act="native">${icon(ICONS.native)}${esc(s.native)}</button>` : ''}
      <button type="button" class="share-btn" data-act="whatsapp">${icon(ICONS.whatsapp)}${esc(s.whatsapp)}</button>
      <button type="button" class="share-btn" data-act="telegram">${icon(ICONS.telegram)}${esc(s.telegram)}</button>
      <button type="button" class="share-btn" data-act="copy">${icon(ICONS.copy)}<span>${esc(s.copy)}</span></button>
      ${o.image ? `<button type="button" class="share-btn" data-act="image">${icon(ICONS.image)}${esc(s.saveImage)}</button>` : ''}
    </div>
    <p class="share-note">${esc(s.privacy)}${o.image ? ' ' + esc(s.imageHint) : ''}</p>
    <p class="share-status visually-hidden" role="status"></p>`;
  const status = container.querySelector<HTMLElement>('.share-status')!;
  const count = (method: ShareMethod) => track('umay_share', o.from, method);
  // Buttons, not links: Google Analytics records the address of every outside link that is clicked,
  // and these addresses hold the message (signs, and a first name in invitations).
  const app = (method: 'whatsapp' | 'telegram', url: string) =>
    container.querySelector(`[data-act="${method}"]`)!.addEventListener('click', () => {
      count(method);
      window.open(url, '_blank', 'noopener');
    });
  app('whatsapp', `https://wa.me/?text=${encodeURIComponent(message)}`);
  app('telegram', `https://t.me/share/url?url=${encodeURIComponent(o.url)}&text=${encodeURIComponent(o.text)}`);
  let imageBlob: Promise<Blob> | null = null;
  const getImage = () => (imageBlob ??= o.image!());

  container.querySelector('[data-act="copy"]')?.addEventListener('click', async (e) => {
    const label = (e.currentTarget as HTMLElement).querySelector('span')!;
    try { await navigator.clipboard.writeText(o.url); } catch {
      const ta = Object.assign(document.createElement('textarea'), { value: o.url });
      document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    count('copy');
    label.textContent = s.copied; status.textContent = s.copied;
    setTimeout(() => { label.textContent = s.copy; }, 2200);
  });

  container.querySelector('[data-act="image"]')?.addEventListener('click', async () => {
    const blob = await getImage();
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: o.fileName ?? 'umay.png' });
    document.body.append(a); a.click(); a.remove();
    count('image');
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  });

  container.querySelector('[data-act="native"]')?.addEventListener('click', async () => {
    try {
      if (o.image) {
        const blob = await getImage();
        const file = new File([blob], o.fileName ?? 'umay.png', { type: blob.type });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: o.title, text: message });
          count('native');
          return;
        }
      }
      await navigator.share({ title: o.title, text: o.text, url: o.url });
      count('native');
    } catch { /* cancelled */ }
  });
}
