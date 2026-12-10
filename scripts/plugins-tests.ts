import assert from "node:assert/strict";

import { CONNECTOR_CATEGORY_ORDER } from "../src/lib/growth/connectors";
import { filterPlugins, pluginStateOf, toPlugins } from "../src/lib/growth/plugins";
import { getConnectorStatuses } from "../src/lib/growth/status";

assert.equal(pluginStateOf("built_in"), "active");
assert.equal(pluginStateOf("configured_untested"), "active");
assert.equal(pluginStateOf("not_configured"), "needs_setup");
assert.equal(pluginStateOf("planned"), "planned");

const all = toPlugins(getConnectorStatuses());
assert.ok(all.length > 10);
assert.equal(filterPlugins(all, {}, CONNECTOR_CATEGORY_ORDER).length, all.length);
const social = filterPlugins(all, { category: "social" }, CONNECTOR_CATEGORY_ORDER);
assert.ok(social.length > 0 && social.every((p) => p.category === "social"));
assert.equal(filterPlugins(all, { category: "bogus" }, CONNECTOR_CATEGORY_ORDER).length, all.length, "unknown category ignored");
assert.ok(filterPlugins(all, { q: "stripe" }, CONNECTOR_CATEGORY_ORDER).some((p) => p.key === "stripe"));
assert.ok(filterPlugins(all, { state: "planned" }, CONNECTOR_CATEGORY_ORDER).every((p) => p.pluginState === "planned"));
console.log("plugins tests passed");
