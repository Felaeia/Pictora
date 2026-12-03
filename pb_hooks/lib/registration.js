// Rules for a new registration. The browser only sends what the client chose; everything else
// (price, status, numbers) is decided here.
const numbering = require(`${__hooks}/lib/numbering.js`);

const clean = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();

function prepare(app, record) {
  const first = clean(record.getString("first_name"));
  const last = clean(record.getString("last_name"));
  const contact = clean(record.getString("contact")).replace(/[^\d+]/g, "");
  if (!first || !last) throw new BadRequestError("Enter your first and last name.");
  if (contact.length < 7) throw new BadRequestError("Enter a contact number we can reach you on.");
  if (!record.getBool("consent")) throw new BadRequestError("You must agree to the studio terms before registering.");

  const clientType = app.findRecordById("client_types", record.getString("client_type"));
  if (!clientType.getBool("active")) throw new BadRequestError("That client type is not available.");

  const courseId = record.getString("course");
  if (clientType.getBool("requires_course") && !courseId) throw new BadRequestError("Choose your course or strand.");
  if (!clientType.getBool("requires_course")) record.set("course", "");
  if (courseId && clientType.getBool("requires_course")) {
    if (!app.findRecordById("courses", courseId).getBool("active")) throw new BadRequestError("That course is not available.");
  }

  const pkg = app.findRecordById("packages", record.getString("package"));
  if (!pkg.getBool("active")) throw new BadRequestError("That package is not available.");
  const types = pkg.getStringSlice("client_types");
  if (types.length && !types.includes(clientType.id)) throw new BadRequestError("That package is not open to your client type.");
  const courses = pkg.getStringSlice("courses");
  if (courses.length && clientType.getBool("requires_course") && !courses.includes(courseId)) {
    throw new BadRequestError("That package is not open to your course.");
  }

  const lines = [{ kind: "package", id: pkg.id, name: pkg.getString("name"), price: pkg.getInt("price") }];
  let total = pkg.getInt("price");
  const seen = {};
  for (const id of record.getStringSlice("add_ons")) {
    if (seen[id]) continue;
    seen[id] = true;
    const addOn = app.findRecordById("add_ons", id);
    if (!addOn.getBool("active")) throw new BadRequestError("An add-on you chose is no longer available.");
    lines.push({ kind: "add_on", id: addOn.id, name: addOn.getString("name"), price: addOn.getInt("price") });
    total += addOn.getInt("price");
  }

  const day = numbering.studioDay();
  const duplicate = app.findRecordsByFilter(
    "registrations",
    "queue_day = {:day} && first_name = {:first} && last_name = {:last} && contact = {:contact} && status != 'cancelled'",
    "", 1, 0, { day, first, last, contact },
  )[0];
  if (duplicate) {
    throw new ApiError(409, `You are already registered today. Your Pictorial ID is ${duplicate.getString("pictorial_id")} (queue number ${duplicate.getInt("queue_number")}).`);
  }

  const seq = numbering.next(app, "queue:" + day);
  record.set("first_name", first);
  record.set("last_name", last);
  record.set("contact", contact);
  record.set("add_ons", Object.keys(seen));
  record.set("lines", lines);
  record.set("total", total);
  record.set("paid", 0);
  record.set("balance", total);
  record.set("status", "submitted");
  record.set("queue_day", day);
  record.set("queue_number", seq);
  record.set("pictorial_id", "PIC-" + day.slice(2).replace(/-/g, "") + "-" + numbering.pad(seq, 3));
  record.set("notes", clean(record.getString("notes")).slice(0, 400));
}

module.exports = { prepare };
