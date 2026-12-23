// What the chart says about each tooth, by its number.
const N = ['Third molar', 'Second molar', 'First molar', 'Second premolar', 'First premolar', 'Canine', 'Lateral incisor', 'Central incisor'];
const fine = [['What it needs', 'Nothing'], ['Look again', 'In 6 months']];
const T = {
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
export const chart = Object.fromEntries(Object.entries(T).map(([n, [title, text, rows]]) => [n, { title, text, rows, name: `Upper ${n < 9 ? 'right' : 'left'} ${N[n < 9 ? n - 1 : 16 - n].toLowerCase()}` }]));
