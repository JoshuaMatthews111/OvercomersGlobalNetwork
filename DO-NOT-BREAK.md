
## Crossover ticket party details (2026-12-07)
`event_tickets` now has `city`, `adults` (default 1), `children` (default 0).
`claim_event_ticket(p_slug,p_name,p_email,p_phone,p_city,p_adults,p_children)` is the ONLY
overload (the old 4-arg one was dropped so PostgREST does not see two candidates). Same email
again keeps the ticket and fills in blanks. find/get/list_event_tickets all return the three
fields. Website form requires city and has adult/child pickers; ticket page + saved picture
show "2 adults · 1 child · from City"; door list has From/Party columns. Verify: claim on
the site with city + 2 adults → ticket shows the party line → door list shows city.
