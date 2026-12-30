// The passes in the work section, in order. The first three are real projects; the demos hold the place of the next ones.
// art: the pass itself, drawn from the app's icon (720 × 1044, in public/). icon: the app icon, for the books.
// Without them: mark, the name of a drawn shape (see MARKS in Work.jsx), on the card colour.
// strap, accent (the name in the headline), light: the two colours the light behind the page takes on.
export const projects = [
  { id: 'innokid', name: 'InnoKid', kind: 'Mobile app', art: 'work/innokid-pass.webp', icon: 'work/innokid.webp', href: '#', card: '#0a6cf5', ink: '#fff', strap: '#0b7dff', accent: '#4ea6ff', light: ['#22d3ee', '#0a6cff'] },
  { id: 'stllr', name: 'Stllr Network', kind: 'Landing page, mobile & platform', art: 'work/stllr-pass.webp', icon: 'work/stllr.webp', href: '#', card: '#0a1030', ink: '#fff', strap: '#5b35d6', accent: '#a98cff', light: ['#ff8a3d', '#7c3aed'] },
  { id: 'qanet', name: 'Qanet', kind: 'Mobile app', art: 'work/qanet-pass.webp', icon: 'work/qanet.webp', href: '#', card: '#03343a', ink: '#fff', strap: '#0c7f7c', accent: '#4fd8cc', light: ['#5eead4', '#0b8f94'] },
  { id: 'demo-1', name: 'Demo 1', kind: 'Placeholder', mark: 'burst', href: '#', card: '#cf5330', ink: '#fff', strap: '#ad4526', accent: '#ff8a63', light: ['#ffb26b', '#ef5a32'] },
  { id: 'demo-2', name: 'Demo 2', kind: 'Placeholder', mark: 'leaf', href: '#', card: '#4f8f0a', ink: '#fff', strap: '#3f7203', accent: '#a3dc3c', light: ['#d9f26b', '#5fae12'] },
  { id: 'demo-3', name: 'Demo 3', kind: 'Placeholder', mark: 'sun', href: '#', card: '#f2b50c', ink: '#17130a', strap: '#b87400', accent: '#ffcf3d', light: ['#ffe08a', '#e89a00'] },
  { id: 'demo-4', name: 'Demo 4', kind: 'Placeholder', mark: 'ring', href: '#', card: '#4347e8', ink: '#fff', strap: '#3a3fd6', accent: '#969aff', light: ['#8ec5ff', '#4a4ff0'] },
  { id: 'demo-5', name: 'Demo 5', kind: 'Placeholder', mark: 'steps', href: '#', card: '#e9d2a0', ink: '#1c160a', strap: '#c93a06', accent: '#f4d9a0', light: ['#ffd9a0', '#d9481a'] }
];

// The small books under the passes: the chapters of a case study
export const chapters = ['Brief', 'Research', 'User flows', 'Wireframes', 'UI design', 'Design system', 'Prototype', 'Handoff'];
