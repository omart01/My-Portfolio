// Career stages for the "How I got here." section, oldest first.
// paper: which kind of paper the stage is pinned as. more: shown when the paper is opened (leave empty for none).
export const jobs = [
  {
    id: 'bayanatz', paper: 'note',
    company: 'Bayanatz', title: 'UI/UX Designer', type: 'Internship',
    dates: 'Jun – Sep 2023', length: '4 mos', place: 'Cairo, Egypt · Remote',
    line: 'I took a digital transformation product from mobile to tablet.',
    more: [
      'Wireframed and prototyped websites and tablet screens in Figma.',
      'Helped build a school management system.',
      'Made a design system, with a component for each element.'
    ]
  },
  {
    id: 'alyafour', paper: 'grid',
    company: 'Al Yafour Construction', title: 'UI/UX Designer', type: 'Freelance',
    dates: 'Apr – Jun 2024', length: '3 mos', place: 'UAE · Remote',
    line: 'I designed the company’s official website.',
    more: [
      'Researched who visits the site and what they need from it.',
      'Used wireframes and prototypes to test ideas early.',
      'Kept the navigation simple and easy to follow.'
    ]
  },
  {
    id: 'stllr', paper: 'sheet',
    company: 'Stllr Network', title: 'Mid Product Designer', type: 'Full-time',
    dates: 'Aug 2024 – Oct 2026', length: '2 yrs 3 mos', place: 'Saudi Arabia · Remote',
    icon: 'work/stllr.webp',
    stat: ['200+', 'screens designed'],
    line: 'I designed the platform where brands and creators make video campaigns together.',
    more: [
      'AI features: script and brief generation, and Stllr Remix, which turns one video into many versions.',
      'The core flows: onboarding, creator discovery and matching, campaigns, video delivery, credits and checkout.',
      'Stage, where brands manage campaigns, and Backstage, where the team monitors its AI agents.',
      'The design system: components, variables, tokens and documentation, built with engineering.',
      'The marketing website redesign in Webflow, using PostHog, Hotjar and Google Analytics to find what to fix.'
    ]
  },
  {
    id: 'innovera', paper: 'index',
    company: 'innovera', title: 'UI/UX Designer', type: 'Part-time',
    dates: 'Sep – Oct 2026', length: '2 mos', place: 'Cairo, Egypt · Hybrid',
    line: 'I designed a learning platform for children, their parents and their instructors.',
    more: [
      'Instructor dashboards for courses, student activity and learning content.',
      'Parent and child journeys: finding a course, enrolling, paying and following progress.',
      'Lessons, quizzes and assignments that children can move through on their own.',
      'Messages between parents and instructors, and notifications for what matters.',
      'Reusable components that keep the platform consistent.'
    ]
  },
  {
    id: 'cyshield', paper: 'card', current: true,
    company: 'Cyshield', title: 'UI/UX Designer II', type: 'Full-time',
    dates: 'Nov 2026 – Now', place: 'Cairo, Egypt · Hybrid',
    line: 'This is where I work today.',
    more: []
  }
];
