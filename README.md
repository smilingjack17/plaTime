# plaTime

> Your PlayStation game history, playtime, and trophies in one searchable dashboard.

[![MIT License](https://img.shields.io/badge/license-MIT-8a7cff?style=for-the-badge)](LICENSE)
[![Windows](https://img.shields.io/badge/platform-Windows-0078D4?style=for-the-badge&logo=windows)](#requirements)
[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B-43853d?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)

plaTime (PlayStation Playtime) brings Sony-reported game time and trophy progress into one clear, searchable list. Find a game, compare your hours, check its trophy progress, and explore earned or locked trophies with their artwork when available.

The dashboard includes a five-game artwork spotlight with arrow controls and a library that scrolls inside a frame with sticky column headings. The interface follows the system motion preference.

## Features

- See the PlayStation games and playtime returned for your account.
- Search titles, filter by platform, and sort the game library.
- Review total playtime, recent activity, and most-played games.
- Open a game to see earned, locked, and hidden trophies with trophy artwork when Sony provides it.
- View PlayStation cover art alongside matching games when available.
- Switch between dark and light themes.
- Choose English, Turkish, German, French, Japanese, Spanish, Simplified Chinese, Brazilian Portuguese, Italian, or Korean. English is the default.
- Run it as a local Windows app in your browser. It is not a hosted service.

## Screenshots

<img width="1352" height="1206" alt="image" src="https://github.com/user-attachments/assets/681083c3-1252-497d-b5c1-80c7b92c7396" />

<details>
<summary>Welcome screen and trophy details</summary>

![Welcome screen with controller artwork and guided connection form](<img width="1352" height="1570" alt="image" src="https://github.com/user-attachments/assets/034ef7f2-4b86-4b4b-a1a8-bbecf4043216" />)

![Game trophy details showing progress, filters, and individual trophy artwork](<img width="1364" height="597" alt="image" src="https://github.com/user-attachments/assets/f7e05d55-eada-4596-a9a4-e17b8e0396c9" />)

</details>

## Requirements

- Windows 10 or 11 PC.
- Node.js 20 or later. npm is included with the Node.js installer.
- A current browser such as Edge, Chrome, or Firefox.
- Internet access to install the locked dependency and contact PlayStation services.
- A PlayStation Network account with access to its play-history data.

You do not need Git or command-line experience to use the Windows launcher. Download the repository as a ZIP and extract it to a folder you trust.

## Get started

1. Install [Node.js 20 or later](https://nodejs.org/).
2. Download this repository with **Code → Download ZIP**, then extract it.
3. Double-click `launch-debug.bat` from the folder you want to run. It checks Node.js, installs the locked dependency if needed, starts the local app, and opens the dashboard.
4. In the dashboard, choose **Open PlayStation sign-in** and sign in on Sony's official website.
5. In that same browser session, open Sony's [NPSSO page](https://ca.account.sony.com/api/v1/ssocookie), copy the returned `npsso` value, paste it into the local app, and connect.

Your Sony email, password, and one-time code belong only on Sony's website. The app asks for the NPSSO session token; treat it like a password and never share or publish it. After dependencies are installed, `launch.vbs` starts the app without a console window.

To stop the service, use **Disconnect and exit** or **Exit app**. Closing the browser tab alone does not stop the local service.

## Local operation and privacy

- The app binds to `127.0.0.1` on your computer and chooses an available local port. It is not designed to be hosted, exposed to your LAN, or deployed as a public website.
- The browser sends the NPSSO value to the local Node.js app. The app exchanges it with Sony over HTTPS and keeps session credentials, account details, game history, and trophy data in process memory while it runs.
- The NPSSO and PSN session credentials are not written to app files or browser storage. The theme preference is the only saved browser value; language selection lasts for the current page and resets to English on a new launch.
- The app has no analytics. All scripts and dashboard artwork are served locally. Game and trophy artwork is requested from approved PlayStation image hosts when available.
- Loopback-only operation does not protect against malware or untrusted programs already running under your Windows account. Use a computer you trust and exit the app when finished.

## Data limits

The project uses the community-maintained [psn-api](https://github.com/achievements-app/psn-api) package and undocumented Sony endpoints. Sony may change the endpoints, access rules, response data, or rate limits. Privacy settings, unsynced trophies, and Sony-side tracking may leave games, playtime, dates, trophies, or images missing or inaccurate. A missing trophy set is shown as unavailable rather than as zero trophies.

## Security and responsible use

The current production-dependency audit reported **0 known advisories**. That result and the automated test suite do not prove that the software is free of vulnerabilities; this project has not had a formal third-party penetration test. Read [SECURITY.md](SECURITY.md) for the limits, account-safety guidance, and private reporting instructions.

You are responsible for protecting your computer, PlayStation account, and NPSSO token. Use plaTime at your own risk. This is an unofficial community project and is not affiliated with, endorsed by, or sponsored by Sony Interactive Entertainment or PlayStation. PlayStation names and marks belong to their respective owners.

## Development

Requires Node.js 20 or later. Run `npm ci` to install the locked dependency and `npm test` to run the automated suite.

## License

Released under the [MIT License](LICENSE).

The self-hosted Bricolage Grotesque display font is distributed under its [SIL Open Font License](public/fonts/OFL-bricolage-grotesque.txt).

The self-hosted GSAP 3.15.0 animation library is distributed under the [GSAP Standard License](https://gsap.com/standard-license/).
