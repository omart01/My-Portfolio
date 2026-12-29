import { useCallback, useEffect, useState } from 'react';
import Hero from './components/Hero';
import Onboarding from './components/Onboarding';
import Experience from './components/Experience';
import Desk from './components/Desk';
import SideRays from './components/reactbits/SideRays';
import { lockScroll, startSmoothScroll } from './lib/motion';

startSmoothScroll();

export default function App() {
  const [phase, setPhase] = useState('onboarding'); // onboarding → leaving → done
  const [ready, setReady] = useState(false); // the hero's card is prepared, so nothing interrupts the writing

  const prepared = useCallback(() => setReady(true), []);
  const leave = useCallback(() => setPhase(p => (p === 'onboarding' ? 'leaving' : p)), []);
  const done = useCallback(() => setPhase('done'), []);

  // No scrolling until the hero has landed; the short delay lets a trackpad's leftover glide run out.
  useEffect(() => {
    const unlock = lockScroll();
    if (phase !== 'done') return undefined;
    const t = setTimeout(unlock, 500);
    return () => clearTimeout(t);
  }, [phase]);

  // Slow connection: don't keep the visitor waiting for the card
  useEffect(() => {
    const t = setTimeout(prepared, 1600);
    return () => clearTimeout(t);
  }, [prepared]);

  return (
    <main id="main">
      {/* One fixed background behind every section */}
      <div className="page-bg" aria-hidden="true">
        <SideRays rayColor1="#10b981" rayColor2="#6366f1" />
      </div>
      <Hero entered={phase !== 'onboarding'} onReady={prepared} />
      {phase === 'done' && <Experience />}
      {phase === 'done' && <Desk />}
      {phase !== 'done' && <Onboarding ready={ready} leaving={phase === 'leaving'} onWritten={leave} onDone={done} />}
    </main>
  );
}
