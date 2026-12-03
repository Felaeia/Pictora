/// <reference path="../pb_data/types.d.ts" />

// Cashier records a payment. The first payment must meet the package's minimum downpayment (or pay
// in full); that payment confirms the registration, which puts the client in the photographer queue.
routerAdd("POST", "/api/pictora/registrations/{id}/payments", (e) => {
  const staff = require(`${__hooks}/lib/staff.js`);
  const numbering = require(`${__hooks}/lib/numbering.js`);
  const cashier = staff.require(e.auth, ["cashier", "admin"]);

  const id = e.request.pathValue("id");
  const body = e.requestInfo().body || {};
  const amount = body.amount;
  const method = ["cash", "ewallet", "other"].includes(body.method) ? body.method : "cash";
  const remarks = typeof body.remarks === "string" ? body.remarks.trim().slice(0, 200) : "";
  if (!Number.isInteger(amount) || amount < 1) throw new BadRequestError("Enter a whole peso amount of at least 1.");

  let result;
  e.app.runInTransaction((tx) => {
    const reg = tx.findRecordById("registrations", id);
    const status = reg.getString("status");
    if (status === "cancelled" || status === "claimed") throw new ApiError(409, "This registration is closed.");
    const balance = reg.getInt("balance");
    if (balance <= 0) throw new ApiError(409, "This registration is already fully paid.");
    if (amount > balance) throw new BadRequestError(`The amount is more than the balance of ${balance}.`);

    const firstPayment = reg.getInt("paid") === 0;
    if (firstPayment && amount < balance) {
      const min = tx.findRecordById("packages", reg.getString("package")).getInt("min_downpayment");
      if (amount < min) throw new BadRequestError(`The first payment must be at least ${min} (or the full ${balance}).`);
    }
    const kind = amount === balance ? (firstPayment ? "full" : "final") : "downpayment";
    const receiptNo = "OR-" + numbering.pad(numbering.next(tx, "receipt"), 5);

    const payment = new Record(tx.findCollectionByNameOrId("payments"));
    payment.set("registration", id);
    payment.set("amount", amount);
    payment.set("kind", kind);
    payment.set("method", method);
    payment.set("receipt_no", receiptNo);
    payment.set("cashier", cashier.id);
    payment.set("remarks", remarks);
    tx.save(payment);

    reg.set("paid", reg.getInt("paid") + amount);
    reg.set("balance", balance - amount);
    if (status === "submitted") reg.set("status", "confirmed");
    tx.save(reg);
    result = { paymentId: payment.id, receiptNo, kind, status: reg.getString("status"), paid: reg.getInt("paid"), balance: reg.getInt("balance") };
  });
  return e.json(200, result);
});

// Queue and release actions. Each role may only make the moves that belong to it.
routerAdd("POST", "/api/pictora/registrations/{id}/action", (e) => {
  const staff = require(`${__hooks}/lib/staff.js`);
  const user = staff.require(e.auth, ["cashier", "photographer", "admin"]);
  const role = user.getString("role");
  const id = e.request.pathValue("id");
  const body = e.requestInfo().body || {};
  const action = body.action;

  // action -> { roles, from: allowed statuses, to: new status }
  const moves = {
    call:     { roles: ["photographer", "admin"], from: ["confirmed"], to: "shooting" },
    requeue:  { roles: ["photographer", "admin"], from: ["shooting"], to: "confirmed" },
    complete: { roles: ["photographer", "admin"], from: ["shooting"], to: "done" },
    claim:    { roles: ["cashier", "admin"], from: ["done"], to: "claimed" },
    cancel:   { roles: ["cashier", "admin"], from: ["submitted", "confirmed"], to: "cancelled" },
  };

  let result;
  e.app.runInTransaction((tx) => {
    const reg = tx.findRecordById("registrations", id);
    const status = reg.getString("status");

    if (action === "move") {
      if (!["cashier", "admin"].includes(role)) throw new ForbiddenError("Your role cannot do this.");
      const n = body.queueNumber;
      if (!Number.isInteger(n) || n < 1 || n > 9999) throw new BadRequestError("Enter a queue number from 1 to 9999.");
      if (!["submitted", "confirmed"].includes(status)) throw new ApiError(409, "Only clients still waiting can change queue number.");
      const clash = tx.findRecordsByFilter(
        "registrations", "queue_day = {:day} && queue_number = {:n} && id != {:id} && status != 'cancelled'",
        "", 1, 0, { day: reg.getString("queue_day"), n, id },
      )[0];
      if (clash) throw new ApiError(409, `Queue number ${n} already belongs to ${clash.getString("first_name")} ${clash.getString("last_name")} today.`);
      reg.set("queue_number", n);
      tx.save(reg);
      result = { status, queueNumber: n };
      return;
    }

    const move = moves[action];
    if (!move) throw new BadRequestError("Unknown action.");
    if (!move.roles.includes(role)) throw new ForbiddenError("Your role cannot do this.");
    if (!move.from.includes(status)) throw new ApiError(409, `This client is ${status}, so that is not possible now.`);
    if (action === "claim" && reg.getInt("balance") > 0) {
      throw new ApiError(409, `Balance of ${reg.getInt("balance")} is unpaid. Take the final payment before releasing.`);
    }
    if (action === "cancel" && reg.getInt("paid") > 0 && role !== "admin") {
      throw new ForbiddenError("Only an administrator can cancel a registration that has payments.");
    }
    reg.set("status", move.to);
    tx.save(reg);
    result = { status: move.to };
  });
  return e.json(200, result);
});
