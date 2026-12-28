# Split-X

A simple app for sharing household costs between two people, on iPhone and Android.
Add what you spent, split it by exact amounts, and see who owes whom.

Built with [Expo](https://expo.dev) (React Native, TypeScript) and [Firebase](https://firebase.google.com) for syncing between phones.

## What it does

- **Shared household.** One person creates it and gets a 6-letter invite code; the other joins with that code. No email or password needed.
- **Expenses with exact splits.** Each expense has a total, who paid, and how much each person owes. It starts as an even split; drag the bar or type exact amounts to change it. With two people the other share fills in by itself; with more, tap **Rest** to give someone the remainder. It only saves when the shares add up to the total.
- **Balance.** The home screen shows who owes whom, for example You → Alex ฿450.
- **Settle up.** Record a payment back, which brings the balance down.
- **Live sync.** Changes appear on the other phone straight away. Changes made with a weak connection are saved on the phone first and sent when the connection returns.
- Categories (Groceries, Rent, Utilities…), edit and delete.
- **Light and dark mode**, following the phone's setting. You are always orange; your partner has their own colour.

Money is stored in whole cents/satang, so totals never drift.

## One-time setup (about 10 minutes)

### 1. Create a free Firebase project

1. Go to the [Firebase console](https://console.firebase.google.com) and create a project (Google Analytics is not needed).
2. **Build → Authentication → Get started → Sign-in method →** enable **Anonymous**.
3. **Build → Firestore Database → Create database.** Pick a location near you and start in **production mode**.
4. In Firestore, open the **Rules** tab, replace everything with the contents of [`firestore.rules`](firestore.rules), and click **Publish**.
5. **Project settings (gear icon) → Your apps →** click the **Web** icon (`</>`), register an app (any nickname), and copy the `firebaseConfig` values.

The free Spark plan is far more than two people need.

### 2. Add your keys

```bash
cp .env.example .env.local
```

Fill in `.env.local` with the values from step 5. This file is not committed.

### 3. Run it on your phones

```bash
npm install
npx expo start
```

Install **Expo Go** from the App Store or Google Play on both phones, then scan the QR code
(iPhone: with the Camera app; Android: from inside Expo Go). Both phones need to be on the same Wi-Fi
as the computer, or run `npx expo start --tunnel`.

### 4. Install it for real (optional)

Expo Go is perfect for trying it out. To have Split-X as its own app icon that works without the computer:

- **Android:** `npx eas-cli@latest build -p android --profile preview` builds an APK you can install directly. Free.
- **iPhone:** needs an [Apple Developer account](https://developer.apple.com/programs/) ($99/year), then `npx eas-cli@latest build -p ios` and install through TestFlight.

## Development

```bash
npm test           # balance, split and money logic
npm run typecheck
```

Code layout:

- `src/app/` – screens (Expo Router): home, add/edit expense, settle up
- `src/components/theme.ts` – colours for light and dark mode, and fonts
- `src/lib/balance.ts`, `split.ts`, `money.ts` – the math, with tests in `src/lib/__tests__`
- `src/lib/data.ts` – Firestore reads and writes
- `src/lib/session.tsx` – sign-in and live sync
- `firestore.rules` – who can read and write what

## Known limits

- Sign-in is anonymous and tied to the app install. If you delete the app, rejoin with the invite code; you'll appear as a new person, so settle up first.
- Offline changes are kept while the app is open. If the app is closed before it reconnects, unsent changes can be lost.
- Inspired by [Spliit](https://github.com/spliit-app/spliit) (MIT) and Tricount. No code is copied from either.
