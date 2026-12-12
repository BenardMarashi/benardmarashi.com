// All site copy lives here. Edit freely — the layout adapts.
// Facts follow the LinkedIn profile (education and skills only).
// Every fact appears once: degrees in Room I, branches and their skills in Room II.

export const site = {
  name: 'Benard Marashi',
  firstName: 'Benard',
  lastName: 'Marashi',
  role: 'AI Engineering and Digital Transformation',
  location: 'Vienna',
  email: 'dev@benardmarashi.com',
  url: 'https://benardmarashi.com',
  description:
    'Benard Marashi, Vienna. AI engineering, digital transformation and business informatics. MSc Business Informatics, FH Technikum Wien.',

  // The museum label beside the bust in the entrance.
  portrait: {
    title: 'Portrait of the engineer',
    year: '2026',
    medium: 'Marble, gold leaf, WebGL',
    note: 'Generated from photographs of the sitter and carved in Blender.',
    hintPointer: 'Move across the marble to uncover the gold.',
    hintTouch: 'Touch the marble to uncover the gold.',
    inv: 'Inv. BM 001',
  },

  // The rooms of the gallery, in walking order. `wall` and `ink` set the room's colours.
  rooms: [
    { id: 'top', numeral: '', name: 'Entrance', wall: '#4b1713', ink: '#f1e9dc' },
    { id: 'about', numeral: 'I', name: 'Education', wall: '#16302a', ink: '#ece7da' },
    { id: 'works', numeral: 'II', name: 'Expertise', wall: '#14213a', ink: '#e9e6df' },
    { id: 'contact', numeral: 'III', name: 'Contact', wall: '#e4ddd0', ink: '#1d1915' },
  ],

  // Room I: education, newest first (from LinkedIn).
  education: {
    heading: 'Grounded in computer science.',
    intro: 'From an HTL in Shkodra to a master’s degree in Vienna.',
    entries: [
      {
        inv: 'Inv. BM 002',
        title: 'Master of Science, Business Informatics',
        school: 'FH Technikum Wien',
        years: '2025 – 2027',
      },
      {
        inv: 'Inv. BM 003',
        title: 'Bachelor of Science, Computer Science',
        school: 'FH Technikum Wien',
        years: '2022 – 2025',
      },
      {
        inv: 'Inv. BM 004',
        title: 'HTL Matura, Computer Science',
        school: 'ÖAS Shkodra HTL Peter Mahringer',
        years: '2014 – 2020',
      },
    ],
  },

  // Room II: the three branches. Each skill is listed once, under the branch it serves.
  focus: {
    heading: 'Three branches',
    branches: [
      {
        inv: 'Inv. BM 005',
        title: 'AI Engineering',
        text: 'Turning large language models into dependable tools: answers grounded in an organisation’s own data, in systems that can be measured and trusted.',
        skills: ['Retrieval-augmented generation', 'Prompt engineering', 'Data science', 'Python'],
      },
      {
        inv: 'Inv. BM 006',
        title: 'Digital Transformation',
        text: 'Understanding how an organisation actually works, writing down what it needs, and steering the change through.',
        skills: ['IT business strategy', 'Requirements engineering', 'Agile project management', 'Scrum'],
      },
      {
        inv: 'Inv. BM 007',
        title: 'Business Informatics',
        text: 'The discipline of my master’s degree: connecting business systems so that data flows between them.',
        skills: ['ERP systems (Odoo)', 'System integration', 'REST APIs', 'PostgreSQL'],
      },
    ],
  },

  contact: {
    heading: 'Commissions and correspondence',
    text: 'For collaborations, opportunities or a conversation about AI and digital transformation, write to me.',
  },

  links: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/benardmarashi/' },
    { label: 'GitHub', href: 'https://github.com/BenardMarashi' },
    { label: 'Email', href: 'mailto:dev@benardmarashi.com' },
  ],
};
