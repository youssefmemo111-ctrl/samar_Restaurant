export const VALIDATION_LIMITS = {
  UID_MAX: 128,
  NAME_MIN: 1,
  NAME_MAX: 100,
  GUEST_NAME_MIN: 2,
  PHONE_MIN: 6,
  PHONE_MAX: 24,
  PHONE_REGEX: /^[0-9+\-\s()]{6,24}$/,
  DATE_REGEX: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  TABLE_NUM_MAX: 16,
  NOTES_MAX: 240,
  ORDER_ITEMS_MAX: 25,
} as const;

export function buildSlotKey(date: string, timeSlot: string, zone: string): string {
  const cleanTime = timeSlot.replace(':', '');
  return `${date}_${cleanTime}_${zone}`;
}

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}
