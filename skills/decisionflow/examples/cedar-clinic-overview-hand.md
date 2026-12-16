# Cedar Clinic: how the decisions connect
- about: The booking website from its approved documents: the requirements (PRD v2, approved 8 Oct) and the IT document (IT v1, approved 10 Oct). The technical document (TRD v5) is still a draft, so it shows only as open.
- selection: The main decisions only. Every requirement (M1 to M5) is on the PRD map; the draft TRD is one open card here.
- by: The clinic manager and the AI agent
- date: 2026-10-10
- look: hand

## Why (PRD v2)

### goal | start | PRD v2, What it is
Patients book, move and cancel their own visits
- why: Today every booking goes through the front desk by phone.

### no-pay | not | PRD v2, Will NOT do
No online payment
- when: Approved 8 Oct
- alone: The PRD lists it without a reason or a link.

## What it must do (PRD v2)

### m1 | decision | PRD v2, M1
A patient books a 20-minute visit
- why: Pick a doctor, a day and a free slot.
- when: Approved 8 Oct

### m3 | decision | PRD v2, M3
A reminder the day before the visit
- when: Approved 8 Oct

### m4 | decision | PRD v2, M4
The front desk sees each day's visits, by doctor
- when: Approved 8 Oct

## The clinic's IT rules (IT v1)

### server | decision | IT v1, Servers
It runs on the clinic's own server, in the country
- why: The IT lead maintains it.
- when: Approved 10 Oct
- alone: The IT document gives no reason or link for it.

### sms | open | IT v1, Other project needs
Which text-message service
- why: Waits for the IT lead to approve one that keeps patient data in the country.

### login | decision | IT v1, Login
The front desk signs in with Microsoft 365
- why: Patients sign in separately, with a code by text.
- when: Approved 10 Oct

### keys | decision | IT v1, Source code and deploy
Server keys are given directly to the IT lead
- when: Approved 10 Oct
- alone: The IT document names no link for it.
- private: yes

## Still open

### trd | open | TRD v5 (draft)
How it is built
- why: The technical document is written but not approved yet; it uses the staff sign-in above.

## Links
- goal -> m1: book on a phone
- goal -> m4: shows at the desk
- m3 -> sms: needs texts
- m4 -> login: desk signs in
- login -> trd: used in the draft
