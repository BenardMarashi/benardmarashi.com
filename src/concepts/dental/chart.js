import { sq, t as tt } from '../lang.js';
// What the chart says about each tooth, by its number.
const N = sq ? ['Dhëmballa e tretë', 'Dhëmballa e dytë', 'Dhëmballa e parë', 'Paradhëmballa e dytë', 'Paradhëmballa e parë', 'Dhëmbi i syrit', 'Prerësi anësor', 'Prerësi qendror'] : ['Third molar', 'Second molar', 'First molar', 'Second premolar', 'First premolar', 'Canine', 'Lateral incisor', 'Central incisor'];
const fine = [[tt('What it needs', 'I nevojitet'), tt('Nothing', 'Asgjë')], [tt('Look again', 'Check-up tjetër'), tt('In 6 months', 'Pas 6 muajsh')]];
const T = sq ? {
  1: ['Dhëmbi 1 arrihet me vështirësi', 'Dhëmballa e pjekurisë ka dalë drejt. Fërkojeni nga pas me gojën gjysmë të mbyllur.', fine],
  2: ['Dhëmbi 2 është i shëndetshëm', 'Pa prishje dhe pa punime të vjetra. Mishi përreth është i fortë.', fine],
  3: ['Dhëmbi 3 ka brazda të thella', 'Ende s’ka filluar gjë, por aty mbetet ushqim. Një silant do t’i mbyllte.', [['Silant, dhjetë minuta', '$48'], ['Mbushje, nëse prishet', '$210']]],
  4: ['Dhëmbi 4 është i shëndetshëm', 'Radiografia tregon skaje të pastra në të dyja anët.', fine],
  5: ['Dhëmbi 5 është i shëndetshëm', 'Pak i konsumuar nga ana e faqes. Normale për moshën tuaj.', fine],
  6: ['Dhëmbi 6 është pak i konsumuar', 'Maja është më e rrafshët se te dhëmbi 11. Zakonisht do të thotë kërcëllim natën.', [['Mbrojtëse nate', '$390'], ['Nëse presim', 'Konsumohet më shumë']]],
  7: ['Dhëmbi 7 është i shëndetshëm', 'Pak i rrotulluar, gjë që nuk bën dëm. Pastrojeni me fill nga të dyja anët.', fine],
  8: ['Dhëmbi 8 është i shëndetshëm', 'Pa të çara, pa njolla nën sipërfaqe.', fine],
  9: ['Dhëmbi 9 është i shëndetshëm', 'Është në një lartësi me dhëmbin 8, ndaj kafshimi përpara është i njëtrajtshëm.', fine],
  10: ['Dhëmbi 10 është i shëndetshëm', 'Herën e kaluar mishi këtu gjakosi pak. Sot jo.', fine],
  11: ['Dhëmbi 11 është i shëndetshëm', 'Majë e mprehtë, rrënjë e gjatë, asgjë për të bërë.', fine],
  12: ['Dhëmbi 12 është i shëndetshëm', 'Radiografia tregon skaje të pastra në të dyja anët.', fine],
  13: ['Dhëmbi 13 duhet ndjekur', 'Një hije e lehtë aty ku prek dhëmbin 14. E shohim sërish pasi të mbushet 14-a.', [['I nevojitet', 'Fill çdo ditë'], ['Check-up tjetër', 'Pas 6 muajsh']]],
  14: ['Dhëmbi 14 ka një karies të vogël', 'Është në brazdën me të cilën përtypni. Nuk e ka arritur nervin, ndaj mjafton një mbushje.', [['Mbushje, një vizitë', '$210'], ['Nëse arrin nervin', '$1 480']]],
  15: ['Dhëmbi 15 është i shëndetshëm', 'Ka ende smalt të trashë. Mishi përreth është i fortë.', fine],
  16: ['Dhëmbi 16 është i shëndetshëm', 'Dhëmballa e pjekurisë ka vend, ndaj s’ka arsye të hiqet.', fine],
} : {
  1: ['Tooth 1 is hard to reach', 'Your wisdom tooth came in straight. Brush its back edge with your mouth half closed.', fine],
  2: ['Tooth 2 is healthy', 'No decay and no old work. The gum around it is firm.', fine],
  3: ['Tooth 3 has deep grooves', 'Nothing has started, but food sits here. A sealant would close them off.', [['Sealant, ten minutes', '$48'], ['Filling if it decays', '$210']]],
  4: ['Tooth 4 is healthy', 'The X-ray shows clean edges on both sides.', fine],
  5: ['Tooth 5 is healthy', 'A little wear on the cheek side. Normal for your age.', fine],
  6: ['Tooth 6 is a bit worn', 'The tip is flatter than on tooth 11. That usually means grinding at night.', [['Night guard', '$390'], ['If we wait', 'More wear']]],
  7: ['Tooth 7 is healthy', 'Slightly turned, which does no harm. Floss it from both sides.', fine],
  8: ['Tooth 8 is healthy', 'No chips, no staining under the surface.', fine],
  9: ['Tooth 9 is healthy', 'It matches tooth 8 for height, so your bite is even in front.', fine],
  10: ['Tooth 10 is healthy', 'The gum here bled a little last time. Today it didn’t.', fine],
  11: ['Tooth 11 is healthy', 'Good sharp tip, long root, nothing to do.', fine],
  12: ['Tooth 12 is healthy', 'The X-ray shows clean edges on both sides.', fine],
  13: ['Tooth 13 is one to watch', 'A faint shadow where it touches tooth 14. We’ll look again once 14 is filled.', [['What it needs', 'Floss daily'], ['Look again', 'In 6 months']]],
  14: ['Tooth 14 has a small cavity', 'It sits in the groove you chew on. It hasn’t reached the nerve, so a filling will do.', [['Filling, one visit', '$210'], ['If it reaches the nerve', '$1,480']]],
  15: ['Tooth 15 is healthy', 'Good depth of enamel left. The gum around it is firm.', fine],
  16: ['Tooth 16 is healthy', 'Your wisdom tooth has room, so there’s no reason to take it out.', fine],
};
export const chart = Object.fromEntries(Object.entries(T).map(([n, [title, text, rows]]) => [n, { title, text, rows, name: sq ? `${N[n < 9 ? n - 1 : 16 - n]}, lart ${n < 9 ? 'djathtas' : 'majtas'}` : `Upper ${n < 9 ? 'right' : 'left'} ${N[n < 9 ? n - 1 : 16 - n].toLowerCase()}` }]));
