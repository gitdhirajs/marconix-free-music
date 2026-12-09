# MarconiX

MarconiX is a free Spotify-style music web app powered by live internet radio.
It connects listeners to stations across 212 countries with no subscription,
account, or credit card required.

Live site: https://macronix.ai.studio/

## Features

- Search artists, songs, genres, countries, and radio stations.
- See what is playing live and switch stations when a song ends.
- Browse global and regional charts.
- Save liked songs, followed artists, and playlists locally in the browser.
- Explore a live radar of songs playing around the world.
- Use a responsive dark interface on desktop and mobile.

## Run locally

Requirements: Node.js 20 or newer.

~~~bash
npm install
npm run dev
~~~

Open the local URL shown by Vite. For a production build:

~~~bash
npm run build
npm start
~~~

## Project structure

| Path | Purpose |
|---|---|
| src/ | React interface, player, radio catalog, and live tracking features. |
| server.ts | Express server, radio discovery, relays, and API routes. |
| public/ | Icons, manifest, and static assets. |
| deploy-oracle-cloud.sh | Oracle Cloud setup and service deployment. |
| README-ORACLE-CLOUD.txt | Short Oracle hosting guide. |

## Deployment

The application is designed to run continuously on Oracle Cloud. See
README-ORACLE-CLOUD.txt for the Ubuntu setup, HTTPS option, firewall ports, and
service log commands.

## Feedback

Open a GitHub issue for broken stations, missing countries, or feature requests.
