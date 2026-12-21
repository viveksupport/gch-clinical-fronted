// masterdataapi.js
// The care homes for the filters on every page. Backend: api/core/routers/homes.py
//   GET /homes   returns: { status, message, count, data: [{ home_unique_id, care_home_name }, ...] }
//   Only the homes this user may see (their user_homes; every home for an Admin), A to Z by name.
//   The backend decides the list from the login token, so nothing is sent.
//   (/master_data, with every column, is for the admin app only.)

import { get } from "./client";

export function getMasterData() {
  return get("/homes");
}
