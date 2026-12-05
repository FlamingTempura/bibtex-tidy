// Safari 15.2 does not support Array.prototype.at (added in Safari 15.4).
import "core-js/modules/es.array.at";
// Required by the minimum supported browsers (native in Node 22+).
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.to-sorted";
import "core-js/modules/es.array.to-reversed";
// Required by Node 22/24 and the minimum supported browsers.
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.weak-map.get-or-insert-computed";
