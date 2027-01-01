# TicketName demo

A Malaysian event ticketing demo. Fans buy tickets and can resell only tickets bought here, at face value or less. All events, people and payments are fictional. Two events use numbered seats on illustrative layouts of TM National Stadium and Unifi Arena in Bukit Jalil. These are not the venues' official seating plans.

## Set up Supabase

1. Create a project at supabase.com. Choose the Singapore region.
2. Create the tables, from this folder:
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```
   Without a terminal: open the SQL Editor and run the files in `supabase/migrations`, in order.
3. In Project Settings > API Keys, copy the project URL, publishable key and secret key.

## Set up Vercel

1. Push this folder to a GitHub repository and import it in Vercel.
2. Before the first deploy, add the four variables from `.env.example`. For `DEMO_PASSWORD`, use a long random string.
3. Deploy, open the site on your phone and tap **Reset demo**. The demo logins are created the first time you switch to each one.

Anyone with the link can switch accounts and reset the demo, so never use this Supabase project for real data.

## Run locally

Needs Docker and Node 22.

```bash
npm install
npm run db:start                # prints the local URL and keys
cp .env.example .env.local      # fill in with the values printed above
npm run dev
```

## Tests

Both wipe and reseed the database in `.env.local`, so they are for the local one.

```bash
npm test                        # ticket rules, including simultaneous purchases
npx playwright install chromium # once
npm run test:e2e                # the full demo in a browser, including the camera
```
