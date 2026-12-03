/// <reference path="../pb_data/types.d.ts" />

// The studio name for the public registration page. The settings collection itself is staff-only
// because it holds the Wi-Fi password.
routerAdd("GET", "/api/pictora/public-info", (e) => {
  let studioName = "";
  try {
    studioName = e.app.findFirstRecordByFilter("settings", "id != ''").getString("studio_name");
  } catch (_) {}
  return e.json(200, { studioName });
});
