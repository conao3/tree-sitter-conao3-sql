const assert = require("node:assert/strict");
const Parser = require("tree-sitter");
const SQL = require("..");

const parser = new Parser();
parser.setLanguage(SQL);
const source = "/* outside /* nested */ */\nCREATE TABLE app.events (id NUMERIC(8) UNIQUE CHECK (id > 0))";
const tree = parser.parse(source);

assert.equal(SQL.name, "sql");
assert.equal(SQL.constructor.name, "Language");
assert.equal(tree.rootNode.hasError, false, tree.rootNode.toString());
assert.equal(tree.rootNode.firstNamedChild.type, "comment");
assert.match(tree.rootNode.toString(), /\(qualified_identifier \(identifier\) \(identifier\)\)/);
assert.ok(SQL.nodeTypeInfo.some(node => node.type === "qualified_identifier"));
