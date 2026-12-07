import Hero from './components/Hero';
import { startSmoothScroll } from './lib/motion';

startSmoothScroll();

export default function App() {
  return (
    <main id="main">
      <Hero />
    </main>
  );
}
