// Safari 15.2 does not support Array.prototype.at (added in Safari 15.4).
import "core-js/modules/es.array.at";
// Required by Node 22/24 and the minimum supported browsers.
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.weak-map.get-or-insert";
