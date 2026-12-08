# 📲 FamilyTime as an Android & iOS App

## ✅ Already done — installable app (no store needed)
FamilyTime is a **PWA**: open the website on any phone and install it.
It gets a home-screen icon, opens full-screen without browser bars, and works offline.

- **Android (Chrome):** open the link → tap **📲 Install App** (in the header) or menu ⋮ → *Install app*.
- **iPhone (Safari):** open the link → **Share ⬆️ → Add to Home Screen**.

Everything (login, search, seats, travel, stay, ID, payment demo, trips) works the same inside the installed app.

## 🏪 For Play Store / App Store later — native wrap with Capacitor
The website is already the app's UI. Capacitor wraps it into real native projects:

```bash
cd FamilyTime
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init FamilyTime in.familytime.app --web-dir=.
npx cap add android        # creates ./android  → open in Android Studio → Build APK/AAB
npx cap add ios            # creates ./ios      → needs a Mac + Xcode → build for App Store
npx cap sync               # run after every website change to refresh the native apps
```
Requirements: Android Studio (free, Windows/Mac) for Android; a Mac with Xcode for iOS
(Apple's rule — iOS apps can only be built on macOS). Store fees: Google Play $25 one-time,
Apple $99/year. `capacitor.config.json` in this folder is already prepared for this.

> Why PWA first? It reaches every friend's phone today via one link, updates instantly,
> and the same code later becomes the store apps — nothing is wasted.
