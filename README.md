<p align="center"><img src="docs/assets/banner.png" alt="tree-sitter-conao3-sql: A tree-sitter grammar that parses SQL, with a focus on PostgreSQL" width="880"></p>
<p align="center"><strong>A tree-sitter grammar that parses SQL, with a focus on PostgreSQL</strong></p>
<p align="center"><a href="LICENSE"><img src="https://img.shields.io/github/license/conao3/tree-sitter-conao3-sql" alt="License"></a> <a href="https://github.com/conao3/tree-sitter-conao3-sql/stargazers"><img src="https://img.shields.io/github/stars/conao3/tree-sitter-conao3-sql?style=flat" alt="GitHub stars"></a></p>
<p align="center"><a href="#installation">Install</a> | <a href="#usage">Usage</a> | <a href="#capabilities">Capabilities</a> | <a href="#license">License</a></p>

# tree-sitter-conao3-sql

Editors and static analysis tools need an incremental syntax tree for PostgreSQL schema definitions and nested block comments. `tree-sitter-conao3-sql` provides a Tree-sitter SQL grammar focused on PostgreSQL `CREATE TABLE` definitions and block comments (`src/scanner.c`), with bindings for both Node.js and Rust.

## Installation

Clone the repository and install dependencies:

```sh
git clone https://github.com/conao3/tree-sitter-conao3-sql.git
cd tree-sitter-conao3-sql
npm install
```

## Usage

Parse a SQL file with the Tree-sitter CLI:

```sh
tree-sitter parse --grammar-path . example.sql
```

Given `example.sql`:

```sql
/* user accounts table */
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);
```

Tree-sitter prints a syntax tree with comment and `CREATE TABLE` nodes:

```scheme
(source_file
  (comment)
  (create_table_statement
    (table_name (identifier))
    (column_definitions
      (column_definition ...)
      (column_definition ...))))
```

Run the grammar and binding test suites:

```sh
npm test
cargo test
```

## Capabilities

- PostgreSQL-focused `CREATE TABLE` syntax parsing.
- Custom C external scanner (`src/scanner.c`) for SQL block comments.
- Ready-to-use Node.js and Rust language bindings tested via `npm test` and `cargo test`.

## License

Apache License, Version 2.0. See [LICENSE](LICENSE) for details.
