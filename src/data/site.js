// ─────────────────────────────────────────────────────────────
//  SITE CONTENT: edit this file to change the words on the page.
//  Every value marked TODO is a placeholder.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: 'Your Name', // TODO
  initials: 'YN', // TODO: printed on the card, card back and strap
  handle: '@yourhandle', // TODO: printed top-right on the lanyard card
  role: 'Visual Designer',
  location: 'Your City', // TODO
  email: 'hello@example.com', // TODO
  url: 'yourname.com', // TODO: printed on the back of the card
  available: 'Available for new projects',

  // Hero (sketch: 1 headline, 2 subtitle, 3 stats, 4 lanyard)
  headline: ['Visuals that make', 'brands impossible', 'to ignore.'],
  subtitle:
    'Visual designer & creative director crafting brand identities, motion and campaign visuals for ambitious teams.',
  stats: [
    // TODO: replace with your real numbers
    { value: 5, suffix: '+', label: 'Years experience' },
    { value: 80, suffix: '+', label: 'Projects delivered' },
    { value: 40, suffix: '+', label: 'Happy clients' }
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
