# canopy/storage — TODO

## Status: Production Ready (v1.0.0)

localStorage/sessionStorage with phantom type keys, convenience modules, storage event subscriptions.

---

## Features to Add

- [ ] Storage quota management — check available space, handle QuotaExceededError
- [ ] `Storage.Memory` — In-memory storage for testing (no browser API needed)
- [ ] Batch operations — get/set multiple keys atomically
- [ ] Storage migration — versioned storage with schema upgrades
- [ ] Expiring keys — TTL-based auto-expiration
- [ ] Storage namespacing — prefix keys to avoid conflicts between apps

---

## Test Improvements

- [ ] Excellent coverage (19 test groups, 1076 lines) — maintain for new additions
