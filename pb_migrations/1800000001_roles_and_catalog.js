/// <reference path="../pb_data/types.d.ts" />
// Staff roles on the built-in users collection, plus the admin-managed catalog.
migrate((app) => {
  const ADMIN = "@request.auth.role = 'admin'";
  const STAFF = "@request.auth.id != ''";
  const PUBLIC_ACTIVE = "active = true || @request.auth.id != ''";

  // 1. Staff accounts: username login + role
  const users = app.findCollectionByNameOrId("users");
  if (!users.fields.getByName("username")) {
    users.fields.add(new TextField({ name: "username", required: true, min: 3, max: 50 }));
  }
  if (!users.fields.getByName("role")) {
    users.fields.add(new SelectField({ name: "role", required: true, maxSelect: 1, values: ["admin", "cashier", "photographer"] }));
  }
  try { users.addIndex("idx_users_username", true, "username", ""); } catch (_) {}
  users.passwordAuth.enabled = true;
  users.passwordAuth.identityFields = ["username", "email"];
  users.listRule = STAFF;
  users.viewRule = STAFF;
  users.createRule = ADMIN;
  users.updateRule = ADMIN + " || id = @request.auth.id";
  users.deleteRule = ADMIN;
  users.manageRule = ADMIN;
  app.save(users);

  const stamps = () => [
    new AutodateField({ name: "created", onCreate: true, onUpdate: false }),
    new AutodateField({ name: "updated", onCreate: true, onUpdate: true }),
  ];
  const catalog = (name, fields) => {
    const c = new Collection({
      type: "base", name,
      listRule: PUBLIC_ACTIVE, viewRule: PUBLIC_ACTIVE,
      createRule: ADMIN, updateRule: ADMIN, deleteRule: ADMIN,
    });
    c.fields.add(...fields, ...stamps());
    app.save(c);
    return c;
  };

  // 2. Catalog. Clients can read active rows only, so the kiosk page works without a login.
  const clientTypes = catalog("client_types", [
    new TextField({ name: "name", required: true, max: 80 }),
    new BoolField({ name: "requires_course" }),
    new BoolField({ name: "active" }),
  ]);
  const courses = catalog("courses", [
    new TextField({ name: "name", required: true, max: 120 }),
    new TextField({ name: "code", max: 30 }),
    new BoolField({ name: "active" }),
  ]);
  catalog("add_ons", [
    new TextField({ name: "name", required: true, max: 120 }),
    new NumberField({ name: "price", required: true, min: 0, onlyInt: true }),
    new BoolField({ name: "active" }),
  ]);
  catalog("packages", [
    new TextField({ name: "name", required: true, max: 120 }),
    new TextField({ name: "description", max: 600 }),
    new NumberField({ name: "price", required: true, min: 0, onlyInt: true }),
    // Smallest first payment the cashier may take. 0 = any amount; equal to price = pay in full.
    new NumberField({ name: "min_downpayment", min: 0, onlyInt: true }),
    // Empty = open to every client type / course.
    new RelationField({ name: "client_types", collectionId: clientTypes.id, maxSelect: 99 }),
    new RelationField({ name: "courses", collectionId: courses.id, maxSelect: 999 }),
    new BoolField({ name: "active" }),
  ]);
}, (app) => {
  for (const name of ["packages", "add_ons", "courses", "client_types"]) {
    try { app.delete(app.findCollectionByNameOrId(name)); } catch (_) {}
  }
});
