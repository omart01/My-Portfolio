// ─────────────────────────────────────────────────────────────
//  SITE CONTENT: edit this file to change the words on the page.
//  Every value marked TODO is a placeholder.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: 'Omar Khaled',
  initials: 'OK',
  cardQuote: { text: 'Design is so simple. That’s why it’s so complicated.', author: 'Paul Rand' }, // back of the lanyard card
  handle: '@Cyshield', // printed top-right on the lanyard card
  cardRole: 'Product Designer', // printed top-left on the lanyard card
  role: 'Product Designer',
  location: 'Your City', // TODO
  email: 'hello@example.com', // TODO
  url: 'yourname.com', // TODO: printed on the back of the card
  available: 'Available for new ideas',

  // Hero (sketch: 1 headline, 2 subtitle, 3 stats, 4 lanyard)
  intro: '', // optional small line above the headline
  headline: 'Designing digital experiences that matter.',
  // Body copy on the right of the headline (leave empty to hide)
  subtitle:
    'I’m Omar Khaled, a Product Designer turning complex ideas into intuitive digital experiences through thoughtful design, user-centered thinking, and technology.',
  stats: [
    { value: 4, suffix: '+', label: 'Years experience' },
    { value: 13, suffix: '+', label: 'Projects' },
    { value: 6, suffix: '+', label: 'Companies' }
  ],

  clients: ['Client One', 'Client Two', 'Client Three', 'Client Four', 'Client Five', 'Client Six'], // TODO

  about: {
    lead: "I'm a visual designer turning ideas into identities, campaigns and motion that people remember.",
    body: 'Short story: how you started, what you care about, and how you work with clients. Keep it to 3–4 sentences, written in first person.', // TODO
    tools: ['Illustrator', 'Photoshop', 'After Effects', 'Figma', 'Cinema 4D', 'Premiere Pro']
  },

  services: [
    { title: 'Brand identity', text: 'Logos, visual systems, typography and guidelines that scale.' },
    { title: 'Motion & video', text: 'Animated logos, social content, product films and edits.' },
    { title: 'Campaign visuals', text: 'Key visuals, social assets and ad creative that convert.' },
    { title: 'Creative direction', text: 'Concept, art direction and shoot planning end to end.' }
  ],

  process: [
    { title: 'Discover', text: 'Call, brief, goals and references.' },
    { title: 'Concept', text: '2–3 directions with moodboards.' },
    { title: 'Design', text: 'Refine the chosen route with feedback rounds.' },
    { title: 'Deliver', text: 'Final files, guidelines and handoff.' }
  ],

  // TODO: real quotes from past clients (leave empty [] to hide the section)
  testimonials: [
    { quote: 'A short, specific quote about the result you delivered and what it was like to work with you.', name: 'Client Name', role: 'Role, Company' },
    { quote: 'Another quote. Specific outcomes beat generic praise — numbers if you have them.', name: 'Client Name', role: 'Role, Company' }
  ],

  formspreeId: 'YOUR_FORM_ID', // TODO: from https://formspree.io

  socials: [
    // TODO
    { label: 'Behance', href: 'https://www.behance.net/' },
    { label: 'Dribbble', href: 'https://dribbble.com/' },
    { label: 'Instagram', href: 'https://www.instagram.com/' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/' }
  ]
};
