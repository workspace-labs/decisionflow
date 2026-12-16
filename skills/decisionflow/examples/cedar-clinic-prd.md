# Cedar Clinic PRD: what it must do, and why
- about: The requirements, version 2, approved on 8 October 2026 by the clinic manager.
- selection: Why, who it is for, every requirement (M1 to M5), and what is left out, later and open. The dates and success measures are in the PRD itself.
- by: The clinic manager and the AI agent
- date: 2026-10-08

## Why

### why | start | PRD v2, Why
Every booking goes through the front desk by phone
- why: Mornings are spent answering calls; missed visits are found out when the patient does not come.

## Who it's for

### patients | decision | PRD v2, Who it's for
Patients book without calling
- why: At a time that suits them, reminded the day before.
- when: Approved 8 Oct

### desk | decision | PRD v2, Who it's for
The front desk sees the day at a glance
- why: And adds visits for patients who call.
- when: Approved 8 Oct

## What it must do

### m1 | decision | PRD v2, M1
Book a 20-minute visit
- why: Check: book for tomorrow on a phone; it shows in the front desk's list.
- when: Approved 8 Oct

### m2 | decision | PRD v2, M2
Move or cancel, up to two hours before
- why: Check: a cancel one hour before the visit is refused.
- when: Approved 8 Oct

### m3 | decision | PRD v2, M3
A reminder the day before
- why: Check: book for tomorrow; the reminder reaches the phone today.
- when: Approved 8 Oct

### m4 | decision | PRD v2, M4
Each day's visits in one list, by doctor
- why: Check: today's list shows each doctor's visits in time order.
- when: Approved 8 Oct

### m5 | decision | PRD v2, M5
Add, move or cancel for any patient
- why: Check: each change shows in the list.
- when: Approved 8 Oct

## Left out, later, open

### risk | open | PRD v2, Assumptions and risks
Which text-message service
- why: If none keeps data in the country, reminders (M3) wait.

### not | not | PRD v2, Will NOT do
No payment, medical records or video visits
- why: And no app to install: a website that works on phones.
- when: Approved 8 Oct
- alone: The PRD lists these without a reason or a link.

### later | later | PRD v2, Later
Patients see their past visits
- when: Approved 8 Oct
- alone: The PRD lists it without a reason or a link.

## Links
- why -> patients: so
- why -> desk: so
- patients -> m1
- patients -> m2
- patients -> m3
- desk -> m4
- desk -> m5
- m3 -> risk: needs texts
