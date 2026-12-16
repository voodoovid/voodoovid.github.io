# Undertow: real text messages (test build)

With this set up, Mara, Juno and the others text your own phone, and when you text back they answer, even with the app closed. Emails and voicemails in the game can send you a short text too.

It takes three accounts: **Twilio** (the phone number), **Cloudflare** (the small server, free) and the **GitHub** repository you already have (it deploys the server for you). Allow about 30 minutes. Nothing here needs a computer with Node installed, but there is a "by hand" route at the end if you prefer.

Nothing secret goes in the repository: keys and your phone number live in GitHub's and Cloudflare's secret stores.

## What it costs

- **Twilio:** a Canadian phone number is about US$1.50 a month, and each text in or out costs about a cent. Twilio wants a US$20 top-up when you upgrade; that lasts a long time at these prices.
- **Cloudflare:** free. The server uses Workers and Durable Objects, both in the free plan.

Twilio's free trial no longer works for this: trial accounts can only send Twilio's own template messages from shared numbers. You need to upgrade (add a card) and buy your own number.

## 1. Twilio: get a number

1. Sign up at [twilio.com](https://www.twilio.com/try-twilio) with your mobile number.
2. In the Console, **Upgrade** the account (Billing) and add US$20.
3. **Phone Numbers > Manage > Buy a number.** Country: Canada. Tick **SMS**. Pick one (a 604 or 778 number feels local). A Canadian number can text Canadian phones without the US carrier registration.
4. Note three things from the Console home page and the number page:
   - **Account SID** (starts with `AC`)
   - **Auth Token** (click to show)
   - **the number**, written like `+16045550123`

Leave the number's messaging settings for now: step 4 fills them in.

## 2. Cloudflare: an account and a token

1. Sign up at [dash.cloudflare.com](https://dash.cloudflare.com/sign-up) (free plan).
2. **Workers & Pages:** open it once and pick a `workers.dev` subdomain if it asks (for example `thomas`). Your server will be `https://undertow-sms.<subdomain>.workers.dev`.
3. Your **Account ID** is on the right of Workers & Pages (or in the dashboard URL). Copy it.
4. **My Profile > API Tokens > Create Token**, use the **Edit Cloudflare Workers** template, select your account, create it, and copy the token.

## 3. GitHub: put the keys in and deploy

In the repository: **Settings > Secrets and variables > Actions > New repository secret.** Add these six:

| Name | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | the token from step 2.4 |
| `CLOUDFLARE_ACCOUNT_ID` | the Account ID from step 2.3 |
| `TWILIO_ACCOUNT_SID` | `AC…` |
| `TWILIO_AUTH_TOKEN` | the Auth Token |
| `TWILIO_FROM` | your Twilio number, `+1604…` |
| `UNDERTOW_ALLOWED_NUMBERS` | **your own mobile**, `+1604…` (more than one: separate with commas) |

The allowed list is a safety catch: the server will only ever text numbers on it.

Then **Actions > Undertow text server > Run workflow**. When it goes green, open the run's log: near the end of the Deploy step is the address, `https://undertow-sms.<subdomain>.workers.dev`. Open that address with `/health` on the end in a browser; it should say `"ok":true`.

The workflow also runs by itself whenever the story or the server changes on `main`, so the server never falls out of step with the app.

## 4. Twilio: send replies to the server

Twilio Console > **Phone Numbers > Manage > Active numbers >** your number > **Messaging configuration**:

- **A message comes in:** Webhook, `https://undertow-sms.<subdomain>.workers.dev/sms`, **HTTP POST**.
- Save.

## 5. In the game

Open Undertow (version 1.1 or later), then **Settings > Real texts (test)**:

1. **Server address:** `https://undertow-sms.<subdomain>.workers.dev`
2. **Your mobile number**, then **Text me a code**.
3. Type the 6-digit code from the text and press **Turn on**.

You get a text saying texts are on. From then on:

- Every text a character sends in the game also comes to your phone, with the sender's name at the start (`MARA (555-0128): …`). Mara's tide line is at the end, as in the app.
- **Reply to answer.** Your reply goes to whoever texted you last. To pick someone, start with their name: `JUNO: who are you?`, `DEX: …`, `VARGA: …` (Dex and Varga get your reply as an email).
- Quick replies come numbered (`Reply 1: …`). Answer `1` or `2`.
- Photos and recordings say "open Undertow": they only exist in the app.
- New emails and voicemails send a short note. Turn that off with **Text me about emails and calls too**.
- `HELP` explains this. `STOP` stops all texts (Twilio's rule); `START` turns them back on.
- **Turn off texts** in Settings stops them and makes the server forget your number.

The app and the server keep the same game. Things you do by text show up in the app next time you open it (it checks every 10 seconds while open).

Quiet hours still apply: nobody new gets in touch between the hours you set, but if you text someone at 1 a.m., they may still answer.

Fast mode works with texts too (handy for testing), but it makes the story text you every few minutes.

## Troubleshooting

- **"This test server only texts numbers on its list"**: your number isn't in `UNDERTOW_ALLOWED_NUMBERS`, or it's written differently. Use `+1` and ten digits, no spaces. Re-run the workflow after changing a secret.
- **No code arrives:** in Twilio, **Monitor > Logs > Messaging** shows every attempt and why it failed.
- **Your replies get no answer:** check step 4, and that the webhook URL ends in `/sms`. Twilio's log shows the server's answer to each incoming text; `403 bad signature` means the Auth Token secret is wrong.
- **"This page isn't allowed to use the text server"**: the game was opened from an address other than `https://voodoovid.github.io`. Change `ALLOWED_ORIGINS` in `wrangler.toml`.
- **The server's own log:** Cloudflare dashboard > Workers & Pages > undertow-sms > Logs.

## By hand, from a computer (instead of step 3)

```sh
cd undertow/server
npm install
npx wrangler login
npx wrangler secret put TWILIO_ACCOUNT_SID
npx wrangler secret put TWILIO_AUTH_TOKEN
npx wrangler secret put TWILIO_FROM
npx wrangler secret put ALLOWED_NUMBERS
npx wrangler deploy
```

## Testing without Twilio

`FAKE_SMS=1` keeps texts in an outbox instead of sending them, and `/dev/outbox` shows it. From the repository root:

```sh
python3 -m http.server 8765 &
cd undertow/server && npm install
npx wrangler dev --port 8787 --var FAKE_SMS:1 --var ALLOWED_NUMBERS:+15550000001 \
  --var ALLOWED_ORIGINS:http://localhost:8765 --var CLIENT_LIVE_MS:4000 &
node test/run.mjs     # needs Playwright
```

The test links a phone, gets Mara's texts, answers her by text with the app closed, picks one of Juno's numbered replies, checks the app shows it all, and checks STOP and Turn off texts.

## How it works

`undertow/engine.js` holds the game's rules (clock, tide, beats, replies). The app uses it, and so does the server, together with `story.js`, so both run the same story. The server keeps one copy of each player's save in a Durable Object. While the app is open it runs the story and sends its save to the server, which texts whatever has arrived. While the app is closed, the server wakes itself (a Durable Object alarm) at the moment the next thing is due, runs the story, and texts it. A text from you goes from Twilio to `/sms`, is handled as a reply, and the answer is texted back after the character's usual pause. When both change the game at once, the server's copy wins and the app takes it.
