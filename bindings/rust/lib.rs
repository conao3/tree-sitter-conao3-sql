//! This crate provides sql language support for the [tree-sitter][] parsing library.
//!
//! Typically, you will use the [language][language func] function to add this language to a
//! tree-sitter [Parser][], and then use the parser to parse some code:
//!
//! ```
//! let code = "CREATE TABLE app.events (id BIGINT PRIMARY KEY)";
//! let mut parser = tree_sitter::Parser::new();
//! parser.set_language(&tree_sitter_sql::language()).expect("Error loading sql grammar");
//! let tree = parser.parse(code, None).unwrap();
//! assert!(!tree.root_node().has_error());
//! ```
//!
//! [Language]: https://docs.rs/tree-sitter/*/tree_sitter/struct.Language.html
//! [language func]: fn.language.html
//! [Parser]: https://docs.rs/tree-sitter/*/tree_sitter/struct.Parser.html
//! [tree-sitter]: https://tree-sitter.github.io/

use tree_sitter_language::LanguageFn;

extern "C" {
    fn tree_sitter_sql() -> *const ();
}

/// The tree-sitter [`LanguageFn`][LanguageFn] for this grammar.
///
/// [LanguageFn]: https://docs.rs/tree-sitter-language/*/tree_sitter_language/struct.LanguageFn.html
pub const LANGUAGE: LanguageFn = unsafe { LanguageFn::from_raw(tree_sitter_sql) };

/// Get the tree-sitter [Language][] for this grammar.
///
/// [Language]: https://docs.rs/tree-sitter/*/tree_sitter/struct.Language.html
pub fn language() -> tree_sitter::Language {
    LANGUAGE.into()
}

/// The content of the [`node-types.json`][] file for this grammar.
///
/// [`node-types.json`]: https://tree-sitter.github.io/tree-sitter/using-parsers#static-node-types
pub const NODE_TYPES: &'static str = include_str!("../../src/node-types.json");

// Uncomment these to include any queries that this grammar contains

// pub const HIGHLIGHTS_QUERY: &'static str = include_str!("../../queries/highlights.scm");
// pub const INJECTIONS_QUERY: &'static str = include_str!("../../queries/injections.scm");
// pub const LOCALS_QUERY: &'static str = include_str!("../../queries/locals.scm");
// pub const TAGS_QUERY: &'static str = include_str!("../../queries/tags.scm");

#[cfg(test)]
mod tests {
    use tree_sitter::{InputEdit, Parser, Point};

    fn sql_parser() -> Parser {
        let mut parser = Parser::new();
        parser
            .set_language(&super::language())
            .expect("Error loading sql language");
        parser
    }

    #[test]
    fn parses_qualified_tables_and_nested_comments() {
        let code = "/* one /* two */ three */\nCREATE TABLE app.t (x NUMERIC(8) UNIQUE)";
        let tree = sql_parser().parse(code, None).unwrap();
        let root = tree.root_node();
        assert!(!root.has_error(), "{}", root.to_sexp());
        let comment = root.named_child(0).unwrap();
        assert_eq!(comment.kind(), "comment");
        assert_eq!(&code[comment.byte_range()], "/* one /* two */ three */");
        assert!(root
            .to_sexp()
            .contains("(qualified_identifier (identifier) (identifier))"));
    }

    #[test]
    fn reparses_when_a_nested_comment_is_edited() {
        let code = "/* outer inner */\nCREATE TABLE t (id INT);";
        let inserted = "/* ";
        let offset = code.find("inner").unwrap();
        let edited = format!("{}{inserted}{}", &code[..offset], &code[offset..]);
        let mut parser = sql_parser();
        let mut tree = parser.parse(code, None).unwrap();
        assert!(!tree.root_node().has_error());
        tree.edit(&InputEdit {
            start_byte: offset,
            old_end_byte: offset,
            new_end_byte: offset + inserted.len(),
            start_position: Point::new(0, offset),
            old_end_position: Point::new(0, offset),
            new_end_position: Point::new(0, offset + inserted.len()),
        });
        let updated = parser.parse(&edited, Some(&tree)).unwrap();
        let fresh = parser.parse(&edited, None).unwrap();
        assert!(updated.root_node().has_error());
        assert_eq!(updated.root_node().to_sexp(), fresh.root_node().to_sexp());
    }
}
