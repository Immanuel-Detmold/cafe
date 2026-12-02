# Plan: Rollen absichern, eigenes Backend, MCP für Mitarbeiter

Stand: 2026-12-02. Noch nicht begonnen: Wir warten, bis die andere Session ihre Änderungen fertig hat.
Abgehakte Aufgaben hier markieren. Ist der Plan erledigt, die Ergebnisse in `docs/` übernehmen und diese Datei löschen.

## Entscheidung

- **Kein Umbau auf Next.js.** Ein Umbau würde 202 Dateien und 45 Routen betreffen: React Router auf den App Router,
  Login auf Cookies (`@supabase/ssr`), jede Komponente in Server- und Client-Teil trennen. Die Rechte würde das trotzdem
  nicht absichern, weil der Browser weiter direkt mit Supabase spricht und RLS die einzige echte Grenze bleibt. Für Agents
  wäre es eher schwerer (Server- oder Client-Komponente, Caching, Hydration).
- **Stattdessen:** Rollen in die Datenbank verschieben (RLS) und ein kleines Node-Backend `packages/backend` (Hono)
  auf Coolify neben das Frontend stellen. Es nimmt den MCP-Server und später die Edge Functions auf. Das Frontend bleibt
  unverändert.

## Ausgangslage (Sicherheitslücke)

- Es gibt die Rollen `user`, `manager` und `admin`. Sie stehen in `user_metadata.role` und werden beim Anlegen eines
  Nutzers in `pages/Settings/RegisterNewUser.tsx` gesetzt.
- `user_metadata` darf jeder eingeloggte Nutzer selbst ändern:
  `supabase.auth.updateUser({ data: { role: 'admin' } })` reicht, und er ist Admin.
- Wo die Rolle geprüft wird: nur im Frontend, nämlich in `components/SideBar.tsx`, `pages/Settings/SettingsPage.tsx`,
  `pages/Settings/ManageUsers/ManageUsers.tsx` und `ManageUsers/UserInfo.tsx`. Dazu kommt der Admin-Check von `set-key`
  in der Edge Function `tts` (`packages/supabase/functions/tts/index.ts:265`), der dasselbe veränderbare Feld liest.
- Die RLS-Regeln prüfen nur „eingeloggt“ (`authenticated`), nie die Rolle. Jeder eingeloggte Nutzer kann über die API
  alle Tabellen lesen und schreiben.
- Tabellen: AppData, AppSecrets, AudioTemplates, CafeCards, Expense, Inventory, InventoryCategories, OrderItems,
  Orders, Printers, ProductCategories, Products, Profiles, RevenueStreams, Test, TtsAudio, UserActions.

## Aufgaben

### Phase 1: Rollen in die Datenbank (dringend)

- [ ] **1.1 Bestand aufnehmen.** Welche Seite und welcher Hook liest oder schreibt welche Tabelle, und welche Rolle braucht
      das? Ergebnis ist eine Rechtematrix (Tabelle × Rolle × SELECT/INSERT/UPDATE/DELETE). Die Matrix Ronny zur
      Freigabe vorlegen. Außerdem prüfen:
  - Wie liest `ManageUsers` die Tabelle `auth.users` (`raw_user_meta_data`)? Über RPC oder View? Darf das jeder?
  - Wie legt `RegisterNewUser` Nutzer an? Ist die öffentliche Registrierung in Supabase Auth abgeschaltet?
  - Den Zugriff von `anon` für die öffentlichen Seiten (`/menu`, Bestellstatus) erhalten.
  - Welche Tabellen nutzen der Pi5 und die Edge Functions mit dem Service-Role-Key? Für diese gilt RLS nicht.
- [ ] **1.2 Wo die Rolle gespeichert wird.** Eine Tabelle `user_roles` (user_id, role) anlegen, die nur der Service-Role-Key
      schreiben darf, und einen **Custom Access Token Hook** einrichten, der `user_role` ins JWT schreibt. Die Alternative
      `app_metadata.role` ist einfacher, aber ohne Tabelle. Vorher den Skill `supabase-postgres-best-practices` laden.
- [ ] **1.3 Migration schreiben.** Sie legt `user_roles` an, übernimmt die vorhandenen Rollen aus `user_metadata`,
      richtet den Hook ein und baut RLS-Regeln pro Tabelle nach der Matrix über `auth.jwt() ->> 'user_role'`.
      Die Migration läuft **nicht automatisch**. Ronny muss sie vor dem Ausführen in der Produktivdatenbank bestätigen
      (siehe `docs/SUPABASE.md`).
