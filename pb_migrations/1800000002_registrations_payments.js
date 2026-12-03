/// <reference path="../pb_data/types.d.ts" />
// Registrations, payments, studio settings and the number sequences.
// Registrations and payments are written only by pb_hooks (create: anyone, for registrations);
// every other change goes through /api/pictora/* routes, which enforce the rules.
migrate((app) => {
  const ADMIN = "@request.auth.role = 'admin'";
  const STAFF = "@request.auth.id != ''";
  const CASHIER_SIDE = "@request.auth.role = 'admin' || @request.auth.role = 'cashier'";
  // The photographer sees only clients the cashier has confirmed.
  const REG_READ = CASHIER_SIDE +
    " || (@request.auth.role = 'photographer' && (status = 'confirmed' || status = 'shooting' || status = 'done'))";

  const rel = (name) => app.findCollectionByNameOrId(name).id;
  const stamps = () => [
    new AutodateField({ name: "created", onCreate: true, onUpdate: false }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true }),
  ];

  const regs = new Collection({
    type: "base", name: "registrations",
    listRule: REG_READ, viewRule: REG_READ,
    createRule: "", updateRule: null, deleteRule: null,
  });
  regs.fields.add(
    new TextField({ name: "pictorial_id" }),
    new NumberField({ name: "queue_number", onlyInt: true, min: 0 }),
    new TextField({ name: "queue_day" }),
    new TextField({ name: "first_name", required: true, max: 80 }),
    new TextField({ name: "last_name", required: true, max: 80 }),
    new TextField({ name: "contact", required: true, max: 40 }),
    new RelationField({ name: "client_type", required: true, collectionId: rel("client_types"), maxSelect: 1 }),
    new RelationField({ name: "course", collectionId: rel("courses"), maxSelect: 1 }),
    new RelationField({ name: "package", required: true, collectionId: rel("packages"), maxSelect: 1 }),
    new RelationField({ name: "add_ons", collectionId: rel("add_ons"), maxSelect: 99 }),
    // What the client agreed to, priced at registration time (stays correct if the catalog changes).
    new JSONField({ name: "lines", maxSize: 20000 }),
    new NumberField({ name: "total", onlyInt: true, min: 0 }),
    new NumberField({ name: "paid", onlyInt: true, min: 0 }),
    new NumberField({ name: "balance", onlyInt: true, min: 0 }),
    new SelectField({
      name: "status", maxSelect: 1,
      values: ["submitted", "confirmed", "shooting", "done", "claimed", "cancelled"],
    }),
    new BoolField({ name: "consent" }),
    new FileField({
      name: "signature", required: true, maxSelect: 1, maxSize: 2 * 1024 * 1024, protected: true,
      mimeTypes: ["image/png"],
    }),
    new TextField({ name: "notes", max: 400 }),
    ...stamps(),
  );
  regs.indexes = [
    "CREATE UNIQUE INDEX idx_registrations_pictorial_id ON registrations (pictorial_id) WHERE pictorial_id != ''",
    "CREATE INDEX idx_registrations_day_queue ON registrations (queue_day, queue_number)",
    "CREATE INDEX idx_registrations_status ON registrations (status)",
  ];
  app.save(regs);

  const payments = new Collection({
    type: "base", name: "payments",
    listRule: CASHIER_SIDE, viewRule: CASHIER_SIDE,
    createRule: null, updateRule: null, deleteRule: null,
  });
  payments.fields.add(
    new RelationField({ name: "registration", required: true, collectionId: regs.id, maxSelect: 1 }),
    new NumberField({ name: "amount", required: true, onlyInt: true, min: 1 }),
    new SelectField({ name: "kind", maxSelect: 1, values: ["downpayment", "full", "final"] }),
    new SelectField({ name: "method", maxSelect: 1, values: ["cash", "ewallet", "other"] }),
    new TextField({ name: "receipt_no" }),
    new RelationField({ name: "cashier", collectionId: rel("users"), maxSelect: 1 }),
    new TextField({ name: "remarks", max: 200 }),
    ...stamps(),
  );
  payments.indexes = [
    "CREATE UNIQUE INDEX idx_payments_receipt_no ON payments (receipt_no)",
    "CREATE INDEX idx_payments_registration ON payments (registration)",
  ];
  app.save(payments);

  const settings = new Collection({
    type: "base", name: "settings",
    listRule: STAFF, viewRule: STAFF,
    createRule: null, updateRule: ADMIN, deleteRule: null,
  });
  settings.fields.add(
    new TextField({ name: "studio_name", max: 120 }),
    new TextField({ name: "wifi_ssid", max: 64 }),
    new TextField({ name: "wifi_password", max: 64 }),
    new SelectField({ name: "wifi_security", maxSelect: 1, values: ["WPA", "WEP", "nopass"] }),
    // Address QR code 2 points to. Empty = the address staff opened the app from.
    new TextField({ name: "base_url", max: 200 }),
    ...stamps(),
  );
  app.save(settings);

  // Atomic counters: pictorial id / queue number per studio day, receipt numbers.
  app.db().newQuery(
    "CREATE TABLE IF NOT EXISTS pictora_sequences (scope TEXT PRIMARY KEY, last_number INTEGER NOT NULL DEFAULT 0)"
  ).execute();
}, (app) => {
  for (const name of ["payments", "registrations", "settings"]) {
    try { app.delete(app.findCollectionByNameOrId(name)); } catch (_) {}
  }
});
