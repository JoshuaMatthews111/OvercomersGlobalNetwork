
## Crossover ticket party details (2026-12-07)
`event_tickets` now has `city`, `adults` (default 1), `children` (default 0).
`claim_event_ticket(p_slug,p_name,p_email,p_phone,p_city,p_adults,p_children)` is the ONLY
overload (the old 4-arg one was dropped so PostgREST does not see two candidates). Same email
again keeps the ticket and fills in blanks. find/get/list_event_tickets all return the three
fields. Website form requires city and has adult/child pickers; ticket page + saved picture
show "2 adults · 1 child · from City"; door list has From/Party columns. Verify: claim on
the site with city + 2 adults → ticket shows the party line → door list shows city.

## Crossover celebrant flyers (2026-12-08)
- Templates: public/images/events/crossover/templates/person.webp and roster.webp. Finished flyers: public/images/events/crossover/celebrants/<slug>.jpg and celebrants-list.jpg.
- How they are made: Codex CLI image edit (`codex exec -i person.webp -o out.txt "<prompt>"`; put `-o` after `-i` or the prompt is eaten as an image path), then `scripts/crossover-flyer-fix-qr.py <in> <qr.png> <out>` pastes a REAL QR (node qrcode lib, link https://overcomersglobalnetwork.com/events/crossover/) over the AI-drawn fake one. Never ship a flyer without the QR fix.
- Posted 2026-12-08 as Joshua in the app rooms "Overcomers Global Network" and "Crossover Congratulations" (image attachments in chat-attachments bucket) and as a 10-photo Facebook post on Joshua Grace Matthews.
- New registrant → make a person flyer, add to Facebook/TikTok/rooms. Re-make the list flyer when the roster changes.
- AUTOMATIC since 2026-12-09: launchd job com.ogn.crossover-flyers (every 10 min, ~/Library/LaunchAgents/com.ogn.crossover-flyers.plist) runs scripts/crossover-auto-flyers.py on the Mac mini. New ticket (event_tickets.flyer_path null) → Codex makes the person flyer → real QR pasted → posted as Joshua in both rooms → flyer_path set → list flyer remade (posted to rooms at every multiple of 8) → repo committed and pushed. Log: ~/Library/Logs/crossover-flyers.log. Needs: Codex CLI signed in, keychain item "Supabase CLI", Homebrew python3 with Pillow. Facebook and TikTok are still posted by hand.

- The launchd job `com.ogn.crossover-flyers` MUST run `/opt/homebrew/bin/python3` (has Pillow). `/usr/bin/python3` has no PIL and the QR fix step fails (broke 2026-12-09, fixed).
- Crossover shirts: Stripe payment link `plink_1UkwDFJxIpzb2nsmA57BGTcw` (https://buy.stripe.com/7sYbJ2d0e9Xz9g5bg5co00f) → Stripe webhook `crossover-shirt-orders` → edge function `shirt-order-webhook` (verify_jwt off; it re-fetches the session from Stripe with STRIPE_SECRET_KEY) → row in `public.shirt_orders` + message in the Crossover Congratulations room. Do not delete the link, webhook, function, or table.
- Shirt store on the website (2026-12-09): `/store/shirts` page, "Crossover Shirts" tab link on `/store`, `ShirtOfferCard` on `/events/crossover` (#shirts) and under the ticket on `/events/crossover/ticket`. All facts live in `src/components/CrossoverShirts.tsx` (buy link, phone, prices). Verify: ticket page still renders the QR + Save button, and the shirt card shows below it.

- Shirt CART (2026-12-10): `/store/shirts` has a real cart (`src/components/ShirtCart.tsx`). Each line = design + color (White/Black/Pink) + size (Kids Small $20, Adult S–XL $30, 2X–5X $35) + qty, saved in localStorage `ogn-shirt-cart-v1`. Checkout POSTs to edge function `shirt-checkout` in the OGN APP project (ljmzujrzdhwmvvapajlr, verify_jwt off) which re-prices every line SERVER-side and returns a Stripe Checkout URL (metadata.source=ogn-shirt-cart). `shirt-order-webhook` accepts that source as well as the old payment link. All "Buy your shirt" buttons now go to `/store/shirts#shop`. Verify: add 2 different shirts → cart shows 2 lines with color+size → Checkout opens Stripe listing each line (do NOT pay). Do not point the cart at NEXT_PUBLIC_SUPABASE_URL (different project).
