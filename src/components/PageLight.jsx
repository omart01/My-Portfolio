import { useEffect, useState } from 'react';
import SideRays from './reactbits/SideRays';
import { RAYS } from '../data/site';
import { gsap, prefersReducedMotion } from '../lib/motion';

// The one light behind every section. A section can lend it its own colours: lightTo([first, second]), and lightTo() to give it back.
const OWN = [RAYS.rayColor1, RAYS.rayColor2];
let turn = () => {};
export const lightTo = (colors = OWN) => { turn(colors); };

export default function PageLight() {
  const [colors, setColors] = useState(OWN);

  useEffect(() => {
    const now = { a: OWN[0], b: OWN[1] };
    turn = ([a, b]) => gsap.to(now, {
      a, b, duration: prefersReducedMotion() ? 0 : 1.1, ease: 'power2.inOut', overwrite: true,
      onUpdate: () => setColors([now.a, now.b])
    });
    return () => {
      gsap.killTweensOf(now);
      turn = () => {};
    };
  }, []);

  return (
    <div className="page-bg" aria-hidden="true">
      <SideRays {...RAYS} rayColor1={colors[0]} rayColor2={colors[1]} />
    </div>
  );
}
