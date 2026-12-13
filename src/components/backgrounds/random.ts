export const randomBetween = (min: number, max: number) =>
  min + Math.random() * (max - min);

// Whole number from 0 up to, but not including, `max`
export const randomInt = (max: number) => Math.floor(Math.random() * max);

export const shuffle = <T>(items: T[]) => {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};
