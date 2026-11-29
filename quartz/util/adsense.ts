/**
 * Google AdSense publisher ID, e.g. "ca-pub-1234567890123456".
 * Leave empty to disable AdSense entirely (nothing is rendered).
 * Can also be supplied at build time via the ADSENSE_CLIENT environment variable.
 */
const RAW_ADSENSE_CLIENT = process.env.ADSENSE_CLIENT || "ca-pub-6499066932083014"

// Only accept well-formed publisher IDs so nothing odd is ever injected into the HTML.
export const ADSENSE_CLIENT: string = /^ca-pub-\d{10,20}$/.test(RAW_ADSENSE_CLIENT)
  ? RAW_ADSENSE_CLIENT
  : ""

export function adsenseSrc(client: string): string {
  return `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`
}
