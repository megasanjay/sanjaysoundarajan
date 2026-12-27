import { useEffect, useState } from 'react';
import Lottie from 'react-lottie-player';

interface LottieProps {
  animationData: Record<string, unknown>;
  width: number;
  height: number;
}

// Decorative animation: hidden from assistive tech, paused for reduced motion.
const LottieAnimation: React.FC<LottieProps> = ({
  animationData,
  width,
  height,
}) => {
  const [play, setPlay] = useState(false);

  useEffect(() => {
    // Read on the client only so the server-rendered markup never mismatches
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlay(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  return (
    <div aria-hidden="true">
      <Lottie
        loop
        animationData={animationData}
        play={play}
        style={{ width, height }}
      />
    </div>
  );
};

export default LottieAnimation;
