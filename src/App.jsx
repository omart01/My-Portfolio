import { useCallback, useState } from 'react';
import Hero from './components/Hero';
import Onboarding from './components/Onboarding';
// import Work from './components/Work'; // Selected Works is hidden for now: restore this line and <Work /> below
import Experience from './components/Experience';
import SideRays from './components/reactbits/SideRays';
import { startSmoothScroll } from './lib/motion';

startSmoothScroll();

const PULL = 90; // px the lanyard must be pulled to open the portfolio

export default function App() {
  const [phase, setPhase] = useState('onboarding'); // onboarding → leaving → done
  const [hand, setHand] = useState(null); // lanyard feedback: 'hover' | 'grab' | null

  const onLanyard = useCallback((type, value) => {
    if (type === 'hover') setHand(h => (h === 'grab' ? h : value ? 'hover' : null));
    else if (type === 'grab') setHand('grab');
    else if (type === 'release') setHand(null);
    else if (type === 'pull' && value > PULL) setPhase(p => (p === 'onboarding' ? 'leaving' : p));
  }, []);
  const enter = useCallback(() => setPhase(p => (p === 'onboarding' ? 'leaving' : p)), []);
  const done = useCallback(() => setPhase('done'), []);

  return (
    <main id="main">
      {/* One fixed background behind every section */}
      <div className="page-bg" aria-hidden="true">
        <SideRays rayColor1="#10b981" rayColor2="#6366f1" />
      </div>
      <Hero entered={phase === 'done'} onLanyard={onLanyard} />
      {/* {phase === 'done' && <Work />} */}
      {phase === 'done' && <Experience />}
      {phase !== 'done' && (
        <Onboarding
          hand={hand}
          leaving={phase === 'leaving'}
          onEnter={enter}
          onDone={done}
        />
      )}
    </main>
  );
}
