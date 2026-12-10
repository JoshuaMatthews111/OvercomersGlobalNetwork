#!/bin/bash
# Sets the mail secrets for the shirt-order-webhook function.
# Run it yourself. It asks for the Zoho APP password (not shown on screen).
set -e
read -r -p "Mailbox to send from (e.g. joshuamatthews@overcomersglobalnetwork.com): " SMTP_USER
read -r -s -p "Zoho app password: " SMTP_PASS; echo
TOKEN=$(security find-generic-password -s "Supabase CLI" -a supabase -w)
/opt/homebrew/bin/python3 -I - "$SMTP_USER" "$SMTP_PASS" "$TOKEN" <<'PY'
import json,sys,urllib.request
u,p,t=sys.argv[1:4]
body=json.dumps([{"name":"SMTP_USER","value":u},{"name":"SMTP_PASS","value":p},{"name":"ORDER_EMAIL_TO","value":"ognmedia2024@gmail.com"}]).encode()
r=urllib.request.Request("https://api.supabase.com/v1/projects/ljmzujrzdhwmvvapajlr/secrets",data=body,method="POST",headers={"Authorization":"Bearer "+t,"Content-Type":"application/json"})
print("done", urllib.request.urlopen(r).status)
PY
