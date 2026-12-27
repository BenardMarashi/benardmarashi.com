// The month's figures. The tape, the display and the sample report all read from here, so they agree.
import { sq, num } from '../lang.js';
export const OPENING = 48200;
export const ENTRIES = [ // [label, amount, group]
  ['TILL 10/03', 4212.5, 'Sales'], ['FLOUR', -2880, 'Ingredients'], ['CARDS 10/04', 6318.2, 'Sales'], ['BUTTER', -3412.75, 'Ingredients'], ['RENT', -6800, 'Rent'],
  ['PAYROLL 10/09', -11640, 'Payroll'], ['WHOLESALE 118', 3475, 'Sales'], ['TILL 10/10', 4388.75, 'Sales'], ['EGGS', -1926, 'Ingredients'], ['CARDS 10/11', 6904.1, 'Sales'], ['WHOLESALE 121', 3610, 'Sales'],
  ['TILL 10/17', 4051, 'Sales'], ['LOAN', -2900, 'Loan'], ['CARDS 10/18', 6422.65, 'Sales'], ['FLOUR', -2880, 'Ingredients'], ['WHOLESALE 126', 3540, 'Sales'],
  ['PAYROLL 10/23', -11960, 'Payroll'], ['TILL 10/24', 4375.25, 'Sales'], ['BUTTER', -3286.4, 'Ingredients'], ['CARDS 10/25', 6790.8, 'Sales'], ['SUGAR + YEAST', -1464.3, 'Ingredients'],
  ['MILK + CREAM', -2050.55, 'Ingredients'], ['CARDS 10/31', 7311.75, 'Sales'], ['SALES TAX', -3700, 'Sales tax'],
];
const cents = (v) => Math.round(v * 100);
export const GROUPS = ['Sales', 'Ingredients', 'Payroll', 'Rent', 'Loan', 'Sales tax'].map((g) => [g, ENTRIES.filter((e) => e[2] === g).reduce((a, e) => a + cents(e[1]), 0) / 100]);
export const CLOSING = ENTRIES.reduce((a, e) => a + cents(e[1]), cents(OPENING)) / 100;
export const money = (v) => num(Math.abs(v), { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Lay the lines out down the paper. Units: paper width = 330.
export function layout() {
  const AL = { FLOUR: 'MIELL', BUTTER: 'GJALPË', RENT: 'QIRA', EGGS: 'VEZË', LOAN: 'HUA', 'SUGAR + YEAST': 'SHEQER+MAJA', 'MILK + CREAM': 'QUMËSHT+AJKË', 'SALES TAX': 'TATIM SHITJE', OPENING: 'HAPJA', CLOSING: 'MBYLLJA', BAL: 'GJENDJA' };
  const w = (s) => (!sq ? s : AL[s] ?? s.replace(/(\d\d)\/(\d\d)/, '$2/$1').replace('TILL', 'ARKA').replace('CARDS', 'KARTA').replace('PAYROLL', 'PAGA').replace('WHOLESALE', 'SHUMICË'));
  const L = []; let y = 40, run = cents(OPENING); L.push({ y, a: w('OPENING'), b: money(OPENING) + ' *', bold: 1, v: OPENING }); y += 34;
  ENTRIES.forEach((e, i) => { run += cents(e[1]); L.push({ y, a: w(e[0]), b: money(e[1]) + (e[1] < 0 ? ' -' : ' +'), red: e[1] < 0, v: e[1] }); y += 31; if (i === 5 || i === 11 || i === 17 || i === 23) { L.push({ y: y + 10, a: w(i === 23 ? 'CLOSING' : 'BAL'), b: money(run / 100) + ' *', bold: 1, rule: 1, v: run / 100 }); y += 50; } });
  return { lines: L, last: y - 40, length: y + 190 };
}
