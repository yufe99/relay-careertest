# CareerTest Relay — API Documentation

CareerTest Relay gives you one OpenAI-compatible API key for image and video generation models. Change your client's base URL, keep your existing OpenAI SDK, and start generating. Billing is per generation, in USD, deducted from your prepaid balance.

- **Base URL:** `https://relay.careertest.xyz/v1`
- **Auth:** `Authorization: Bearer YOUR_API_KEY`
- **Pricing:** per generation (see [Models & pricing](#models--pricing))

## Quickstart

### 1. Register

Create an account at [relay.careertest.xyz](https://relay.careertest.xyz) with an email address you control and a password. Use the same email when you contact support about top-ups or refunds.

### 2. Top up your balance

Go to **Wallet / Top up** in the console and add funds in USD:

- **Redemption code** — enter a code you received from us and the amount is credited to your balance immediately.
- **WeChat top-up in CNY** (domestic users) — see [人民币充值](#人民币充值熟人国内用户) below; cheaper than card checkout because there are no card fees.
- **Card payment** via Waffo checkout — being enabled; it will appear in the wallet when live. Until then, use a redemption code or WeChat top-up.

Your balance is shown in USD. Each generation deducts the listed price; if a generation fails, the charge is automatically refunded to your balance (see [FAQ](#faq)).

### 3. Create an API key (token)

Go to **Tokens → Add token** and set:

- **Name** — anything that helps you identify where the key is used.
- **Quota limit** — a maximum spend for this key. We strongly recommend setting one, especially for keys used in apps or shared environments.
- **Model limits** (optional) — restrict the key to specific models, e.g. only `image2.6-1k`.
- **IP whitelist** (optional) — restrict the key to your server's IP addresses.
- **Expiry** (optional) — auto-expire keys you only need temporarily.

Copy the key when it is shown and store it somewhere safe. Treat it like a password: anyone with the key can spend your balance. Never commit it to a public repository or ship it in client-side code.

### 4. Make your first request

```bash
curl https://relay.careertest.xyz/v1/images/generations \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "image2.6-1k",
    "prompt": "A lighthouse at dawn, calm sea, soft golden light",
    "size": "1024x1024",
    "n": 1
  }'
```

A successful response returns the generated image URL(s) in the standard OpenAI images format. Download and store the file promptly — result URLs may expire.

## Models & pricing

All prices are in **USD, per generation**, charged on success. Failed generations are automatically refunded to your balance.

| Model | Type | Price |
|---|---|---|
| `image2.6-1k` | Image generation, 1K | $0.026 / image |
| `happywan-480p` | Video generation, 480p | $0.25 / video |
| `happywan-480p-short` | Video generation, 480p, short | $0.25 / video |
| `happywan-720p` | Video generation, 720p | $0.38 / video |
| `happywan-720p-short` | Video generation, 720p, short | $0.38 / video |
| `happywan-1080p` | Video generation, 1080p | $0.68 / video |
| `happywan-1080p-short` | Video generation, 1080p, short | $0.68 / video |

Prices may change; the price shown in the console pricing page at the time of your request is the price charged.

## Image generation

`POST /v1/images/generations` — OpenAI-compatible.

### curl

```bash
curl https://relay.careertest.xyz/v1/images/generations \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "image2.6-1k",
    "prompt": "Product photo of a ceramic mug on a white background, studio lighting",
    "size": "1024x1024",
    "n": 1
  }'
```

### Python (OpenAI SDK)

```python
from openai import OpenAI

client = OpenAI(
    base_url="https://relay.careertest.xyz/v1",
    api_key="YOUR_API_KEY",
)

result = client.images.generate(
    model="image2.6-1k",
    prompt="Product photo of a ceramic mug on a white background, studio lighting",
    size="1024x1024",
    n=1,
)

print(result.data[0].url)
```

Submit one image per request (`n: 1`); the listed price is per generation.

## Video generation (async)

Video generation is asynchronous: submit a job, poll for its status, then download the result when it succeeds. A job typically takes from tens of seconds to a few minutes depending on resolution and queue load.

> **Beta note:** The video endpoints below are the interface our own apps use. Response field names can vary slightly by model, so the Python example checks the common variants (`id` / `task_id`, `result_url` / `url` / `video_url`). If a response shape differs, log the full body (never your API key) and contact hello@careertest.xyz.

### 1. Submit a job

```bash
curl https://relay.careertest.xyz/v1/video/generations \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "happywan-720p",
    "prompt": "A drone shot gliding over a misty pine forest at sunrise"
  }'
```

Response:

```json
{
  "id": "task_xxxxxxxx",
  "status": "queued"
}
```

### 2. Poll for status

```bash
curl https://relay.careertest.xyz/v1/video/generations/task_xxxxxxxx \
  -H "Authorization: Bearer YOUR_API_KEY"
```

Poll every 5–10 seconds. Statuses progress through queued/processing to a terminal state: success (with the result video URL) or failure (charge automatically refunded to your balance).

### 3. Download the result

When the job succeeds, download the video from the returned URL promptly and store your own copy — result URLs may expire.

### Python

```python
import time
import requests

BASE = "https://relay.careertest.xyz/v1"
HEADERS = {"Authorization": "Bearer YOUR_API_KEY"}

# 1. Submit
resp = requests.post(
    f"{BASE}/video/generations",
    headers=HEADERS,
    json={
        "model": "happywan-720p",
        "prompt": "A drone shot gliding over a misty pine forest at sunrise",
    },
    timeout=60,
)
resp.raise_for_status()
body = resp.json()
task_id = body.get("id") or body.get("task_id") or body.get("data", {}).get("id")

# 2. Poll
while True:
    resp = requests.get(f"{BASE}/video/generations/{task_id}", headers=HEADERS, timeout=60)
    resp.raise_for_status()
    data = resp.json()
    body = data.get("data") if isinstance(data.get("data"), dict) else data
    status = body.get("status")
    if status in ("succeeded", "success", "completed"):
        print("Video URL:", body.get("result_url") or body.get("url") or body.get("video_url"))
        break
    if status in ("failed", "failure", "error"):
        raise RuntimeError(f"Generation failed (charge refunded): {data}")
    time.sleep(8)
```

Terminal statuses are a success variant (`succeeded` / `success` / `completed`) with the result URL, or a failure variant (`failed` / `failure` / `error`) with the charge refunded.

## Errors

| HTTP | Meaning | What to do |
|---|---|---|
| `401` | Invalid, expired, or missing API key | Check the `Authorization: Bearer ...` header; create a new token if yours expired or was revoked. |
| `402` | Insufficient balance (or token quota limit reached) | Top up in the console, or raise/remove the token's quota limit. |
| `429` | Rate limit exceeded | Slow down and retry with exponential backoff. Avoid submitting many video jobs at once. |
| `502` | Upstream generation service error | Retry after a short wait. If the generation failed, the charge is automatically refunded to your balance. Persistent 502s: check the console announcements, then contact hello@careertest.xyz. |

Error responses include a message describing the problem. Log the full response body when debugging — and never log your API key.

Retry guidance: retry `429` and `502` with backoff (e.g. 2s, 5s, 15s). Do not blindly retry a video submission that timed out on your side — the job may already be running and billed; check your usage log in the console first.

## FAQ

**How am I charged?**
Per generation, in USD, from your prepaid balance: $0.026 per `image2.6-1k` image, $0.25–$0.68 per HappyWan video depending on resolution. There is no subscription.

**What if a generation fails?**
The charge is automatically refunded to your balance. You only pay for successful generations.

**Can I get a refund of my balance?**
Unused balance can be refunded within 14 days of top-up. Balance that has already been spent on successful generations is not refundable. Contact hello@careertest.xyz to request a refund.

**How fast is top-up credited?**
Redemption codes credit immediately. WeChat top-ups credit after we confirm your transfer. Card payments via Waffo (being enabled) will credit once the payment is confirmed, normally within a few minutes.

**My API key leaked. What do I do?**
Delete or disable the token in the console immediately — that stops all further spend on it — then create a new one. Set a quota limit and IP whitelist on the replacement. Spend that occurred before you disabled the key cannot be reversed, which is why per-token limits matter.

**Can I use my existing OpenAI SDK / tools?**
Yes. Point the client's base URL to `https://relay.careertest.xyz/v1` and use your CareerTest Relay key. The image endpoint follows the OpenAI images API shape.

**How long are result URLs valid?**
Treat them as temporary. Download generated images and videos to your own storage as soon as they are ready.

**Is there a rate limit?**
Yes, per account/token, to keep the service stable for everyone. If you receive `429`, back off and retry. If you need higher throughput, contact hello@careertest.xyz.

**Do you offer an SLA?**
No. The service is provided as-is without an uptime guarantee. Generation depends on upstream providers; if a job fails, you are not charged.

## Terms summary

This is a plain-language summary; the full terms in the console govern.

- **Acceptable use.** Do not generate illegal, infringing, sexually explicit, or otherwise harmful content, and do not use the service to harass, defraud, or impersonate others. Prompts may be screened, and violating requests may be blocked.
- **No resale of access.** Keys are for your own use. Do not resell, share publicly, or redistribute API access or tokens.
- **Account responsibility.** You are responsible for activity under your account and keys, including spend from a leaked key until you disable it.
- **Billing.** Prepaid, per generation, in USD. Failed generations are auto-refunded to balance. Unused balance is refundable within 14 days of top-up; spent balance is not.
- **Enforcement.** Accounts that abuse the service or violate these terms may be suspended or terminated; in cases of abuse, remaining balance may be forfeited.
- **Availability.** Provided as-is, no SLA or uptime guarantee. Models and prices may change; the console pricing page shows current prices.
- **Your content.** You are responsible for the prompts you submit and for how you use generated outputs, including checking them before publication.

## 人民币充值（熟人/国内用户）

站点按美元计价。熟人或国内用户可加微信人民币充值，比网站刷卡划算（网站结账有手续费）。扫码加好友，备注注册邮箱，转账后额度到账（兑换码或后台直充）。

![WeChat QR code](wechat-qr.png)

Domestic users: scan the QR code to add us on WeChat and top up in CNY — cheaper than card checkout (no card fees). Please note your registration email.
