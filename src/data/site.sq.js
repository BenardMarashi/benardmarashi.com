// Tekstet shqip të faqes. Tech and business words Albanians say in English stay in English: developer, website, software, design, AI, workflow. Same shape as site.js; anything left out falls back to the English.
import { site as en } from './site.js';
const names = { philosophy: 'Filozofia', services: 'Çfarë bëj', foundations: 'Formimi', contact: 'Kontakti' };
const trades = {
  dental: 'Klinikë dentare', law: 'Studio ligjore', realestate: 'Pasuri të paluajtshme', manufacturing: 'Prodhim industrial', clinic: 'Klinikë mjekësore',
  construction: 'Ndërtim', accounting: 'Kontabilitet', logistics: 'Logjistikë', insurance: 'Sigurime', hvac: 'Ngrohje, ftohje dhe hidraulikë',
  tower: 'Kullë banimi', bakery: 'Furrë buke', books: 'Librari', ship: 'Anije rezidenciale',
};
const services = [
  ['Process Intelligence', 'Lexoj gjurmët që lënë sistemet e biznesit për të parë si ecin proceset në të vërtetë: ku presin, ku përsëriten, ku prishen.'],
  ['AI Integration', 'I kthej modelet LLM në mjete të besueshme: përgjigje të mbështetura te të dhënat e vetë organizatës, në sisteme që mund të maten dhe t’u besohet.'],
  ['Workflow Automation', 'I lidh sistemet e biznesit që të dhënat të kalojnë mes tyre dhe ia lë software-it hapat që përsëriten.'],
  ['Digital Transformation', 'Kuptoj si punon vërtet një organizatë, shkruaj çfarë i duhet dhe e drejtoj ndryshimin deri në fund.'],
];

export const site = {
  ...en,
  location: 'Vjenë · Austri',
  description: 'Benard Marashi, Vjenë. AI Engineering, Process Intelligence dhe Digital Transformation. MSc Business Informatics, FH Technikum Wien.',
  rooms: en.rooms.map((r) => ({ ...r, name: names[r.id] ?? r.name })),
  philosophy: {
    heading: 'Kupto para se të transformosh.',
    text: 'Një organizatë është si një lojë shahu. Çdo sistem, proces dhe ekip është një figurë, dhe asnjë figurë nuk lëviz pa ndikuar te të tjerat. Dobësia e vërtetë rrallë është figura nën sulm; është kutia që askush nuk po e vëzhgon. Ndaj lexoj së pari gjithë fushën, gjej lëvizjen që ka vërtet rëndësi dhe vetëm atëherë e bëj.',
    method: [
      { title: 'Zbuloj', text: 'Ndjek si ecën puna në të vërtetë, nga të dhënat dhe jo nga hamendësimet, derisa të dalë humbja e fshehur.' },
      { title: 'Përmirësoj', text: 'Rregulloj pjesën që ka rëndësi: thjeshtoj procesin, lidh sistemet, automatizoj atë që përsëritet.' },
      { title: 'Transformoj', text: 'E rindërtoj bashkë me njerëzit që e bëjnë punën, që ndryshimi të mbajë edhe pasi mbaron projekti.' },
    ],
  },
  services: {
    heading: 'Katër fusha, një strategji.',
    items: en.services.items.map((s, i) => ({ ...s, title: services[i][0], text: services[i][1] })),
  },
  portfolio: {
    ...en.portfolio,
    heading: 'Një website për çdo biznes.',
    text: 'Katërmbëdhjetë website koncept, secili për një lloj tjetër biznesi. Kompanitë janë të trilluara; design-et tregojnë si do ta ndërtoja website-in tuaj. Hapni një dhe shëtisni nëpër të.',
    label: 'Website koncept për',
    items: en.portfolio.items.map((c) => ({ ...c, trade: trades[c.id] ?? c.trade })),
  },
  foundations: { heading: 'Formimi', items: en.foundations.items },
  contact: { heading: 'Porosi dhe letërkëmbim', text: 'Për bashkëpunime, mundësi pune ose një bisedë për AI dhe Digital Transformation, më shkruani.' },
};
