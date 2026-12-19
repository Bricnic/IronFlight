/** One trap has two pairs of boxes. Local X runs across the road. */
export const GIFT_CRUSHER = {
  box: 4.4,
  height: 4.1,
  openGap: 5.8, // Center to the inner edge of either pair.
  crushGap: 1.6,
  windupTravel: 0.65,
  period: 3.6,
  impact: 2.6,
};

/** Maximum reach of the two boxes on either side, including the windup. */
export const CRUSHER_REACH =
  GIFT_CRUSHER.openGap + GIFT_CRUSHER.windupTravel + 2 * GIFT_CRUSHER.box;

export function giftCrusherPose(time: number) {
  const { openGap, crushGap, period, impact, windupTravel } = GIFT_CRUSHER;
  const cycle = Math.floor(time / period);
  const t = time - cycle * period;
  const windup = 1.65;
  const start = 2.2;
  const release = 2.72;
  const smooth = (u: number) => u * u * (3 - 2 * u);
  let gap = openGap;
  let warning = 0;
  if (t >= windup && t < start) {
    // Pull apart and flash the eyes before committing to the slam.
    const u = (t - windup) / (start - windup);
    gap += windupTravel * smooth(u);
    warning = Math.sin(u * Math.PI * 2) ** 2;
  } else if (t >= start && t <= impact) {
    const u = (t - start) / (impact - start);
    gap = (openGap + windupTravel) * (1 - u * u);
    warning = 1;
  } else if (t > impact) {
    gap = openGap * smooth(Math.max(0, (t - release) / (period - release)));
    warning = Math.max(0, 1 - (t - impact) / 0.18);
  }
  // Being beside a parked box, the closed hold and the return stroke are safe.
  return { cycle, gap, warning, striking: t <= impact && gap <= crushGap };
}
