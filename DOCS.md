# Away Reply Bot Documentation

## What this bot does

This is a Node.js ES modules WhatsApp bot brain service for CookMyBots managed WhatsApp transport.

Its purpose is to automatically answer incoming WhatsApp messages when the owner is unavailable. It uses this exact owner knowledge as the only source of truth:

"A Whatsapp bot that would automatically reply my chat when am not online tell them this user is unavailable kindly call him"

For every routed WhatsApp message, the bot asks the CookMyBots AI Gateway to generate a short, polite WhatsApp-native response. The response should communicate that the user/owner is unavailable and ask the sender to kindly call him.

## Public behavior

There are no slash commands, menus, sales flows, support flows, moderation commands, or fixed FAQ maps.

Public capability:

1) Natural WhatsApp message
What it does: The sender can send any WhatsApp message. The bot replies naturally using AI, based only on the owner’s unavailable/call instruction.
Required parameters: A routed CookMyBots WhatsApp message payload with sender/chat fields and optional text.
Example: User says "Are you there?". Bot replies with a short message explaining that the owner is unavailable and asking the sender to kindly call him.

## Endpoint

CookMyBots calls:

POST /webhook/cookmybots/whatsapp

The endpoint verifies the `X-CookMyBots-Webhook-Secret` header using `CMB_WHATSAPP_WEBHOOK_SECRET`.

It accepts managed WhatsApp payload fields such as `projectId`, `platform`, `source`, `from`, `chatId`, `senderId`, `participantJid`, `text`, `messageId`, `isGroup`, `groupId`, `pushName`, `messageType`, `timestamp`, and `raw`.

It returns:

{ "ok": true, "reply": "..." }

## Environment variables

1) PORT
Optional. Server port. Default: 3000.

2) CMB_WHATSAPP_WEBHOOK_SECRET
Required for production. Used to verify CookMyBots managed WhatsApp webhook requests.

3) COOKMYBOTS_AI_ENDPOINT
Required for AI replies. This must be the CookMyBots AI Gateway base URL, for example `https://api.cookmybots.com/api/ai`. Do not include `/chat`.

4) COOKMYBOTS_AI_KEY
Required for AI replies. Sent as `Authorization: Bearer ...` to the CookMyBots AI Gateway.

5) AI_TIMEOUT_MS
Optional. AI request timeout in milliseconds. Default: 600000.

6) AI_MAX_RETRIES
Optional. Number of retry attempts for AI gateway failures. Default: 2.

7) CONCURRENCY
Optional. Runtime concurrency hint. The service still enforces conservative AI backpressure to protect memory.

## WhatsApp transport model

This project is WhatsApp-only and is only the bot brain.

CookMyBots manages WhatsApp connection, phone pairing, sessions, QR fallback, message receipt, and message delivery. This service does not use WhatsApp Cloud API credentials and does not require WhatsApp provider tokens.

## AI behavior and limitations

The bot does not call OpenAI directly. It only calls the CookMyBots AI Gateway.

The bot only knows the owner’s unavailable/call instruction. If a sender asks for a name, phone number, schedule, location, reason for being offline, business information, price, product, policy, menu, support detail, or any other missing fact, the bot should clearly say the owner has not provided that detail yet and restate the unavailable/call instruction where appropriate.

## Setup

1) Install dependencies:

npm install

2) Create `.env` from `.env.sample`.

3) Configure the CookMyBots webhook secret and AI Gateway values.

4) Run locally:

npm run dev

5) Build for deployment:

npm run build

6) Start production:

npm start
