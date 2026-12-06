export const schedulerPeriods = { regular: 15 * 60_000, hourly: 60 * 60_000 };
const offset = 7 * 60_000;

/** @param {number} now @param {number} period */
export function currentSchedulerSlot(now, period) {
  return Math.floor((now - offset) / period) * period + offset;
}

/** @param {number} now */
export function nextContainerSchedulerTick(now) {
  const slot = currentSchedulerSlot(now - 5_000, schedulerPeriods.regular) + schedulerPeriods.regular;
  const scope = currentSchedulerSlot(slot, schedulerPeriods.hourly) === slot ? "hourly" : "regular";
  return { at: slot + 5_000, scope };
}
