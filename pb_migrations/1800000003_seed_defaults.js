/// <reference path="../pb_data/types.d.ts" />
// First-run data: one account per role (change the passwords before going live), the three
// client types the proposal mentions, a few sample packages and the settings record.
// scripts\reset-for-handover.bat removes the sample accounts and data.
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  const accounts = [
    { username: "admin", name: "Studio administrator", role: "admin" },
    { username: "cashier", name: "Cashier", role: "cashier" },
    { username: "photographer", name: "Photographer", role: "photographer" },
  ];
  for (const a of accounts) {
    const r = new Record(users);
    r.set("username", a.username);
    r.set("email", a.username + "@pictora.local");
    r.set("name", a.name);
    r.set("role", a.role);
    r.setPassword("pictora123");
    r.set("verified", true);
    app.save(r);
  }

  const add = (collection, data) => {
    const r = new Record(app.findCollectionByNameOrId(collection));
    for (const k in data) r.set(k, data[k]);
    app.save(r);
    return r;
  };

  add("client_types", { name: "Student", requires_course: true, active: true });
  add("client_types", { name: "Walk-in", requires_course: false, active: true });
  add("client_types", { name: "Organization", requires_course: false, active: true });

  add("courses", { name: "Bachelor of Science in Information Technology", code: "BSIT", active: true });
  add("courses", { name: "Bachelor of Science in Business Administration", code: "BSBA", active: true });

  add("packages", { name: "Solo", description: "One backdrop, 1 enlarged print.", price: 350, min_downpayment: 150, active: true });
  add("packages", { name: "Classic", description: "Two backdrops, 2 enlarged prints, soft copies.", price: 650, min_downpayment: 300, active: true });
  add("packages", { name: "Premium", description: "Three backdrops, 3 enlarged prints, framed print, soft copies.", price: 1200, min_downpayment: 600, active: true });

  add("add_ons", { name: "Extra print", price: 80, active: true });
  add("add_ons", { name: "Frame upgrade", price: 250, active: true });

  add("settings", { studio_name: "Pictora Studio", wifi_ssid: "Pictora-Studio", wifi_password: "", wifi_security: "WPA", base_url: "" });
}, (app) => {
  for (const name of ["settings", "add_ons", "packages", "courses", "client_types"]) {
    try { app.truncateCollection(app.findCollectionByNameOrId(name)); } catch (_) {}
  }
});
