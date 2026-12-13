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
    { id: 'work', numeral: 'III', name: 'Selected work', wall: '#4a1512', ink: '#f1e9dc' },
    { id: 'contact', numeral: 'IV', name: 'Contact', wall: '#4a1512', ink: '#f1e9dc' },
  ],

  philosophy: {
    heading: 'Understand before transforming.',
    text: 'An organisation is built like a temple. Systems carry the load, processes are the stones, and the weak point is rarely the one on display. So I take the structure apart first, find the component that actually fails, and only then decide what to rebuild.',
    method: [
      { title: 'Detect', text: 'Map how the work really flows, from data rather than assumptions, until the hidden inefficiency shows.' },
      { title: 'Optimize', text: 'Fix the component that matters: simplify the process, connect the systems, automate the repetitive.' },
      { title: 'Transform', text: 'Rebuild together with the people who run it, so the change still holds when the project ends.' },
    ],
    // Education, newest first (from LinkedIn).
    foundationsHeading: 'Foundations',
    foundations: [
      { inv: 'Inv. BM 002', title: 'Master of Science, Business Informatics', school: 'FH Technikum Wien', years: '2025 – 2027' },
      { inv: 'Inv. BM 003', title: 'Bachelor of Science, Computer Science', school: 'FH Technikum Wien', years: '2022 – 2025' },
      { inv: 'Inv. BM 004', title: 'HTL Matura, Computer Science', school: 'ÖAS Shkodra HTL Peter Mahringer', years: '2014 – 2020' },
    ],
  },

  services: {
    heading: 'Four disciplines, one structure.',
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

  // No case studies are published yet; this section says so plainly.
  work: {
    heading: 'Selected work',
    text: 'Case studies are being prepared for publication. Until they are ready, code and experiments are open on GitHub.',
    link: { label: 'View GitHub', href: 'https://github.com/BenardMarashi' },
    inv: 'Inv. BM 009',
    status: 'In preparation',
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
