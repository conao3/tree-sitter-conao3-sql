#include <node_api.h>
#include "tree_sitter/parser.h"

extern const TSLanguage *tree_sitter_sql(void);

// Tree-sitter's Node runtime uses this tag for a TSLanguage external.
static const napi_type_tag language_tag = {
  0x8AF2E5212AD58ABFULL, 0xD5006CAD83ABBA16ULL
};

NAPI_MODULE_INIT() {
  napi_value language;
  if (napi_create_external(env, (void *)tree_sitter_sql(), NULL, NULL, &language) != napi_ok ||
      napi_type_tag_object(env, language, &language_tag) != napi_ok ||
      napi_set_named_property(env, exports, "language", language) != napi_ok) {
    napi_throw_error(env, NULL, "Could not export the SQL Tree-sitter language");
    return NULL;
  }
  return exports;
}
