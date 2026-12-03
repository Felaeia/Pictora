/// <reference path="../pb_data/types.d.ts" />

// A client submits the registration form. Nothing the browser sends about price, status or
// numbers is trusted: prepare() recomputes it all. (No transaction: e.next() saves through the
// request's own app handle, and the number counter is atomic by itself.)
onRecordCreateRequest((e) => {
  const registration = require(`${__hooks}/lib/registration.js`);
  registration.prepare(e.app, e.record);
  e.next();
}, "registrations");
