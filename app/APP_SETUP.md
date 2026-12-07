# Message In A Bottle: Android app setup

The Android app is a **Trusted Web Activity**: it opens https://bottle.alphaca.app full screen inside Chrome, with no browser
bar. The website's notifications and ads work inside the app as they are. When you change the website, the app shows the
change straight away. You only rebuild the app to change its name, icon, colours or version.

The build works like Boon Quest's: GitHub Actions builds a signed `.aab` and you upload it to Play Console.

> The GitHub build works (first successful build: run #2). Bubblewrap needs the old `tools/` SDK layout, which the
> workflow links to `cmdline-tools/latest` on GitHub's machines.

## 1. Add the signing key to GitHub (once)
In github.com/arrowhead-vip/message-in-a-bottle > Settings > Secrets and variables > Actions > New repository secret:

| Name | Value |
|------|-------|
| `ANDROID_KEYSTORE_BASE64` | the whole contents of `keystore-base64.txt` |
| `ANDROID_KEYSTORE_PASSWORD` | the password from `Bottle signing key details.txt` |

Keep `bottle-upload.keystore` and its password somewhere safe outside GitHub. Losing them means asking Google to reset the
upload key before you can update the app.

## 2. Build
Actions tab > **Build Android app** > Run workflow. When it's done, download **bottle-android** from the run's Artifacts and
unzip it to get `bottle-1.0.N-signed.aab`. Every later push that changes `app/` builds a new one with a higher version number.

## 3. Create the app in Play Console
- Create app: name **Message In A Bottle**, App, Free.
- App content forms:
  - **Privacy policy:** https://bottle.alphaca.app/privacy.html
  - **Ads:** Yes, the app contains ads (AdSense, once you turn it on).
  - **Target audience:** 18 and over only.
  - **Content rating:** answer that users can talk to each other anonymously (user-generated content) and that content is
    moderated automatically.
  - **Data safety:** see the answers below.
- Test and release > Testing > **Internal testing** (or Closed testing) > Create release > upload the `.aab`.

## 4. Connect the app to the website (makes it open full screen)
After the first upload, go to Test and release > **App integrity** > App signing, and copy the **SHA-256 certificate
fingerprint** of the *App signing key*. Send it to Claude, or add it yourself in `wrangler.jsonc` to `ASSETLINKS_SHA256`
(comma-separated, after the upload key's fingerprint that's already there). Until then the app opens with a small browser bar
at the top. That's the only difference.

Check it worked: https://bottle.alphaca.app/.well-known/assetlinks.json should list both fingerprints.

## 5. Notifications
`enableNotifications` is on, so the app shows the website's "something washed up" notifications as its own. On Android 13+
the app asks permission the first time someone turns on **Notify me**.

## Data safety form (what the app actually does)
- **Data collected:** App activity → *Other user-generated content* (messages, deleted within about a day); Device or other IDs
  (the random device ID made by the app). Both used for **App functionality** and **Fraud prevention, security and compliance**.
- **Shared with third parties:** only through Google AdSense for advertising, once ads are on.
- **Encrypted in transit:** Yes (HTTPS).
- **Users can request deletion:** Yes, by email (privacy page). Messages delete themselves within a day.
- Not collected: name, email, phone, contacts, photos, precise location, health, financial info.
  (The country is worked out from the connection for help lines but not stored.)

I'm not a lawyer. Have someone review the policy and store answers before a public launch.
