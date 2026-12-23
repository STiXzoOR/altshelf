# alert

**Diverges:** possibly in every class. It was written here in the registry's shape, on 2026-12-24, in a session that was
not allowed to download from the registry. The parts, their slots, the two variants and `role='alert'` are shadcn's.

**Why:** the offline banner needs it, and it is the one user. The banner replaces the ground, the corner and the role.

**Revert when:** `pnpm ui:add alert` next runs. Take the registry's file as it is, and delete this record if
`pnpm ui:drift` then says nothing.
