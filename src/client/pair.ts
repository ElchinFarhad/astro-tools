import { SIGNS, type Sign } from '../lib/zodiac';
import { $, readData } from './dom';
import { renderShare, type ShareStrings } from './share';

interface Data {
  a: Sign; b: Sign; names: Record<string, string>; image: string;
  s: { withFriend: string; withFriendAnon: string; shareText: string; title: string };
  share: ShareStrings;
}
const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);

export function initPair() {
  const d = readData<Data>('pair-data');
  // Arriving from an invitation: #with=<friend's sign>&n=<friend's first name>
  const q = new URLSearchParams(location.hash.slice(1));
  const theirs = q.get('with') as Sign | null;
  if (theirs && (SIGNS as readonly string[]).includes(theirs) && (theirs === d.a || theirs === d.b)) {
    const mine = theirs === d.a ? d.b : d.a;
    const nm = (q.get('n') ?? '').trim().slice(0, 24);
    const el = $('pair-friend');
    el.textContent = fill(nm ? d.s.withFriend : d.s.withFriendAnon, { mine: d.names[mine], theirs: d.names[theirs], name: nm });
    el.hidden = false;
  }
  renderShare($('pair-share'), {
    from: 'pair_guide',
    url: location.origin + location.pathname, title: d.s.title, text: d.s.shareText, strings: d.share,
    fileName: `umay-${d.a}-${d.b}.jpg`,
    image: () => fetch(d.image).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }),
  });
}
