/* The website. Without an account the page keeps weeks in this browser by itself, exactly as it did before accounts. */
const KEY = /^weekling:\d{4}-\d\d-\d\d$/, keys = () => Object.keys(localStorage).filter(k => KEY.test(k));
export const WEB = true, HERE = 'this browser', ON = 'in this browser';
export const deviceDb = async () => null;
/* weeks from the first version are brought up to date by the page's own converter */
export const readDevice = async () => Object.fromEntries(keys().map(k => [k.slice(9), window.weeklingConvert(JSON.parse(localStorage.getItem(k)))]));
export const clearDevice = async () => keys().forEach(k => localStorage.removeItem(k));
export const downloads = { async save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); } };
export const backButton = () => {};
