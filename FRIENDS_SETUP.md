# Turning on friends play for the GitHub site

On claude.ai the game uses Claude's own services for realms, live friends, campfires, letters and cloud saves.
The GitHub site can't use those, so it uses a free Firebase project instead. Everything in the game is already built for it.
It only needs your own Firebase project and its web config.

Firebase's free plan (Spark) is enough for a few friends and needs no card.

## Steps (about 10 minutes)

1. Open https://console.firebase.google.com, sign in with Google, and choose **Create a project**. Name it something like `emberreach`. Google Analytics can be turned off.
2. In the left menu open **Build > Authentication**, choose **Get started**, then on **Sign-in method** turn on **Anonymous** and save. Friends then play without making an account.
3. Still in Authentication, open **Settings > Authorized domains** and add `thelegendofshmoe-cmd.github.io`.
4. Open **Build > Realtime Database** and choose **Create database**. Pick the location closest to you and start in **locked mode**.
5. In Realtime Database open the **Rules** tab, replace everything with the contents of `database.rules.json` from this repo, and choose **Publish**.
6. Open **Project settings** (the gear), and under **Your apps** add a **Web** app (the `</>` button). Name it `Emberreach` and skip Firebase Hosting.
7. Copy the `firebaseConfig` it shows. Check that it has a `databaseURL` line. If it doesn't, copy the address shown at the top of the Realtime Database page and add it as `databaseURL`.
8. Put that config in `firebase-config.js` in this repo, in place of `null`, or send it to Claude to add.

The web config is not a password. Firebase expects it to sit in the page, and the rules in `database.rules.json` decide who can read and write what.

## What the rules allow

- Each player's cloud save can only be read and written by that player.
- Hero cards (campfires) can be read by signed-in players, one realm at a time, and only written by their owner.
- Letters and gifts can only be read by the friend they're addressed to.
- Live play in a realm is shared with everyone who has that realm code, the same as on claude.ai.

## Good to know

- Each phone or browser gets its own anonymous player. Use **Copy hero code** and **Load hero code** under "Move your hero" in the game menu to move a hero to another device.
- Clearing the browser's site data starts a new anonymous player there. The hero on that device is still in its local save.
- Heroes made on claude.ai and on the GitHub site live in different places. Move one across with the hero code.
