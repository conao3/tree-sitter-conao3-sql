<p align="center"><img src="docs/assets/banner.png" alt="tree-sitter-conao3-sql: A tree-sitter grammar that parses SQL, with a focus on PostgreSQL" width="880"></p>
<p align="center"><strong>A tree-sitter grammar that parses SQL, with a focus on PostgreSQL</strong></p>
<p align="center"><a href="LICENSE"><img src="https://img.shields.io/github/license/conao3/tree-sitter-conao3-sql" alt="License"></a> <a href="https://github.com/conao3/tree-sitter-conao3-sql/stargazers"><img src="https://img.shields.io/github/stars/conao3/tree-sitter-conao3-sql?style=flat" alt="GitHub stars"></a></p>
<p align="center"><a href="#installation">Install</a> | <a href="#usage">Usage</a> | <a href="#license">License</a></p>
<h1>tree-sitter-conao3-sql</h1>

A [tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for SQL, with a focus on PostgreSQL syntax.

## Supported SQL

The grammar focuses on PostgreSQL `CREATE TABLE` statements. It does not parse arbitrary SQL queries or validate a schema against a database.

- PostgreSQL built-in column types, including multidimensional and sized arrays, and `NUMERIC`/`DECIMAL` with optional precision and signed scale
- `TEMPORARY`, `TEMP`, and `UNLOGGED` tables
- Named and unnamed column and table constraints, including `UNIQUE [NULLS [NOT] DISTINCT]`, primary keys, foreign keys with `MATCH`, `ON DELETE`, and `ON UPDATE`, and `CHECK` expressions
- Schema-qualified names in `CREATE TABLE` and `REFERENCES`, with quoted or unquoted identifiers
- Arithmetic, comparison, `AND`/`OR`/`NOT`, `IS [NOT] NULL`, `IN` lists, parentheses, function calls, and PostgreSQL `::` casts in expressions
- `--` line comments and nested `/* ... */` block comments
- Semicolons between statements; the last statement can omit its semicolon

For example:

```sql
-- Accounts already exist in the app schema.
/* Local defaults can include /* nested */ comments. */
CREATE TABLE app.orders (
  id BIGINT PRIMARY KEY,
  account_id BIGINT REFERENCES app.accounts (id),
  amount NUMERIC(10, 2) DEFAULT 0::NUMERIC,
  receipt TEXT UNIQUE
)
```

The parser reports comments as named `comment` extras. A name such as `app.orders` yields a `qualified_identifier` node with two `identifier` children; unqualified names remain `identifier` nodes. `TRUE` and `FALSE` yield `boolean` nodes. Keywords match whole words in any letter case. Strings and quoted identifiers retain their named nodes but are lexed as whole tokens, so comment delimiters inside quotes remain literal.

## Installation

### From Source

```bash
git clone https://github.com/conao3/tree-sitter-conao3-sql.git
cd tree-sitter-conao3-sql
npm install
```

`npm install` builds the Node.js addons using node-gyp. This requires Node.js 14.17+ with Node-API 8, Python, and a C/C++ toolchain. The CLI and Rust bindings can be used without installing the Node.js addon.

## Usage

### CLI

From the grammar repository, with the Tree-sitter CLI and a C compiler installed:

```bash
tree-sitter parse --grammar-path . example.sql
```

### Node.js

Install the `tree-sitter` runtime in your project alongside this grammar. When running the example from the grammar checkout, use `require('.')` in place of `require('tree-sitter-sql')`.

```javascript
const Parser = require('tree-sitter');
const SQL = require('tree-sitter-sql');

const parser = new Parser();
parser.setLanguage(SQL);

const tree = parser.parse('CREATE TABLE app.users (id BIGINT PRIMARY KEY);');
console.log(tree.rootNode.toString());
```

## Development

The generated parser is checked in. Regenerate it with Tree-sitter CLI 0.27.3 after editing `grammar.js`. Keep ABI 14 so existing compatible Tree-sitter runtimes can still load the grammar.

```bash
tree-sitter generate --abi 14
npm test
cargo test
```

`npm test` runs the Tree-sitter corpus tests and expects the CLI on `PATH`. To also test the Node.js addon, run `npm install --no-save --no-package-lock tree-sitter` and then `node test/node-smoke.js`.

- `grammar.js`: grammar definition
- `src/`: generated parser and handwritten block-comment scanner
- `bindings/`: Node.js and Rust entry points
- `test/corpus/`: offline grammar fixtures

## License

Apache-2.0
