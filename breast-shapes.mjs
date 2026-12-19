// Local, symmetric shape targets for the existing Rain body, in glTF metres.
// Zero weights retain the source surface. The sternum, back, arms and neck are fixed.
export const BREAST_CONTROLS = [
  { name: 'Breast size', hint: 'Smaller to fuller', min: -1, max: 1 },
  { name: 'Upper fullness', hint: 'Softer slope to rounder upper contour', min: -1, max: 1 },
  { name: 'Breast lift', hint: 'Lower to higher', min: -1, max: 1 },
  { name: 'Breast spacing', hint: 'Closer together to farther apart', min: -1, max: 1 },
];

function smoothstep(low, high, value) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function createBreastDeltas(positions) {
  const targets = [
    { name: '_breast_size_fuller', control: 'Breast size', sign: 1 },
    { name: '_breast_size_smaller', control: 'Breast size', sign: -1 },
    { name: '_breast_upper_fuller', control: 'Upper fullness', sign: 1 },
    { name: '_breast_upper_softer', control: 'Upper fullness', sign: -1 },
    { name: '_breast_lift', control: 'Breast lift', sign: 0 },
    { name: '_breast_spacing', control: 'Breast spacing', sign: 0 },
  ].map(target => ({ ...target, delta: new Float32Array(positions.length) }));

  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i], y = positions[i + 1], z = positions[i + 2];
    const side = Math.sign(x), ax = Math.abs(x);
    const rx = (ax - 0.048) / 0.064, ry = (y - 1.160) / 0.075;
    const radius2 = rx * rx + ry * ry;
    if (radius2 >= 1 || ax <= 0.005 || z <= 0.045) continue;
    const weight = (1 - radius2) ** 2
      * smoothstep(0.005, 0.025, ax) * smoothstep(0.045, 0.090, z);
    const upper = smoothstep(1.135, 1.190, y);
    targets[0].delta[i] = side * (ax - 0.048) * 0.20 * weight;
    targets[0].delta[i + 1] = (y - 1.160) * 0.16 * weight;
    targets[0].delta[i + 2] = 0.022 * weight;
    targets[1].delta[i] = -side * (ax - 0.048) * 0.12 * weight;
    targets[1].delta[i + 1] = -(y - 1.160) * 0.10 * weight;
    targets[1].delta[i + 2] = -0.0075 * weight;
    targets[2].delta[i + 2] = 0.010 * weight * upper;
    targets[3].delta[i + 2] = -0.0045 * weight * upper;
    targets[4].delta[i + 1] = 0.012 * weight;
    targets[4].delta[i + 2] = 0.0018 * weight * ry;
    targets[5].delta[i] = side * 0.006 * weight;
  }
  return targets;
}

export function targetWeight(target, values) {
  const value = values[target.control] || 0;
  return target.sign === 0 ? value : Math.max(0, value * target.sign);
}
