# SumUp: Google Pay / Apple Pay, E-Mail-Verlauf

Stand: 27.11.2026, Follow-up entworfen (noch nicht abgeschickt). Seit 28.10. keine Antwort.

- Kontakt: integration@sumup.com (Cristina, SumUp Integration Team)
- Absender: sumup@immanuel-detmold.de (Ronny)
- Betreff: "Your SumUp request" (Antworten als "Re: Your SumUp request")
- Sprache: Englisch, Signatur "Kind regards, Ronny"
- E-Mails nur als reiner Text schreiben, kein Markdown (rendert im Mail-Client nicht)

## Zeitleiste

Daten mit "?" sind aus dem Gespräch abgeleitet, nicht aus der Mail selbst belegt.

| Datum                | Von                   | Inhalt                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 15.06.2026 16:43     | SumUp (an "Waldemar") | Bitte prüfen: Environment TEST vs. PRODUCTION, merchantInfo.merchantName, merchantInfo.merchantId.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 17.06.2026 11:39     | Ronny                 | Getestet mit Sandbox- und Produktiv-Key, Android Chrome mit gespeicherter Karte, eigene HTTPS-Domain. Karte funktioniert, Google-Pay-Button fehlt. Google-Console steht bei 2/3 "Information required", weil Buyflow-Screenshots ohne Button abgelehnt werden (Henne-Ei-Problem). 3 Fragen: Freigabe nötig? Weitere Aktivierung bei SumUp nötig? Wie Screenshots ohne Button?                                                                                                                                                                                                                                                                                         |
| 29.06.2026 12:32     | SumUp                 | Freigabe durch Google ist in jedem Fall nötig. Bei SumUp keine weitere Aktivierung nötig. Für Screenshots `#sumup-widget:google-pay-demo-mode` an die URL hängen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ca. 24.-25.08.2026 ? | Ronny                 | "Hello Sumup team": volle Diagnose. mount() bekommt die richtige googlePay-Config (merchantId BCR2DN5TU374LKRQ), Domain bei Google genehmigt, Demo-Mode zeigt den Button, ohne Demo-Mode keine Google-Anfrage und kein Button. Frage: muss bei SumUp etwas synchronisiert/aktiviert werden?                                                                                                                                                                                                                                                                                                                                                                           |
| ca. 17.09.2026 ?     | SumUp                 | Demo-Mode-Hinweis wiederholt. Widget muss auf der exakten Domain geladen sein, auf der bezahlt wird. Self-Service-Tool: https://me.sumup.com/en-gb/settings/google-pay. Bitte bestätigen, dass die Domain dort onboarded ist, mit Screenshot.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 17.09.2026 17:26     | Ronny                 | Bestätigt: Domain `immanuel-cafe.de` ist im Self-Service-Tool schon eingetragen (Screenshot) und bei Google genehmigt (Screenshot). Button erscheint trotzdem nicht. Bitte um Prüfung.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ca. 22.09.2026 ?     | Ronny                 | Nachtrag: GET /v0.1/checkouts/{id}/payment-methods liefert nur `card`. Bitte google_pay und apple_pay aktivieren. Apple-Pay-Domain im Dashboard eingetragen, Verifizierungsdatei live (Screenshot).                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ca. 22.09.2026 ?     | Ronny                 | Kontaktformular auf developer.sumup.com/contact (Kategorie "Activation"). Text lag vorbereitet, **unklar ob abgeschickt**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 28.10.2026           | Ronny                 | Nachfass-Mail im selben Thread ("Re: Your SumUp request - Google Pay and Apple Pay still not enabled (open since June)"). Keine Antwort seit 17.09. (über fünf Wochen), Thema offen seit 17.06. (über vier Monate). Zusammenfassung: payment-methods liefert nur `card`, Google Pay bei Google genehmigt und im Dashboard eingetragen, Apple Pay im Dashboard eingetragen und Verifizierungsdatei live, SumUps Aussage vom 29.06. ("keine Aktivierung nötig") passt nicht zu den Daten. Bitte: google_pay und apple_pay aktivieren oder an das zuständige Team weiterleiten, plus realistischer Zeitplan. Wortlaut wie vorbereitet (Entwurf unverändert abgeschickt). |
| ab 28.10.2026        | SumUp                 | Noch keine Antwort.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 27.11.2026           | Ronny (Entwurf)       | Drittes Follow-up im Thread: 30 Tage ohne Antwort auf die Mail vom 28.10., Thema 163 Tage offen. Kurzfassung unverändert (payment-methods nur `card`, Google/Apple Pay auf unserer Seite genehmigt und eingetragen), plus Bitte um Ticket-/Team-Zuständigkeit, konkreten Termin und Rückmeldung binnen fünf Werktagen. Noch nicht abgeschickt.                                                                                                                                                                                                                                                                                                                        |

