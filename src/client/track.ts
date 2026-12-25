/**
 * Counts useful actions for the site's statistics (Google Tag Manager, see README "Action counts").
 * Only fixed names are sent: which tool, which share button. Never add anything a visitor
 * typed or picked (dates, places, names, signs, cards, search words): the privacy page promises that.
 */
export type Tool = 'sign_finder' | 'rising_sign' | 'chinese_zodiac' | 'big_three' | 'compatibility' | 'oracle' | 'invite' | 'pair_guide' | 'home' | 'daily';
export type ShareMethod = 'whatsapp' | 'telegram' | 'copy' | 'image' | 'native';
type Action =
  | ['umay_tool', 'sign_finder' | 'rising_sign' | 'chinese_zodiac' | 'big_three' | 'compatibility']
  | ['umay_card', 'oracle']
  | ['umay_invite', 'compatibility']
  | ['umay_sign_saved', 'home' | 'daily' | 'big_three']
  | ['umay_share', Tool, ShareMethod];

export function track(...[event, tool, method]: Action) {
  // `method` is always present, so Tag Manager never reuses the value of an earlier action.
  (window as unknown as { dataLayer?: object[] }).dataLayer?.push({ event, tool, method });
}
