function loadBinding(mode) {
  const binding = require("../../build/" + mode + "/tree_sitter_sql_binding");
  try {
    // Newer Tree-sitter releases expect a tagged external. Keep the original
    // language object (and its native internal field) for older consumers.
    const { language } = require("../../build/" + mode + "/tree_sitter_sql_language");
    Object.defineProperty(binding, "language", { value: language });
  } catch (error) {
    // Allow legacy installations containing only the original addon.
    if (error.code !== "MODULE_NOT_FOUND") throw error;
  }
  return binding;
}

try {
  module.exports = loadBinding("Release");
} catch (releaseError) {
  if (releaseError.code !== "MODULE_NOT_FOUND") throw releaseError;
  try {
    module.exports = loadBinding("Debug");
  } catch (debugError) {
    if (debugError.code !== "MODULE_NOT_FOUND") throw debugError;
    throw releaseError;
  }
}

try {
  module.exports.nodeTypeInfo = require("../../src/node-types.json");
} catch (error) {
  if (error.code !== "MODULE_NOT_FOUND") throw error;
}
