# BP Glow — AI glow-up app ($1.99/mo)

Next.js 15 (App Router) full-stack app: auth, Postgres, Stripe subscriptions, Claude vision AI, and the ZAVEON464 lifetime promo.

## Run locally (2 minutes)

```bash
npm install
cp .env.example .env.local      # set NEXTAUTH_SECRET + ANTHROPIC_API_KEY at minimum
npm run dev                     # http://localhost:3000
```

No database setup needed locally: with `DATABASE_URL` empty, an embedded Postgres (PGlite) is stored in `./.data`. Tables are created automatically on first request.

## Tests

```bash
npm run test:promo                                  # promo logic, 12-way race on 10 passes
npm run build && npm start &                        # then:
BASE=http://localhost:3000 node scripts/test-e2e.mjs   # 25 end-to-end API checks
```

## Deploy

Any Node host (Vercel, Railway, Render, Fly). Set `DATABASE_URL` to a real Postgres (Neon / Supabase / RDS) — the embedded DB is for dev only. Set `NEXTAUTH_URL` to your https domain.

## API keys you need

| Feature | Env vars | Without it |
|---|---|---|
| Face, skincare, fridge, grocery, fitness, Glow-Up Plan, chat | `ANTHROPIC_API_KEY` | Clear "AI is not configured" message (no fake answers) |
| Hairstyle try-on (photo edit) | `OPENAI_API_KEY` | "Preview not configured" message |
| $1.99/mo subscription + 7-day trial | `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` | Checkout shows "Payments not configured" |
| Google / Apple sign-in | `GOOGLE_CLIENT_ID/SECRET`, `APPLE_ID/SECRET` | Buttons are hidden |
| Password reset email | `RESEND_API_KEY`, `EMAIL_FROM` | Reset link printed in server log (dev) |
| Promo admin | `ADMIN_EMAILS` | Nobody can modify the promo |

**Stripe setup:** create a Product with a recurring $1.99/month Price → `STRIPE_PRICE_ID`. Add a webhook to `https://YOUR_DOMAIN/api/stripe/webhook` for `customer.subscription.created/updated/deleted` → `STRIPE_WEBHOOK_SECRET`. Enable the Customer Portal in Stripe settings. Card data never touches this server.

## ZAVEON464 lifetime promo

- Seeded automatically: 10 max redemptions. Case-insensitive (stored uppercase).
- Redeem at sign-up or on the Profile/paywall. Live counter: "Lifetime Passes Remaining: X/10".
- Enforced in Postgres (`lib/promo.js`): one transaction locks the promo row (`SELECT … FOR UPDATE`), conditionally increments, flips `active=false` at 10, inserts the redemption, and sets `users.lifetime_premium`. Also guarded by `CHECK (redeemed_count <= max_redemptions)` and `UNIQUE (code, user_id)`, so no race, device or repeated request can exceed 10 or redeem twice.
- Lifetime premium is a flag on the user, separate from Stripe, so price/plan changes never affect it. Any running subscription is cancelled on redemption, and lifetime users are blocked from checkout.
- Admin only (`ADMIN_EMAILS`): `GET /api/admin/promo?code=ZAVEON464` shows redeemers + timestamps; `POST /api/admin/promo {"code":"ZAVEON464","maxRedemptions":20}` or `{"resetCount":true}` or `{"active":false}`.

## Privacy & safety built in

- Photos are optional, need a consent checkbox, are resized on-device, analyzed in memory and **never stored**. Only text results are saved; users can delete them or their whole account in Profile.
- AI system prompt forbids diagnosing skin conditions, rating looks, extreme diets/exercise; recommends a dermatologist for concerning issues. Face shape is labeled an estimate; body avatar is labeled illustrative; grocery prices are labeled estimates.
- Location is only used when the user taps 📍, rounded to ~10 km.

## Structure

```
app/            pages (Home, Face, Skincare, Fitness, Nutrition, Profile, Chat, onboarding, auth)
app/api/        register, password-reset, me, ai/[feature], chat, hair-preview, plan, workouts,
                analyses, promo, admin/promo, stripe/{checkout,portal,webhook}, auth
lib/            db (pg / PGlite), schema, auth, ai, features (prompts), promo, stripe
components/     Shell (bottom nav), ui (paywall, promo box, photo picker, loaders), forms
```

## Not included (next steps)

- Native iOS/Android apps with Apple/Google in-app purchases. This is a mobile-first web app installable as a PWA; for app stores, wrap it (e.g. Capacitor) and add RevenueCat, reusing `isPremium()` in `lib/auth.js`.
- Rate limiting on sign-up / AI routes (add Upstash or your host's limiter before launch).
- Live store prices (needs a retailer API; prices are clearly marked as estimates until then).
