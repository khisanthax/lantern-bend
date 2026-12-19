// Approved Survivor's Journal expansion tuning. Keep the original reference data intact.
export const rangedWeapon = (key: string) => key === "sling" || /bow$/.test(key)
export const rangedStats = (key: string) =>
  key === "sling"
    ? { range: 10, interval: 22, damage: 16 }
    : key === "heavy_crossbow"
      ? { range: 16, interval: 26, damage: 28 }
      : { range: 13, interval: 22, damage: 20 }
export const combatRules = {
  sprint: 4.8,
  maximumZombieSpeed: 3,
  pursuitSeconds: 12,
  hearing: { sneak: 0.5, walk: 1, sprint: 6, chop: 7, windowHit: 10, melee: 4, construction: 4 },
} as const
