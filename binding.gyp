{
  "targets": [
    {
      "target_name": "tree_sitter_sql_parser",
      "type": "static_library",
      "include_dirs": ["src"],
      "sources": ["src/parser.c", "src/scanner.c"],
      "cflags_c": ["-std=c99"],
    },
    {
      "target_name": "tree_sitter_sql_binding",
      "dependencies": ["tree_sitter_sql_parser"],
      "include_dirs": ["<!(node -e \"require('nan')\")", "src"],
      "sources": ["bindings/node/binding.cc"],
    },
    {
      "target_name": "tree_sitter_sql_language",
      "dependencies": ["tree_sitter_sql_parser"],
      "defines": ["NAPI_VERSION=8"],
      "include_dirs": ["src"],
      "sources": ["bindings/node/language.c"],
    },
  ]
}
