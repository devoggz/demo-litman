# LITMAN Technologies

Online store for LITMAN Technologies, Kakamega. Customers browse products in KES and order on WhatsApp.

## What we offer

- Phones and phone accessories
- Laptops, desktops, printers and their accessories
- Electronics and electricals
- Movies, series, music and documentaries
- Computer and laptop repair

We offer **free delivery countrywide**.

## Visit us

Ambwere Plaza, ground floor, Cannon Awori Street, Kakamega, next to Equity Bank and Premier Building.

WhatsApp: [+254 747 896 429](https://wa.me/254747896429)

## Features

- Product catalogue with category, brand, price and search filters
- One-tap **Buy now** ordering through WhatsApp
- Cart, wishlist and customer accounts
- Admin area for products and orders

## Stack

Next.js 15, TypeScript, Tailwind CSS, Prisma, PostgreSQL (Neon), deployed on Vercel.

## Getting started

```bash
npm install
cp .env.example .env    # fill in the values
npm run db:migrate
npm run db:seed
npm run dev
```

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `DIRECT_URL` | Direct (non-pooled) connection for migrations, optional |
| `AUTH_SECRET` | Session signing secret, 32 characters or more |

Create an administrator with `npm run make-admin`.

## Shop addresses

| Address | Shows |
| --- | --- |
| `/shop` | All products |
| `/shop/laptops` | One category |
| `/shop?brand=hp` | One brand |

## Deployment

Set the variables above in Vercel and push to the production branch. Production builds apply database migrations automatically.
