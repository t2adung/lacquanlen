// One place for ads. Nothing about ads shows until a real network is set up: no sample, no empty frame.
export const adsenseClient = import.meta.env.VITE_ADSENSE_CLIENT || '';
export const adsenseSlot = import.meta.env.VITE_ADSENSE_SLOT || '';

// Ads for seeds. In the Capacitor app, set this to a function that plays an AdMob ad and resolves true only when it was watched to the end.
// While it is null, no screen offers seeds for an ad.
export const showRewarded = null;
