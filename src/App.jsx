import { useCallback, useRef, useState } from 'react';
import Desk from './components/Desk';
import Hero from './components/Hero';
import Experience from './components/Experience';
import Work from './components/Work';
import SideRays from './components/reactbits/SideRays';
import { RAYS } from './data/site';
import { startSmoothScroll } from './lib/motion';

startSmoothScroll();
history.scrollRestoration = 'manual'; // every visit starts at the desk

// The visitor finds Omar's desk, goes in through the Mac's screen, and lands on the hero.
export default function App() {
  const behind = useRef(null); // the hero, lying behind the Mac's screen
  const [settled, setSettled] = useState(false); // the desk is up, so the rest can be prepared without disturbing it
  const [arrived, setArrived] = useState(false);
  const settle = useCallback(() => setSettled(true), []);
  const arrive = useCallback(() => setArrived(true), []);

  return (
    <main id="main">
      {/* One fixed background behind every section */}
      <div className="page-bg" aria-hidden="true">
        <SideRays {...RAYS} />
      </div>
      <Desk next={behind} onReady={settle} onArrive={arrive} />
      <div className="behind" ref={behind}>
        <Hero prepare={settled || arrived} entered={arrived} />
      </div>
      <Experience />
      <Work />
    </main>
  );
}
