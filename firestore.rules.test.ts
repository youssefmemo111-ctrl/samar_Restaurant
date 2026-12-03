export interface DirtyPayloadCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyPayloadCase[] = [
  {
    id: 1,
    name: 'Spoofed Order Owner',
    targetPath: '/orders/ord_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'victim_uid', status: 'pending' },
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    targetPath: '/orders/ord_unverified',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { email_verified: false, userId: 'attacker_uid' },
  },
  {
    id: 3,
    name: 'Shadow Field Injection',
    targetPath: '/orders/ord_shadow',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'attacker_uid', isPaidFree: true },
  },
  {
    id: 4,
    name: 'Unbounded Order Array',
    targetPath: '/orders/ord_overflow',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { itemsCount: 26 },
  },
  {
    id: 5,
    name: 'Client-Forged Timestamp',
    targetPath: '/orders/ord_time',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 6,
    name: 'Self-Assigned Order Status',
    targetPath: '/orders/ord_status',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'ready' },
  },
  {
    id: 7,
    name: 'ID Poisoning',
    targetPath: '/reservations/invalid$id',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { reservationId: 'invalid$id' },
  },
  {
    id: 8,
    name: 'Orphaned Reservation Without Slot Sync',
    targetPath: '/reservations/res_orphan',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { slotKey: '2026-12-05_2000_patio', atomicBatch: false },
  },
  {
    id: 9,
    name: 'Re-Opening Cancelled Reservation',
    targetPath: '/reservations/res_cancelled',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { existingStatus: 'cancelled', status: 'confirmed' },
  },
  {
    id: 10,
    name: 'PII Blanket Read',
    targetPath: '/orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { queryWithoutOwnerFilter: true },
  },
  {
    id: 11,
    name: 'Slot Capacity Overflow',
    targetPath: '/slot_availability/2026-12-05_2000_patio',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { bookedCount: 99, maxCapacity: 6 },
  },
  {
    id: 12,
    name: 'Profile Role Escalation',
    targetPath: '/users/attacker_uid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'admin' },
  },
];
