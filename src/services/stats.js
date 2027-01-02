// Google Analytics, the only place that talks to it. Without VITE_GA_ID nothing is loaded and nothing is sent.
// Google gets the name of the screen, never what was typed, a name or a nickname. The privacy page tells about it ("stats").
export const gaId = import.meta.env.VITE_GA_ID || '';

// Google asks for consent before cookies here: the EU, Iceland, Liechtenstein, Norway, the UK and Switzerland. Until a consent message is set up in AdSense, no cookies there.
const ASK = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');

let on = false;
function gtag() { window.dataLayer.push(arguments); } // Google reads `arguments`, not an array
function begin() {
  on = true; window.dataLayer = window.dataLayer || [];
  const no = { ad_user_data: 'denied', ad_personalization: 'denied' };
  gtag('consent', 'default', { ...no, ad_storage: 'granted', analytics_storage: 'granted' });
  gtag('consent', 'default', { ...no, ad_storage: 'denied', analytics_storage: 'denied', region: ASK });
  gtag('js', new Date());
  gtag('config', gaId, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  document.head.append(Object.assign(document.createElement('script'), { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${gaId}` }));
}
// The app is one page, so each screen is counted by hand as /garden, /jar... The first one keeps the query, where a campaign link has its utm_ words.
export function seen(view) {
  if (!gaId) return;
  const query = on ? '' : location.search; if (!on) begin();
  gtag('event', 'page_view', { page_title: view, page_location: `${location.origin}/${view === 'home' ? '' : view}${query}` });
}
