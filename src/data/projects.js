/*
  YOUR PROJECTS: edit this list to update the Work section.

    title     Project name
    client    Client or "Personal project"
    year      Year
    category  Filter name (filters are built from these automatically)
    cover     Thumbnail in /public/work (4:3, ~1600px wide, WebP under 300 KB)
    images    Extra images shown when the project opens (optional)
    video     YouTube/Vimeo embed URL or an .mp4 path in /public (optional)
    summary   1–2 sentences: the problem, what you did, the result
    tags      Skills / deliverables
    link      Behance case study or live site (optional)
    featured  true = wide tile

  Aim for 6–9 of your strongest projects.
*/
const cover = `${import.meta.env.BASE_URL}work/placeholder.svg`;

export const projects = [
  { title: 'Project One', client: 'Client name', year: 2026, category: 'Branding', cover, summary: 'What the client needed, what you made, and the result.', tags: ['Logo', 'Visual identity', 'Guidelines'], featured: true },
  { title: 'Project Two', client: 'Client name', year: 2026, category: 'Motion', cover, summary: 'Short description of the motion piece and where it ran.', tags: ['After Effects', 'Animation'] },
  { title: 'Project Three', client: 'Client name', year: 2025, category: 'Campaign', cover, summary: 'Key visual and social rollout for a product launch.', tags: ['Key visual', 'Social'] },
  { title: 'Project Four', client: 'Personal project', year: 2025, category: 'Branding', cover, summary: 'A self-initiated project that shows the work you want more of.', tags: ['Concept', 'Typography'] },
  { title: 'Project Five', client: 'Client name', year: 2025, category: 'Motion', cover, summary: 'Animated logo and social templates.', tags: ['Logo animation', 'Templates'], featured: true },
  { title: 'Project Six', client: 'Client name', year: 2024, category: 'Campaign', cover, summary: 'Print and digital campaign across 12 placements.', tags: ['Print', 'Digital ads'] }
];
