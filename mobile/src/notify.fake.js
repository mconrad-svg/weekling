/* for the browser tests */
window.NOTES = JSON.parse(localStorage.getItem('fake-notes') || '[]');
const put = L => { window.NOTES = L; localStorage.setItem('fake-notes', JSON.stringify(L)); };
let ok = false; export const allowed = async () => ok || localStorage.getItem('fake-ok') === '1';
export const allow = async () => { ok = !window.DENY; if (ok) localStorage.setItem('fake-ok', '1'); return ok; };
export const clear = async () => put([]);
export const setAll = async L => { window.SETS = (window.SETS || 0) + 1; put(L); };
export const onOpen = f => { window.TAP = f; };
