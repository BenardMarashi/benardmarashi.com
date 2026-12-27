// The language of the page a concept runs on. In a concept's scripts: t('English text', 'Teksti shqip').
export const sq = document.documentElement.lang === 'sq';
export const t = (en, al) => (sq ? al : en);
export const locale = sq ? 'sq-AL' : 'en-US';

// Chrome has no Albanian number and date data and would fall back to English, so these write it out themselves.
// English: exactly toLocaleString('en-US', o). Albanian: 1 480,5 and "e enjte, 7 janar".
export function num(n, o) {
  if (!sq) return n.toLocaleString('en-US', o);
  const s = n.toLocaleString('en-US', o);
  return s.replace(/[.,]/g, (c) => (c === ',' ? '\u00a0' : ','));
}
const days = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'];
const months = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];
const short = (w) => ({ korrik: 'korr', gusht: 'gush' })[w] ?? w.replace(/^e /, '').slice(0, 3);
export function date(d, o = {}) { // weekday, day, month, year, each as in toLocaleDateString
  if (!sq) return d.toLocaleDateString('en-US', o);
  const wd = o.weekday && days[d.getDay()], m = months[d.getMonth()];
  const rest = [o.day && d.getDate(), o.month && (o.month === 'short' ? short(m) : m), o.year && d.getFullYear()].filter(Boolean).join(' ');
  return [wd && (o.weekday === 'long' ? wd : short(wd)), rest].filter(Boolean).join(', ');
}
export const cap = (s) => (sq ? s[0].toUpperCase() + s.slice(1) : s);
