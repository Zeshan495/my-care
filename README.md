# My Care 💗

A warm, beautiful pregnancy companion app for Android — baby growth month by month, medicine alarms timed around your meals, food & water, motivation and more. Everything stays on your phone, and it works offline.

<p align="center"><img src="icon-512.png" width="140" alt="My Care icon"/></p>

## Features

- **Gentle onboarding**: your name, then your due date, last period date, or just "which month / week am I in". It works out your week, month, trimester and days to go. It also asks your usual meal times and explains why notifications matter.
- **Home dashboard**: a greeting, an animated progress ring (week X of 40, % done, days to go), a live baby preview, this week's size comparison with a hand-drawn fruit, today's medicine checklist with a countdown to the next dose, a daily affirmation, water glasses and quick actions.
- **Baby Growth (the showpiece)**: a swipeable view of months 1–9 with an animated SVG womb. The baby grows from a ball of cells into a curled, head-down baby at month 9. You'll see floating, a breathing glow, a heartbeat pulse, kicks and stretches, and bubbles. Each month shows length, weight, size comparison, key developments, what mom may feel and a tip. There's also a week-by-week detail for weeks 1–40.
- **Medicines & alarms**: name, dose, notes, pill shape and colour. Timing slots are before/after breakfast, lunch or dinner, bedtime, or custom times, with several per medicine. Meal-relative times have an adjustable offset (30 min by default), or you can set an exact time. Each medicine can repeat every day or on chosen weekdays, with optional start and end dates. Reminders are real repeating Android notifications on a high-importance "Medicine alarms" channel, with **Taken ✓** and **Snooze 10 min** buttons. The screen also has today's timeline, a streak, 7-day history and a **Test alarm** button that fires in 5 seconds.
- **Food & nutrition**: a meal log with quick-add healthy foods, a water tracker with an adjustable goal, optional reminders every 2 hours, and "foods to enjoy" and "limit or avoid" lists for each trimester.
- **Motivation**: 66 original affirmations, one per day, an optional morning notification, and a "Breathe with me" calming animation.
- **Extras**: kick counter (timer + tap counter + history), weight log with a chart, doctor appointments (reminders 1 day and 2 hours before), mood & journal, and a hospital-bag checklist.
- **Settings**: profile and dates, meal times, notification toggles and status, light/dark/auto theme, export/import backup (JSON), reset, and about + medical disclaimer.

Screenshots from the browser test run are in the [`screens/`](screens) folder.

## Build

The APK is built automatically by **GitHub Actions** (`.github/workflows/build-apk.yml`) on every push to `main`. The workflow publishes it as a GitHub Release (`MyCare.apk`).

On a Mac, the easiest way:

```bash
cd MyCare
./push_to_github.sh
```

The script creates the `my-care` repo with the GitHub CLI and pushes the code. It then watches the build and downloads `MyCare.apk` to your home folder.

### Build locally (optional)
Requires Node 18+, JDK 17 and the Android SDK.

```bash
npm ci
npx cap sync android
cd android && ./gradlew assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk
```

Preview the UI in a desktop browser: `npx http-server www` (or any static server), then open it at a phone-sized window.

## Install on your phone

1. Copy `MyCare.apk` to your Android phone. You can use Google Drive, email, a messaging app or USB, or open the GitHub release page on the phone.
2. Tap the file. If Android asks, allow **"Install unknown apps"** for that app.
3. Open **My Care**, finish the welcome steps and allow notifications.
4. For alarms that are right on time:
   - Allow "Alarms & reminders" if asked (Android 12).
   - Set **Battery → Unrestricted** for My Care if your phone is aggressive about battery saving.

## Tech

Capacitor 6 (Android), vanilla HTML/CSS/JS ES modules in `www/` (no bundler, no CDN), `@capacitor/local-notifications`, `@capacitor/preferences`, `@capacitor/app`, `@capacitor/haptics` and `@capacitor/status-bar`. Fonts: Nunito & Fraunces (SIL OFL), bundled.

## Medical disclaimer

My Care gives general pregnancy information, reminders and tracking tools for personal use. It is **not** a medical device and does not give medical advice, diagnosis or treatment. Baby sizes and milestones are approximate averages. Always follow your doctor's, midwife's or pharmacist's advice, and never change or stop a medicine without asking them. Contact your doctor or maternity unit immediately if you have:

- bleeding
- severe pain
- severe headache
- leaking fluid
- fever
- fewer baby movements than usual

## Sounds & voice

- **Medicine alarm sounds:** spoken reminder, gentle chime, music box, or the phone's default (Settings → Sounds & voice). Each one has its own Android notification channel.
- **Spoken alarm:** run `./make_voice.sh` on a Mac to record the voice alarm with macOS's built-in voices, or `./make_voice.sh --file my-recording.m4a` to use your own recording. Commit and push afterwards.
- **In-app voice** (phone text-to-speech): names the medicine when an alarm arrives while the app is open, praises each dose, celebrates when all of today's doses are taken, gives a daily good-morning with the week and baby's size, coaches breathing, and reads affirmations aloud.
- **Calm sounds:** an original lullaby plus Brahms' lullaby and Twinkle Twinkle (both public domain), womb sounds, rain, ocean and white noise, with a sleep timer. All of it is synthesized live with the Web Audio API.
- **Baby heartbeat:** a simulated doppler-style heartbeat on the Baby Growth screen. It is not a real recording or a measurement.
- Sound files are generated with `python3 tools/make_sounds.py`.