- [ ] **1.4 Hook im Supabase-Dashboard aktivieren** (Auth → Hooks) und prüfen, ob das JWT `user_role` enthält.
- [ ] **1.5 Rollen setzen und ändern.** `RegisterNewUser` und `ManageUsers` sollen die Rolle über eine Edge Function oder
      RPC setzen, die nur ein Admin ausführen darf, und nicht mehr über `user_metadata`.
- [ ] **1.6 Frontend umstellen.** `SideBar`, `SettingsPage`, `ManageUsers` und `UserInfo` sollen die Rolle aus dem
      JWT-Claim lesen. Dafür einen gemeinsamen Hook anlegen (z. B. `useUserRole()`), statt jede Datei selbst
      `useState('user')` setzen zu lassen.
- [ ] **1.7 Den `tts`-Check auf den JWT-Claim umstellen**, also `user_role` statt `user_metadata.role`.
- [ ] **1.8 Testen.** Für jede Rolle mit Testnutzern prüfen, dass `updateUser({ data: { role: 'admin' } })` keine Rechte
      mehr gibt. Dazu die erlaubten und verbotenen Zugriffe je Tabelle prüfen, außerdem `/menu` ohne Login,
      Bestellung, Drucken (Pi5) und SumUp-Checkout.
- [ ] **1.9 Doku aktualisieren:** `docs/SUPABASE.md` (Rollen, Hook, RLS) und `docs/CONVENTIONS.md` (wie neue Tabellen
      RLS bekommen). Den Eintrag zur Lücke in `docs/LEARNINGS.md` (2026-12-02) als behoben markieren.

### Phase 2: Eigenes Backend `packages/backend`

- [ ] **2.1 Grundgerüst anlegen:** Node + Hono + TypeScript als pnpm-Workspace. Es nutzt die Typen aus
      `supabase.types.ts` mit und bekommt einen Healthcheck-Endpunkt.
- [ ] **2.2 Supabase-Client pro Anfrage** mit dem JWT des Nutzers aufbauen, damit RLS und Rollen gelten. Der
      Service-Role-Key wird nur dort genutzt, wo es wirklich nötig ist, z. B. für `AppSecrets`.
- [ ] **2.3 Deployment auf Coolify** als eigene App, z. B. unter `immanuel-cafe.de/api` oder auf einer Subdomain.
      Klären: Wie kommen die Secrets (SumUp, OpenRouter, Service-Role-Key) dorthin, und wie läuft CORS?
      In `docs/DEPLOYMENT.md` festhalten.

### Phase 3: MCP-Server für Mitarbeiter

- [ ] **3.1 Klären, wer ihn nutzt und was er können soll:** Café-Personal oder bowbridge-Kollegen. Mögliche Tools:
      Umsatz heute oder diese Woche, ausverkaufte Produkte, offene Bestellungen, Produkt aus- oder einblenden.
- [ ] **3.2 MCP-Endpunkt** (Streamable HTTP) in `packages/backend` mit wenigen, eng begrenzten Tools. **Nicht** den
      offiziellen Supabase-MCP-Server nehmen: Der hat vollen Datenbankzugriff, also auch auf `server_ip` und Migrationen.
- [ ] **3.3 OAuth-Login über Supabase Auth**, damit jedes Tool mit dem JWT des Nutzers läuft und die Rollen aus Phase 1
      automatisch gelten.
- [ ] **3.4 Verteilung:** Im Claude-Team- oder Enterprise-Plan trägt ein Admin den Custom Connector für die ganze
      Organisation ein. Sonst fügt ihn jeder Mitarbeiter unter Einstellungen → Connectors selbst hinzu. Eine kurze
      Anleitung für die Mitarbeiter schreiben.

### Phase 4: Edge Functions umziehen (bei Gelegenheit)

- [ ] **4.1** `sumup-create-online-checkout`, `sumup-fetch-terminal-fee`, `sumup-process-wallet-checkout`,
      `sumup-terminal-checkout`, `sumup-verify-create-order` und `tts` nacheinander als Routen in `packages/backend`
      umsetzen (Deno → Node). Das Frontend Funktion für Funktion umstellen und die alte Edge Function erst löschen,
      wenn die neue Route in Produktion läuft.
- [ ] **4.2** Wenn alle Funktionen umgezogen sind: `packages/supabase/functions` und die Deno-Konfiguration entfernen
      und `docs/SUPABASE.md` sowie `docs/ARCHITECTURE.md` anpassen.
