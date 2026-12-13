// Lattice of fixed pseudo-random unit vectors. It is the same on every mount,
// so a background carries on where it was when navigating between pages
const LATTICE_SIZE = 32;
const LATTICE_MASK = LATTICE_SIZE - 1;
const GRADIENTS = (() => {
  const vectors = new Float32Array(LATTICE_SIZE ** 3 * 3);
  let seed = 20160;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (let i = 0; i < vectors.length; i += 3) {
    const angle = random() * Math.PI * 2;
    const z = random() * 2 - 1;
    const radius = Math.sqrt(1 - z * z);
    vectors[i] = Math.cos(angle) * radius;
    vectors[i + 1] = Math.sin(angle) * radius;
    vectors[i + 2] = z;
  }
  return vectors;
})();

const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Smooth 3D gradient (Perlin) noise, roughly between -0.7 and 0.7
export const noise = (x: number, y: number, z: number) => {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const fx = x - x0;
  const fy = y - y0;
  const fz = z - z0;
  const tx = smooth(fx);
  const ty = smooth(fy);

  // Contribution of one corner of the surrounding lattice cube
  const corner = (cx: number, cy: number, cz: number) => {
    const i =
      ((((z0 + cz) & LATTICE_MASK) * LATTICE_SIZE +
        ((y0 + cy) & LATTICE_MASK)) *
        LATTICE_SIZE +
        ((x0 + cx) & LATTICE_MASK)) *
      3;
    return (
      GRADIENTS[i] * (fx - cx) +
      GRADIENTS[i + 1] * (fy - cy) +
      GRADIENTS[i + 2] * (fz - cz)
    );
  };
  const layer = (cz: number) =>
    mix(
      mix(corner(0, 0, cz), corner(1, 0, cz), tx),
      mix(corner(0, 1, cz), corner(1, 1, cz), tx),
      ty,
    );

  return mix(layer(0), layer(1), smooth(fz));
};
