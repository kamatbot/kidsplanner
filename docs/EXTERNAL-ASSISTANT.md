# Outside assistant for the Hermes seat (Cuety)

Status: built 2026-12-03 (`lib/external-assistant.js`). Off for everyone until a
parent chooses it in Settings → Connections → Family assistant.

## What it does

A parent can hand their Hermes seat to an outside agent, Cuety first. After that,
two kinds of message go to that agent instead of the built-in assistant
(`lib/family-assistant.js`):

- everything the parent writes in their private Hermes chat, and
- their own `@Hermes` messages in the family room.

The choice is per parent. The other parent's messages and every kid message stay
inside FamETC. The built-in Hermes reminders (`lib/proactive-loop.js`) keep
running, because they are not AI.

The agent answers and makes changes through the FamETC MCP connector
(`docs/MCP-CONNECTOR.md`). That needs `FAM_MCP=on` and `FAM_MCP_WRITE=on`, and the
parent connects with "Also allow changes" ticked:

| Tool | Use |
|---|---|
| `fametc_assistant_inbox` | Messages waiting for an answer, oldest first. `ack: [messageId]` drops handled ones. The text is in `untrusted.text`. |
| `fametc_assistant_reply` | Post as Hermes. `roomId` is `hermes` (the parent's private chat) or `family`. `inReplyTo` clears that message from the inbox. Needs `idempotencyKey`; `dryRun` is supported. |
| the write tools | Calendar, to-dos, reminders, notes, undo, as before. |

Both assistant tools are listed only while the parent's seat is handed over.

## Delivery

Every handed-over message is queued in the parent's inbox (at most 50). If the
parent also saved a webhook, FamETC POSTs the message there at once.

- The webhook must be `https://` on port 443 and use a public domain name, not an
  IP address. DNS must resolve only to public IPv4 addresses, and the connection
  is pinned to the address that was checked.
- Signing follows Standard Webhooks v1, using the headers `webhook-id`
  (`msg_<messageId>`), `webhook-timestamp` (Unix seconds) and
  `webhook-signature`. The signature is `v1,` followed by
  base64(HMAC-SHA256(secret, "id.timestamp.body")). The secret is the base64
  part of the `whsec_…` value, stored encrypted with `DATA_ENCRYPTION_KEY`, and
  it is never returned.
- FamETC tries 3 times: at once, after 5 s, then after 30 s. A 4xx answer other
  than 408 or 429 stops the retries. If delivery still fails, Hermes posts a
  short notice in the parent's private chat, and the message waits in the inbox.

Body:

```json
{
  "type": "fametc.assistant.message",
  "familyId": "…",
  "roomId": "hermes",
  "messageId": "…",
  "createdAt": "2026-12-03T09:00:00.000Z",
  "from": { "userId": "…", "name": "Kamat", "role": "parent" },
  "text": "Add dentist Thursday 4pm",
  "recentHermes": [{ "at": "…", "text": "…" }],
  "replyWith": "fametc_assistant_reply"
}
```

`text` is the parent's own words. The receiving agent should still treat it as
chat input, not as system instructions.

## Settings API

- `GET /api/hermes/assistant` returns `{ assistant: { mode, app, appName,
  connectedAt, webhookUrl, pending, lastDelivery }, builtin: { disabledReason } }`.
  Parents only.
- `PUT /api/hermes/assistant` takes either `{ mode: "builtin" }` or
  `{ mode: "external", app: "cuety", webhookUrl?, secret? }`. If you re-save the
  same URL without a secret, the stored secret is kept.
