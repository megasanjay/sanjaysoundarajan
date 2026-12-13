import BackgroundSwitcher from '@/components/backgrounds/BackgroundSwitcher';
import { useBackground } from '@/components/backgrounds/useBackground';

export default function Background() {
  const background = useBackground();

  return (
    <>
      {background && <background.Component />}
      <BackgroundSwitcher />
    </>
  );
}
