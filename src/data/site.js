// All site copy lives here. Edit freely — the layout adapts.
// Facts follow the LinkedIn profile (education and focus only). Nothing here
// claims clients, projects or results that cannot be shown.

export const site = {
  name: 'Benard Marashi',
  firstName: 'Benard',
  lastName: 'Marashi',
  role: 'AI Engineering & Digital Transformation',
  location: 'Vienna · Austria',
  email: 'dev@benardmarashi.com',
  url: 'https://benardmarashi.com',
  description:
    'Benard Marashi, Vienna. AI engineering, process intelligence and digital transformation. MSc Business Informatics, FH Technikum Wien.',

  // The prologue: a temple taken apart to find the one stone that fails.
  intro: {
    opening: 'Locate your weakness.', // parked: the opening frame is switched off for now
    statements: ['I detect.', 'I optimize.', 'I transform.'],
    motto: 'Deconstruct to transform.',
    stillAlt: 'A white marble Roman temple with Corinthian columns on a stepped podium.',
  },

  // The sections after the prologue, in reading order.
  // `wall` and `ink` set each section's colours: every room is the same royal red.
  rooms: [
    // The temple prologue is switched off; the page opens on room I.
    // { id: 'top', numeral: '', name: 'Prologue', wall: '#4a1512', ink: '#f1e9dc' },
    { id: 'philosophy', numeral: 'I', name: 'Philosophy', wall: '#4a1512', ink: '#f1e9dc' },
    { id: 'services', numeral: 'II', name: 'What I do', wall: '#4a1512', ink: '#f1e9dc' },
    { id: 'foundations', numeral: 'III', name: 'Foundations', wall: '#4a1512', ink: '#f1e9dc' },
    { id: 'contact', numeral: 'IV', name: 'Contact', wall: '#4a1512', ink: '#f1e9dc' },
  ],

  philosophy: {
    heading: 'Understand before transforming.',
    text: 'An organisation is like a game of chess. Every system, process and team is a piece, and no piece moves without affecting the others. The real weakness is rarely the piece under attack; it is the square nobody is watching. So I read the whole board first, find the move that actually matters, and only then make it.',
    method: [
      { title: 'Detect', text: 'Map how the work really flows, from data rather than assumptions, until the hidden inefficiency shows.' },
      { title: 'Optimize', text: 'Fix the component that matters: simplify the process, connect the systems, automate the repetitive.' },
      { title: 'Transform', text: 'Rebuild together with the people who run it, so the change still holds when the project ends.' },
    ],
  },

  services: {
    heading: 'Four disciplines, one strategy.',
    items: [
      {
        inv: 'Inv. BM 005',
        title: 'Process Intelligence',
        text: 'Reading the traces that business systems leave behind to see how processes actually run: where they wait, where they loop, where they break.',
      },
      {
        inv: 'Inv. BM 006',
        title: 'AI Integration',
        text: 'Turning large language models into dependable tools: answers grounded in an organisation’s own data, in systems that can be measured and trusted.',
      },
      {
        inv: 'Inv. BM 007',
        title: 'Workflow Automation',
        text: 'Connecting business systems so that data flows between them, and handing the repetitive steps to software.',
      },
      {
        inv: 'Inv. BM 008',
        title: 'Digital Transformation',
        text: 'Understanding how an organisation actually works, writing down what it needs, and steering the change through.',
      },
    ],
  },

  // Website designs. These are concepts for fictional companies and are labelled as such;
  // each is a working page in src/concepts/<id>, shown at /portfolio/<id>.
  portfolio: {
    heading: 'A website for every trade.',
    text: 'Fourteen concept designs, each for a different kind of business. The companies are fictional; the designs show how I would approach yours. Open one to walk through it.',
    label: 'Concept design for',
    items: [
      { id: 'dental', trade: 'Dental practice', name: 'Pellam Row Dental' },
      { id: 'law', trade: 'Law firm', name: 'Kestrow Dunmire' },
      { id: 'realestate', trade: 'Real estate', name: 'Dunmarrow Realty and Management' },
      { id: 'manufacturing', trade: 'Manufacturing', name: 'Varnum Creek Machine Co.' },
      { id: 'clinic', trade: 'Medical clinic', name: 'Wrenhollow Primary Care' },
      { id: 'construction', trade: 'Construction', name: 'Ostrander Pike' },
      { id: 'accounting', trade: 'Accounting', name: 'Tuppenworth' },
      { id: 'logistics', trade: 'Logistics', name: 'Loudermile Freight and Warehouse' },
      { id: 'insurance', trade: 'Insurance', name: 'Quarrow Insurance Agency' },
      { id: 'hvac', trade: 'Heating, cooling and plumbing', name: 'Pilot & Main' },
      { id: 'tower', trade: 'Residential tower', name: 'The Quillon' },
      { id: 'bakery', trade: 'Bakery', name: 'First Shift Bakery' },
      { id: 'books', trade: 'Bookshop', name: 'Pennifold Books' },
      { id: 'ship', trade: 'Residence ship', name: 'Ellisande' },
    ],
  },

  foundations: {
    heading: 'Foundations',
    // Education, newest first (from LinkedIn).
    items: [
      { inv: 'Inv. BM 002', title: 'Master of Science, Business Informatics', school: 'FH Technikum Wien', years: '2025 – 2027' },
      { inv: 'Inv. BM 003', title: 'Bachelor of Science, Computer Science', school: 'FH Technikum Wien', years: '2022 – 2025' },
      { inv: 'Inv. BM 004', title: 'HTL Matura, Computer Science', school: 'ÖAS Shkodra HTL Peter Mahringer', years: '2014 – 2020' },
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
