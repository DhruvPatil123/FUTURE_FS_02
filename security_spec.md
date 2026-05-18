# LeadFlow CRM Security Specification

## 1. Data Invariants
- A lead must have a valid `name`, `email`, and `status`.
- `status` must be one of: `new`, `contacted`, `qualified`, `converted`, `lost`.
- `ownerId` must match the creator's UID and is immutable.
- `createdAt` is immutable.
- A note must have `content` and `authorId` matching creator.
- A note must belong to a parent lead that the user owns.

## 2. Dirty Dozen Payloads (Rejected Cases)
1. **Identity Spoofing**: Admin attempt to create a lead for another user (`ownerId` mismatch).
2. **Schema Poisoning**: Injecting a 2MB string into the `name` field.
3. **ID Poisoning**: Using a 1.5KB string as a `leadId`.
4. **State Shortcutting**: Updating a lead from `new` to `converted` while also changing the `ownerId`.
5. **Orphaned Write**: Creating a note for a lead that doesn't exist.
6. **Immutable Breach**: Attempting to change `createdAt` on update.
7. **Cross-User Leak**: Authenticated user trying to list leads belonging to another user.
8. **Malicious Enum**: Setting status to "super-converted".
9. **Shadow Fields**: Adding a `isAdmin: true` field to the lead document.
10. **Type Mismatch**: Sending `name` as a Boolean.
11. **PII Leak**: Non-owner trying to 'get' a specific lead by ID.
12. **Blanket Read**: Attempting to query `leads` collection without an `ownerId` filter.

## 3. Test Runner (Draft)
- `leads/{leadId}`:
  - `create`: `allow if isSignedIn() && incoming().ownerId == request.auth.uid && isValidLead(incoming())`
  - `list`: `allow if isSignedIn() && resource.data.ownerId == request.auth.uid`
  - `get`: `allow if isSignedIn() && resource.data.ownerId == request.auth.uid`
  - `update`: `allow if isSignedIn() && resource.data.ownerId == request.auth.uid && isValidLead(incoming()) && incoming().ownerId == existing().ownerId`
  - `delete`: `allow if isSignedIn() && resource.data.ownerId == request.auth.uid`
- `leads/{leadId}/notes/{noteId}`:
  - `create`: `allow if isSignedIn() && incoming().authorId == request.auth.uid && get(/databases/$(database)/documents/leads/$(leadId)).data.ownerId == request.auth.uid`
  - ... and so on.
