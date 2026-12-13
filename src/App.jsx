import { useCallback, useState } from 'react';
import Hero from './components/Hero';
import Onboarding from './components/Onboarding';
import Work from './components/Work';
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
      <Hero entered={phase === 'done'} onLanyard={onLanyard} />
      {phase === 'done' && <Work />}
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
