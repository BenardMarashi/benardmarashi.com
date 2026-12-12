// All site copy lives here. Edit freely — the layout adapts.
// Facts follow the LinkedIn profile (education and skills only).
// Skills: all 36 listed on LinkedIn (checked 12 Dec 2026), each placed in exactly one collection.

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
    { id: 'works', numeral: 'II', name: 'Focus', wall: '#14213a', ink: '#e9e6df' },
    { id: 'craft', numeral: 'III', name: 'Skills', wall: '#a87c35', ink: '#1d160c' },
    { id: 'contact', numeral: 'IV', name: 'Contact', wall: '#e4ddd0', ink: '#1d1915' },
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
        medium: 'System integration, IT business strategy, JSON',
      },
      {
        inv: 'Inv. BM 003',
        title: 'Bachelor of Science, Computer Science',
        school: 'FH Technikum Wien',
        years: '2022 – 2025',
        medium: 'Software development, data science, Python',
      },
      {
        inv: 'Inv. BM 004',
        title: 'HTL Matura, Computer Science',
        school: 'ÖAS Shkodra HTL Peter Mahringer',
        years: '2014 – 2020',
        medium: 'C, HTML, Python, software development',
      },
    ],
  },

  // Room II: the three branches.
  focus: {
    heading: 'Three branches',
    branches: [
      {
        inv: 'Inv. BM 005',
        title: 'AI Engineering',
        medium: 'Retrieval-augmented generation, data science, Python',
        text: 'Turning large language models into dependable tools: retrieval-augmented generation, answers grounded in an organisation’s own data, and systems that can be measured and trusted.',
      },
      {
        inv: 'Inv. BM 006',
        title: 'Digital Transformation',
        medium: 'IT business strategy, requirements engineering, project management',
        text: 'Translating how an organisation actually works into software: understanding the process, writing the requirements, and steering the change through.',
      },
      {
        inv: 'Inv. BM 007',
        title: 'Business Informatics',
        medium: 'System integration, ERP, JSON and REST',
        text: 'The discipline of my master’s degree: connecting systems so data flows between them, and aligning IT with what the business needs.',
      },
    ],
  },

  // Room III: the skills, catalogued. Each collection is one museum label; every
  // field names what kind of thing its skills are. Items are lower case unless a
  // proper noun; the page capitalises the first item of each list. The first
  // three collections stand behind the three branches in Room II, the last three
  // under all of them.
  craft: {
    heading: 'Materials and techniques',
    intro: 'Thirty-six skills in six collections. The first three stand behind the branches in Room II; the other three support all of them.',
    collections: [
      {
        inv: 'Inv. BM 008',
        title: 'AI and Data',
        medium: 'Language models, retrieval and data analysis',
        fields: [
          { term: 'Disciplines', items: ['artificial intelligence', 'data science'] },
          { term: 'Techniques', items: ['retrieval-augmented generation (RAG)', 'prompt engineering'] },
          { term: 'Languages', items: ['Python', 'R'] },
        ],
      },
      {
        inv: 'Inv. BM 009',
        title: 'Strategy and Delivery',
        medium: 'Aligning IT with the business and seeing projects through',
        fields: [
          { term: 'Strategy', items: ['IT business strategy'] },
          { term: 'Analysis', items: ['requirements engineering'] },
          { term: 'Management', items: ['project management', 'agile project management'] },
          { term: 'Framework', items: ['Scrum'] },
        ],
      },
      {
        inv: 'Inv. BM 010',
        title: 'Enterprise Systems',
        medium: 'Business platforms and the interfaces that connect them',
        fields: [
          { term: 'ERP', items: ['ERP software', 'Odoo'] },
          { term: 'Commerce', items: ['Shopify'] },
          { term: 'Integration', items: ['system integration'] },
          { term: 'Interfaces', items: ['REST', 'JSON'] },
        ],
      },
      {
        inv: 'Inv. BM 011',
        title: 'Software Engineering',
        medium: 'Designing and building software, from database to browser',
        fields: [
          { term: 'Practice', items: ['software development', 'software architecture', 'full-stack development'] },
          { term: 'Languages', items: ['Java', 'JavaScript', 'C', 'HTML'] },
          { term: 'Back end', items: ['Spring Framework', 'Node.js'] },
          { term: 'Database', items: ['PostgreSQL'] },
          { term: 'Version control', items: ['Git'] },
        ],
      },
      {
        inv: 'Inv. BM 012',
        title: 'Cloud and Security',
        medium: 'Running systems in the cloud and testing their defences',
        fields: [
          { term: 'Cloud', items: ['cloud computing', 'Amazon Web Services (AWS)', 'Amazon EC2'] },
          { term: 'Containers', items: ['Docker'] },
          { term: 'Security', items: ['cybersecurity', 'penetration testing'] },
        ],
      },
      {
        inv: 'Inv. BM 013',
        title: 'Approach',
        medium: 'What every collection draws on',
        fields: [{ term: 'Strengths', items: ['analytical skills', 'problem solving'] }],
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