## Wartezeiten

- Gesamt seit Ronnys erster Mail (17.06.2026): 163 Tage.
- Antwort 1: 12 Tage (17.06. bis 29.06.).
- Antwort 2: ca. 24 Tage (ca. 24.08. bis ca. 17.09.).
- Mail vom 17.09. bis heute: 71 Tage ohne Antwort.
- Mail vom 28.10. bis heute: 30 Tage ohne Antwort.
- Apple-Pay-Nachtrag (ca. 22.09.) bis heute: 66 Tage ohne Antwort.

## Verifizierte Fakten (Stand 22.09.2026)

- Der Code übergibt `googlePay.merchantId` BCR2DN5TU374LKRQ und `merchantName` "Christengemeinde Immanuel e.V." an `SumUpCard.mount()` (live per DevTools-Hook geprüft).
- Google Pay & Wallet Console: Business Profile genehmigt (Zahlungsprofil-ID 6139-4483-4990). Domain `immanuel-cafe.de` unter Google Pay API > Integrations aktiv/genehmigt (Gateway).
- SumUp-Dashboard (Einstellungen > Für Entwickler > Zahlungs-Wallets): `immanuel-cafe.de` ist für Google Pay und für Apple Pay (Web) eingetragen.
- Apple-Pay-Verifizierungsdatei ist live: https://immanuel-cafe.de/.well-known/apple-developer-merchantid-domain-association (HTTP 200).
- Ursache des fehlenden Buttons: `GET https://api.sumup.com/v0.1/checkouts/{checkout_id}/payment-methods` liefert für unser Konto nur `{"items":[{"id":"card","name":"Credit Card"}]}`. `google_pay` und `apple_pay` fehlen, das Widget zeigt nur, was dieser Endpoint zurückgibt.
- SumUp-Doku (https://developer.sumup.com/online-payments/): "To enable APMs for your Payment Widget integration, use the contact form."
- SumUps Aussage vom 29.06. ("keine weitere Aktivierung nötig") passt damit nicht zu den Daten.
- Demo-Mode `#sumup-widget:google-pay-demo-mode` zeigt den Button, das beweist nur, dass die Seite technisch passt.
- Online-Checkout-Domain: https://immanuel-cafe.de/cafe/menu

## Offene Forderung an SumUp

`google_pay` und `apple_pay` für das Händlerkonto freischalten, damit sie bei Online-Checkouts im Payment Widget zurückgegeben werden.

## Lösung (27.11.2026)

Die Widget-Aktivierung ist für Google Pay und Apple Pay nicht nötig: SumUp akzeptiert beide Wallets bei der **direkten Integration** (`PUT /v0.1/checkouts/{id}` mit `payment_type: google_pay`/`apple_pay`), obwohl `payment-methods` weiterhin nur `card` liefert. Umgesetzt mit der Edge Function `sumup-process-wallet-checkout` und `MenuWalletButtons.tsx`; der Thread bei SumUp muss nicht weiter verfolgt werden.

Testanleitung: `docs/SUMUP_WALLET_TEST.md`.

## E-Mail-Entwurf an SumUp (Lösung, 27.11.2026)

**Betreff:** Re: Your SumUp request - Google Pay and Apple Pay still not enabled (open since June)

Hi Cristina,

quick update with a finding that may be worth documenting on your side.

The Google Pay and Apple Pay buttons were missing because `GET /v0.1/checkouts/{id}/payment-methods` for our merchant account returns only `card`, and the Payment Widget renders only what that endpoint returns.

Both wallets do work with SumUp through the **direct integration**. On merchant `MJ9K0PQA`:

- `PUT /v0.1/checkouts/{id}` with `payment_type: "google_pay"` creates a transaction with `entry_mode: GOOGLE_PAY`.
- The same with `payment_type: "apple_pay"` creates one with `entry_mode: APPLE_PAY`.
- `PUT /v0.1/checkouts/{id}/apple-pay-session` returns a valid merchant session for `immanuel-cafe.de`.

So no APM activation on the merchant account was needed for the direct flow; the `payment-methods` limitation only affects the widget.

Could you please:

1. Confirm that this is supported and intended.
2. Add it to the docs/FAQ, so support does not answer "APMs are not enabled, use the contact form" when the direct integration already works.
3. Close this ticket if nothing else is needed.

Suggested wording for future support replies:

> If your merchant account has no APMs enabled for the Payment Widget, you can still accept Google Pay and Apple Pay through the direct integration: create a checkout and process it with `payment_type: "google_pay"` or `"apple_pay"`. No APM activation is required for that flow.

Happy to send checkout IDs and request/response logs.

Best regards,
Ronny
