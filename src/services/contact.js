// The only place for the owner's details. Anything still in [brackets] shows as plain text, never as a link.
export const EMAIL = 'info@bibeli.net';
export const OWNER = 'Bibeli House';
export const UPDATED = '2026-12-31'; // change it whenever `lists.privacy` changes
// Paste each page's full https address here. An empty one is never a link: see components/SocialLinks.vue.
export const PAGES = { youtube: '', tiktok: '', facebook: '' };
export const mailto = (email) => (email && !email.includes('[') ? `mailto:${email}` : '');
