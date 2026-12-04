// One consistent line-icon set (24px grid, 1.7 stroke). Category icons are keyed by category slug.
import { raw, Raw } from "../lib/h";
const P: Record<string, string> = {
  elektronika: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  telefon: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
  kompyuter: '<rect x="4.5" y="5" width="15" height="11" rx="1.8"/><path d="M2.5 19.5h19"/>',
  "uy-oshxona": '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/>',
  kiyim: '<path d="M8.5 3.5 3 6l1.8 4L8 9v11.5h8V9l3.2 1L21 6l-5.5-2.5a3.6 3.6 0 0 1-7 0z"/>',
  poyabzal: '<path d="M2.5 17.5h19v-2.8c0-.7-.5-1.3-1.2-1.5l-4.6-1.3-2.4-3.4-2.5 1.7c-1 .7-2.1 1-3.3 1.1L3 12v5.5z"/><path d="M11 11l1.5 2"/>',
  gozallik: '<path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6-5.6-1.9 5.6-1.9z"/><path d="M19 3v3M17.5 4.5h3"/>',
  sport: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3 3.2 15 0 18M12 3c-3.2 3-3.2 15 0 18"/>',
  bolalar: '<rect x="3.5" y="12.5" width="8" height="8" rx="1.5"/><rect x="12.5" y="12.5" width="8" height="8" rx="1.5"/><rect x="8" y="4" width="8" height="8" rx="1.5"/>',
  avto: '<path d="M4.5 16.5 6.3 11a2.2 2.2 0 0 1 2.1-1.5h7.2A2.2 2.2 0 0 1 17.7 11l1.8 5.5"/><rect x="3" y="16.5" width="18" height="3.5" rx="1.2"/><path d="M6.5 20v1.5M17.5 20v1.5"/>',
  default: '<path d="M4 7l8-4 8 4v10l-8 4-8-4z"/><path d="M4 7l8 4 8-4M12 11v10"/>',
};
export const catIconInner = (slug: string) => P[slug] ?? P.default;
export const catIcon = (slug: string, size = 24): Raw => raw(`<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${catIconInner(slug)}</svg>`);

// Brand logo recreated as vector (crisp at any size). Official PNG remains in /logo.png for OG images.
export const LOGO = raw(`<svg class="logo-svg" viewBox="0 0 214 52" role="img" aria-label="IMPRO MARKET"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b73ff"/><stop offset="1" stop-color="#3d1fd1"/></linearGradient></defs>
<path d="M14 15.5a9 9 0 0 1 18 0" fill="none" stroke="#5a3df0" stroke-width="3.6" stroke-linecap="round"/><path d="M5 17h36l3.4 27c.2 1.5-1 2.8-2.5 2.8H4.1c-1.5 0-2.7-1.300-2.5-2.800z" fill="url(#lg)"/><path d="M11 40l9.500-15 7 7 9-12.500" fill="none" stroke="#fff" stroke-width="5.200" stroke-linecap="round" stroke-linejoin="round"/>
<text x="56" y="30" font-family="Manrope,Inter,sans-serif" font-weight="800" font-size="27" letter-spacing="-.5" fill="#171923">IMPRO</text><text x="57" y="46" font-family="Manrope,Inter,sans-serif" font-weight="600" font-size="10.500" letter-spacing="7.200" fill="#171923">MARKET</text></svg>`);

export const LOGO_W = raw((LOGO as any).s.replace(/#171923/g, "#ffffff"));
