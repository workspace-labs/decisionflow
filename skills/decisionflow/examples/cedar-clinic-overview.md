# Cedar Clinic: how the decisions connect
- about: The booking website on one page, from its approved documents: the requirements (PRD v2) and the IT document (IT v1). The technical document is still a draft, so its choices are shown as open.
- by: The clinic manager and the AI agent
- date: 2026-10-10

## The idea (PRD v2)

### idea | start | PRD v2, Why
Patients book their own visits
- why: Today every booking goes through the front desk by phone, and missed visits are found out too late.

### no-pay | not | PRD v2, Will NOT do
No online payment
- why: Patients pay at the clinic, as today.
- when: Approved 8 Oct

### no-app | not | PRD v2, Will NOT do
No app to install
- why: A website that works on phones is enough.
- when: Approved 8 Oct

## What it must do (PRD v2)

### m1 | decision | PRD v2, M1
A patient books a 20-minute visit
- why: Pick a doctor, a day and a free slot.
- when: Approved 8 Oct

### past | later | PRD v2, Later
Patients see their past visits
- why: Not in the first version.
- when: Approved 8 Oct

### m3 | decision | PRD v2, M3
A reminder the day before the visit
- when: Approved 8 Oct

### m4 | decision | PRD v2, M4
The front desk sees each day's visits, by doctor
- when: Approved 8 Oct

## The clinic's IT rules (IT v1)

### in-country | decision | IT v1, Servers
It runs on the clinic's own server, in the country
- why: In Docker; the IT lead maintains it.
- when: Approved 10 Oct

### keys | decision | IT v1, Source code and deploy
Server keys go straight to the IT lead
- why: Never through the developer's messages or files.
- when: Approved 10 Oct
- private: yes

### login | decision | IT v1, Login
Staff sign in with Microsoft 365
- why: The clinic's own accounts. Patients sign in with a code by text.
- when: Approved 10 Oct

### edge | decision | IT v1, Browser
The front desk screens are tested in Edge
- why: The browser on every reception computer.
- when: Approved 10 Oct

## Still open

### sms | open | IT v1, Other project needs
Which text-message service
- why: Waits for the IT lead to approve one that keeps patient data in the country.

### trd | open | TRD v5 (draft)
How it is built
- why: The technical choices are written but not approved yet.

## Links
- idea -> m1: so patients
- idea -> no-pay: and not
- no-pay -> no-app
- m1 -> past: later
- m3 -> in-country: texts stay here
- m4 -> login: staff sign in
- in-country -> keys: kept by IT
- login -> edge: at the desk
- in-country -> sms: waits for
- edge -> trd: built for
