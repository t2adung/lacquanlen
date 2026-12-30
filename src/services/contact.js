// The only place for the owner's details. Anything still in [brackets] shows as plain text, never as a link.
export const EMAIL = '[EMAIL]';
export const OWNER = '[TÊN NGƯỜI VẬN HÀNH]';
export const UPDATED = '2026-12-30'; // change it whenever `lists.privacy` changes
export const mailto = (email) => (email && !email.includes('[') ? `mailto:${email}` : '');
