# SumUp: Google Pay / Apple Pay testen

Die direkte Wallet-Integration ist in `MenuWalletButtons.tsx` + `sumup-process-wallet-checkout` umgesetzt. **Nicht** über `payment-methods` prüfen: Der Endpoint liefert weiterhin nur `card`, das ist bei der direkten Integration erwartet.

## Voraussetzungen

- Frontend ist auf `https://immanuel-cafe.de` deployed (Coolify baut `main`). Netlify-PR-Previews funktionieren **nicht** für Apple Pay, weil die Domain dort nicht registriert ist.
- `VITE_GOOGLE_PAY_MERCHANT_ID` ist im Production-Build gesetzt (Coolify).
- Google Pay: Chrome/Android (oder Desktop-Chrome) mit einer Karte im Google-Konto, Domain `immanuel-cafe.de` ist bei Google Pay API freigegeben.
- Apple Pay: Safari auf iPhone/Mac mit Karte in Wallet, Domain `immanuel-cafe.de` ist im SumUp-Dashboard unter **Einstellungen → Für Entwickler → Zahlungs-Wallets** eingetragen und die Verifizierungsdatei ist live.
- Kein Provider-Wechsel nötig; das Karten-Widget bleibt für normale Kartenzahlungen aktiv.

## Test mit echtem Betrag

1. Auf dem Zielgerät `https://immanuel-cafe.de/cafe/menu` öffnen.
2. Ein günstiges Produkt in den Warenkorb legen, z. B. **Trinkpäckchen (0,50 €)**. 0-€-Produkte gehen nicht, weil der Checkout einen Betrag > 0 verlangt.
3. Zur Kasse gehen. Über dem Karten-Widget müssen jetzt **Google Pay** (Chrome/Android) bzw. **Apple Pay** (Safari) erscheinen.
4. Google Pay: Button tippen, Karte wählen, Zahlung bestätigen.
5. Apple Pay: Button tippen, Face ID/Touch ID, Zahlung bestätigen.

## Erwartetes Ergebnis

- Erfolgsseite mit Bestellnummer, Warenkorb ist geleert.
- Bestellung erscheint im Admin unter Bestellungen.
- In SumUp erscheint die Transaktion mit `entry_mode: GOOGLE_PAY` bzw. `APPLE_PAY`.
- Im Supabase-Dashboard unter Edge Functions → Logs taucht `sumup-process-wallet-checkout` ohne Fehler auf.

## Negativtests

- **Abbrechen:** Wallet-Sheet schließen → man bleibt auf der Kasse, es wird **keine** Bestellung angelegt, keine Fehlerseite (Google-Pay-Abbruch wird abgefangen, Apple Pay über `oncancel`).
- **Karte:** normales Karten-Widget weiterhin testen, um sicherzugehen, dass die Wallet-Buttons nichts kaputt gemacht haben.
- **Kein Doppelklick:** während einer laufenden Wallet-Zahlung wird ein zweiter Klick ignoriert.

## Wenn ein Button fehlt

- Google Pay: nur in Chrome/Android mit hinterlegter Karte; `VITE_GOOGLE_PAY_MERCHANT_ID` im gebauten Bundle prüfen; Google Pay API → Integrations muss `immanuel-cafe.de` freigegeben haben.
- Apple Pay: nur in Safari; `ApplePaySession.canMakePayments()` muss `true` sein; Wallet-Karte vorhanden; Domain im SumUp-Dashboard eingetragen; `https://immanuel-cafe.de/.well-known/apple-developer-merchantid-domain-association` muss HTTP 200 liefern.
- Beide: prüfen, ob die Antwort von `sumup-create-online-checkout` `merchant_code` enthält; ohne das rendert `MenuWalletButtons` nicht.
- Browser-Konsole/Netzwerk: `pay.google.com/gp/p/js/pay.js` muss geladen werden; bei Apple Pay muss `PUT /v0.1/checkouts/{id}/apple-pay-session` über die Edge Function laufen.

## Backend-Schnelltest (ohne echte Zahlung)

Ein Checkout ohne Zahlung anlegen und mit einem Fake-Token processen. Ein `FAILED` mit `entry_mode: GOOGLE_PAY`/`APPLE_PAY` ist dabei das erwartete Ergebnis — es beweist, dass SumUp die Wallet-Zahlungsart akzeptiert:

```bash
PUB=$(rg '^VITE_SUPABASE_PUBLISHABLE_KEY=' packages/frontend/.env.local | cut -d= -f2-)
URL=$(rg '^VITE_SUPABASE_URL=' packages/frontend/.env.local | cut -d= -f2-)
RES=$(curl -s -X POST "$URL/functions/v1/sumup-create-online-checkout" \
  -H "apikey: $PUB" -H "Authorization: Bearer $PUB" \
  -H 'Content-Type: application/json' \
  -d '{"order_items":[{"product_id":159,"quantity":1,"extras":[],"option":null}]}')
echo "$RES" | jq .
ID=$(echo "$RES" | jq -r '.checkout_id')
curl -s -X POST "$URL/functions/v1/sumup-process-wallet-checkout" \
  -H "apikey: $PUB" -H "Authorization: Bearer $PUB" \
  -H 'Content-Type: application/json' \
  -d "{\"action\":\"process\",\"checkout_id\":\"$ID\",\"payment_type\":\"google_pay\",\"wallet_payload\":{\"apiVersion\":2,\"apiVersionMinor\":0,\"paymentMethodData\":{\"type\":\"CARD\",\"description\":\"Visa 1111\",\"info\":{\"cardNetwork\":\"VISA\",\"cardDetails\":\"1111\"},\"tokenizationData\":{\"type\":\"PAYMENT_GATEWAY\",\"token\":\"bogus\"}}}}" | jq .
```

Apple-Pay-Session separat prüfen:

```bash
curl -s -X POST "$URL/functions/v1/sumup-process-wallet-checkout" \
  -H "apikey: $PUB" -H "Authorization: Bearer $PUB" \
  -H 'Content-Type: application/json' \
  -d "{\"action\":\"apple-pay-session\",\"checkout_id\":\"$ID\",\"validation_url\":\"https://apple-pay-gateway.apple.com/paymentservices/startSession\",\"domain\":\"immanuel-cafe.de\"}" | jq '{domainName, merchantIdentifier, error}'
```

## Bekannter Altfall

`npx vitest run` hat weiterhin den einen roten `groupPriceByMonth`-Test aus `tests/dateFunctions.test.ts`; der ist unabhängig von den Wallets und war schon vorher rot.
