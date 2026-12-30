// The notebook on the desk: what is written on its pages. Edit the words here.
import { jobs } from './experience';

export const cover = { title: 'About me', name: 'Omar Khaled' };
export const belongs = ['This notebook belongs to', 'Omar Khaled'];

// Pages in reading order. Left and right pages alternate, starting with a right-hand page.
export const pages = [
  { kind: 'title', title: 'About me', text: ['Omar Khaled', 'Product designer in Cairo'], note: 'come on in' },
  {
    title: 'Where I am now',
    text: ['I’m a product designer at Cyshield, in Cairo. I joined in November 2026.', 'I design mobile apps, dashboards and websites.'],
    note: 'yes, this is my desk'
  },
  { title: 'How I got here', path: [...jobs].reverse().map(j => [j.company, j.dates]) },
  {
    title: 'What I’ve designed',
    stats: [['276', 'screens for a learning platform, at innovera'], ['200+', 'screens for brands and creators, at Stllr Network'], ['4+', 'years of doing this']]
  },
  {
    title: 'What I look after',
    text: ['The flows people go through every day: onboarding, discovery, checkout.', 'The design system behind them: components, variables, tokens.', 'What the numbers say after launch, so I know what to fix.'],
    note: 'and then again'
  },
  { kind: 'sketch', title: 'InnoKid, first draft', text: ['One clear action.', 'Big and easy to tap.', 'Show the next step.'] },
  { kind: 'sketch', title: 'Home and detail screens', text: ['Two wireframes: a home screen with four choices, and a detail screen with one button.'] },
  {
    title: 'That’s me so far',
    text: ['Put the notebook back and look around. The lamp works, and Bemo likes company.', 'The rest is behind the Mac’s screen.'],
    note: 'thanks for reading'
  }
];
