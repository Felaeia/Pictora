// Atomic counters (pictora_sequences). Call inside the same transaction as the write that uses them.
function next(app, scope) {
  const value = new DynamicModel({ last_number: 0 });
  app.db().newQuery(`INSERT INTO pictora_sequences (scope, last_number) VALUES ({:scope}, 1)
    ON CONFLICT(scope) DO UPDATE SET last_number = last_number + 1 RETURNING last_number`)
    .bind({ scope }).one(value);
  return value.last_number;
}

/** The studio day (Philippine time, UTC+8) of a moment, as YYYY-MM-DD. Queue numbers restart each day. */
function studioDay(timestamp) {
  const t = timestamp ? Date.parse(timestamp) : Date.now();
  return new Date(t + 8 * 3600000).toISOString().slice(0, 10);
}

function pad(n, width) {
  return String(n).padStart(width, "0");
}

module.exports = { next, studioDay, pad };
