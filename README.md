# Apni Puri website + loyalty card

## Run (Node 18 or newer, no npm install needed)
Mac/Linux:  STAFF_PIN=482915 STALL_CODE=pick-a-random-word node server.js
Windows PowerShell:  $env:STAFF_PIN="482915"; $env:STALL_CODE="pick-a-random-word"; node server.js
Open http://localhost:3000 (choose your own PIN and code, not these examples).

## Go live
1. Use a host that runs Node, gives HTTPS and has a PERSISTENT disk. On hosts that wipe files on restart, all stamps are lost.
2. Set STAFF_PIN and STALL_CODE there. Optional: DATA_DIR (persistent folder).
3. Open https://your-domain/poster.html, type the stall code, press "Make QR", print.

## Settings
- GAP_HOURS (default 12): minimum time between stamps.
- PIN_FOR_STAMP=true: staff must enter the staff PIN for each stamp. Recommended,
  because anyone with a photo of the QR can otherwise collect stamps from home.

## Flow
Scan QR > register or log in > stamp added > at 10, staff enters PIN to give the free plate > card restarts.

## Notes
- Back up data/db.json regularly.
- Not included: forgotten-PIN reset, OTP check of mobile numbers, admin dashboard.
