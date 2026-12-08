# 🎭 FamilyTime — Shows · Travel · Stay. One Trip, Sorted.

**🔗 Live app (share this): https://vikasjadhav110889-code.github.io/familytime/**
Install it like an app: Android Chrome → *📲 Install App*; iPhone Safari → *Share → Add to Home Screen* (see `MOBILE_APP.md`).

End-to-end outing platform for family & friends: discover a show/event (including local
events **not on BookMyShow**), pick seats, add travel to that city, add a stay, verify
Govt ID, and pay once via UPI — with group cost-splitting and one itinerary.

## The family flow (simple by design)
**Who's coming? → Pick a show → Ride & stay (skippable) → Review & pay together.**
The home planner remembers your group (Family/Friends, size, city, date) and carries it
through: one tap picks best seats together, traveller forms come pre-filled for the group,
checkout shows an animated progress bar and a friendly itinerary timeline before payment,
and every confirmed trip can be **shared on WhatsApp / copied** for the family group.
Advanced filters are tucked under “More filters” so the main path stays clean.

## Run it
Open `index.html` in any browser (or `npx serve .`). No build step.
**Demo login:** `demo@familytime.in` / `demo123` — or sign up (data stays in localStorage).

## What's implemented (demo)
| # | Requirement | Implementation |
|---|---|---|
| 1 | Register / Login | Sign-up + login modal, validation, session, logout, demo account |
| 2 | Search any show/event + non-BookMyShow events | Full-text search, city/date/category/price/family filters, sort; **⭐ Exclusive** = organiser-listed local gems (street theatre, food walks, open-mics, melas); anyone can **List an Event** |
| 3 | Select the show | Detail page, ratings/reviews, interactive seat map (premium rows, sold-out seats) |
| 4 | Travel to the city | Bus (RedBus), Train (IRCTC), Flight & Cab cards per destination — *Add to trip* (bundled price) or deep-link to partner site |
| 5 | Stay in that area/city | Hotels/Resorts/Homestays/Hostels (OYO, Goibibo, MakeMyTrip) with type/family/pool/pet filters, nights × rooms |
| 6 | End-to-end for family/friends | Single 4-step wizard, multi-traveller entry, **per-person split**, one itinerary in *My Trips*, cancel/refund |
| 7 | Payment gateway | GPay / PhonePe / Paytm UPI (UPI-ID validation) + Card (Luhn, expiry, CVV), simulated processing → confirmation with booking ref |
| 8 | Govt ID verification | Aadhaar (12-digit), PAN, Passport, DL, Voter ID format validation, name match, masked display, verified badge |

**Extras added as architect/tester:** wishlist ♥, transparent price breakup (fee 2% + tax 5%),
empty states, form/error validation everywhere, toasts, responsive + reduced-motion + ARIA labels,
keyboard-focus styles, and partner deep-links.

## Production architecture (next step)
```
Web/PWA (React) ──► API Gateway ──► Auth (OTP+JWT) │ Events │ Booking (seat-lock, 10-min TTL)
                                    │ Travel aggregator (RedBus/IRCTC/flight APIs)
                                    │ Stay aggregator (OYO/Goibibo/MMT APIs)
                                    │ Payments: Razorpay (UPI GPay/PhonePe, cards, refunds)
                                    │ KYC: DigiLocker / ID-verification API (store only verified-flag + masked ref)
DB: Postgres (users, events, bookings, payments) · Redis (seat locks, cache) · S3 (posters)
```
Key rules: never store full Aadhaar/card numbers; payments only via PCI-DSS gateway;
idempotent booking API; seat-lock expiry; partner webhooks reconcile travel/stay status.

## Testing checklist (expert-tester pass done on demo)
- ✅ Auth: empty/short password, bad email, duplicate signup, wrong password, demo login, logout
- ✅ Search/filters: no-result empty state, exclusive/family/price filters, sorting, clear filters
- ✅ Seats: sold-out unclickable, select/deselect, premium pricing, Continue disabled with 0 seats
- ✅ Wizard: login gate, skip travel/stay, filters, nights/rooms totals, traveller-name & ID gates
- ✅ ID: valid/invalid Aadhaar, PAN, Passport formats; masking; persistence of verified flag
- ✅ Payment: bad UPI ID, bad card (Luhn), bad expiry/CVV rejected; success → booking in My Trips
- ✅ Trips: cancellation flips status; split-per-person math; custom event publish → appears in grid
- ⚠️ Known demo limits: localStorage only (no cross-device sync), simulated partner inventory/prices & payment
```
Files: `index.html` (UI) · `styles.css` (design system) · `data.js` (catalogue) · `app.js` (logic)
