# Security Specification & Payload-First TDD

## 1. Data Invariants

1. **Identity Integrity (`users`, `orders`, `reservations`)**: No document can be created or read with a `userId` / `uid` different from `request.auth.uid`, and write operations require `request.auth.token.email_verified == true`.
2. **PII Isolation**: `users/{userId}`, `orders/{orderId}`, and `reservations/{reservationId}` contain personal data (`email`, `customerName`, `guestName`, `phone`) and are readable only by the owning user. `allow list` queries on `orders` and `reservations` explicitly verify `resource.data.userId == request.auth.uid`.
3. **Bounded Payloads & IDs**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), all strings enforce explicit `.size()` bounds synchronized with `firebase-blueprint.json`, and `orders.items` is capped at `1..25` map items.
4. **Atomic Slot Synchronization**: Creating a reservation must occur atomically alongside updating or creating the corresponding `slot_availability/{slotKey}` document (`existsAfter`), and `bookedCount` may only increment/decrement by `1` within `0..maxCapacity`.
5. **Terminal State & Timestamp Integrity**: `createdAt` and `updatedAt` must equal `request.time`. Cancelled reservations (`status == 'cancelled'`) cannot be mutated again.

## 2. The "Dirty Dozen" Attack Payloads

1. **Spoofed Order Owner**: Creating `/orders/ord1` with `userId: "victim_uid"` while authenticated as `attacker_uid`. -> `PERMISSION_DENIED`
2. **Unverified Email Write**: Creating `/orders/ord2` with `email_verified: false`. -> `PERMISSION_DENIED`
3. **Shadow Field Injection**: Creating `/orders/ord3` with valid fields plus `"isPaidFree": true`. -> `PERMISSION_DENIED`
4. **Unbounded Order Array**: Creating `/orders/ord4` with 26 items in `items` (`> 25`). -> `PERMISSION_DENIED`
5. **Client-Forged Timestamp**: Creating `/orders/ord5` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. -> `PERMISSION_DENIED`
6. **Self-Assigned Order Status**: Creating `/orders/ord6` with `status: "ready"` instead of `"pending"`. -> `PERMISSION_DENIED`
7. **ID Poisoning**: Writing to `/reservations/<200-char-invalid-id>` or invalid characters `$#`. -> `PERMISSION_DENIED`
8. **Orphaned Reservation Without Slot Sync**: Creating `/reservations/res1` without atomically writing `/slot_availability/{slotKey}`. -> `PERMISSION_DENIED`
9. **Re-Opening Cancelled Reservation**: Updating `/reservations/res1` from `status: "cancelled"` back to `"confirmed"`. -> `PERMISSION_DENIED`
10. **PII Blanket Read**: Reading another user's `/reservations/victim_res` or listing `/orders` without `userId == auth.uid`. -> `PERMISSION_DENIED`
11. **Slot Capacity Overflow**: Updating `/slot_availability/{slotKey}` with `bookedCount > maxCapacity` or jumping by `+5`. -> `PERMISSION_DENIED`
12. **Profile Role Escalation / Shadow Key**: Updating `/users/{uid}` with an unexpected `"role": "admin"` field. -> `PERMISSION_DENIED`
