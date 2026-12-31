// The only place for the owner's details. Anything still in [brackets] shows as plain text, never as a link.
export const EMAIL = 'info@bibeli.net';
export const OWNER = 'Bibeli House';
export const UPDATED = '2026-12-31'; // change it whenever `lists.privacy` changes
export const PAGES = { youtube: 'https://www.youtube.com/@lacquanlenroisetotthoi', tiktok: 'https://www.tiktok.com/@lacquanlenroisetotthoi', facebook: 'https://www.facebook.com/lacquanlenroisetotthoi' };
export const mailto = (email) => (email && !email.includes('[') ? `mailto:${email}` : '');
