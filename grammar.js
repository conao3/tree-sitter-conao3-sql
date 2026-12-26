function kw(keyword) {
  if (keyword.toUpperCase() != keyword) {
    throw new Error(`Expected upper case keyword got ${keyword}`);
  }
  const words = keyword.split(" ");
  const regExps = words.map(createCaseInsensitiveRegex);

  return regExps.length == 1
    ? alias(regExps[0], keyword)
    : alias(seq(...regExps), keyword.replace(/ /g, "_"));
}

function createCaseInsensitiveRegex(word) {
  return new RegExp(
    word
      .split("")
      .map(letter => `[${letter.toLowerCase()}${letter.toUpperCase()}]`)
      .join(""),
  );
}

function sep1(rule, separator) {
  return seq(rule, repeat(seq(separator, rule)));
}

function sep(rule, separator) {
  return optional(sep1(rule, separator));
}

function numericType(keyword, number) {
  return seq(
    kw(keyword),
    optional(seq(
      "(", number,
      optional(seq(",", optional(choice("+", "-")), number)),
      ")",
    )),
  );
}

function uniqueNulls() {
  return optional(seq(kw("NULLS"), optional(kw("NOT")), kw("DISTINCT")));
}

function precisionType(keyword, number) {
  return seq(kw(keyword), optional(seq("(", number, ")")));
}

function columnList($) {
  return seq("(", sep1($.identifier, ","), ")");
}

function referentialOptions($) {
  const onDelete = seq(kw("ON DELETE"), $.referential_action);
  const onUpdate = seq(kw("ON UPDATE"), $.referential_action);
  return seq(
    optional(choice(kw("MATCH FULL"), kw("MATCH PARTIAL"), kw("MATCH SIMPLE"))),
    optional(choice(
      seq(onDelete, optional(onUpdate)),
      seq(onUpdate, optional(onDelete)),
    )),
  );
}

function signedNumber($) {
  return seq(optional(choice("+", "-")), $.number);
}

function sequenceOption($) {
  return choice(
    seq(kw("START"), optional(kw("WITH")), signedNumber($)),
    seq(kw("RESTART"), optional(seq(optional(kw("WITH")), signedNumber($)))),
    seq(kw("INCREMENT"), optional(kw("BY")), signedNumber($)),
    seq(choice(kw("MINVALUE"), kw("MAXVALUE"), kw("CACHE")), signedNumber($)),
    kw("NO MINVALUE"),
    kw("NO MAXVALUE"),
    kw("CYCLE"),
    kw("NO CYCLE"),
    seq(kw("SEQUENCE NAME"), $._relation_name),
  );
}

function exclusionElement($) {
  return seq(
    choice($.identifier, $.function_call, seq("(", $.expression, ")")),
    optional(seq(kw("COLLATE"), $._relation_name)),
    // Operator class
    optional($._relation_name),
    optional(choice(kw("ASC"), kw("DESC"))),
    optional(seq(kw("NULLS"), choice(kw("FIRST"), kw("LAST")))),
    kw("WITH"),
    choice(
      $._operator,
      seq(kw("OPERATOR"), "(", repeat(seq($.identifier, ".")), $._operator, ")"),
    ),
  );
}

// Operator precedence, from loosest to tightest, follows PostgreSQL.
const PREC = {
  or: 1,
  and: 2,
  not: 3,
  is: 4,
  comparison: 5,
  in: 6,
  additive: 7,
  multiplicative: 8,
  sign: 9,
  cast: 10,
};

module.exports = grammar({
  name: 'sql',

  // Match keywords as whole words, so CREATETABLE is an identifier.
  word: $ => $._unquoted_identifier,

  extras: $ => [/\s/, $.comment],
  externals: $ => [$._block_comment],

  rules: {
    source_file: $ => seq(repeat(seq($.statement, ";")), optional($.statement)),
    comment: $ => choice(token(seq("--", /[^\r\n]*/)), $._block_comment),
    statement: $ => choice(
      $.create_statement,
    ),
    expression: $ => choice(
      $.identifier,
      $.number,
      $.string,
      $.boolean,
      $.null,
      $.array,
      $.object,
      $.function_call,
      $.binary_expression,
      $.unary_expression,
      $.cast_expression,
      $.is_expression,
      $.in_expression,
      $.parenthesized_expression,
    ),
    create_statement: $ => choice(
      $.create_table_statement,
    ),
    create_table_statement: $ => seq(
      kw("CREATE"),
      optional(choice(kw("TEMPORARY"), kw("TEMP"), kw("UNLOGGED"))),
      kw("TABLE"),
      optional(kw("IF NOT EXISTS")),
      $._relation_name,
      seq(
        "(",
        sep(
          choice(
            $.column_def,
            $.table_constraint,
          ),
          ","
        ),
        ")",
      )
    ),
    column_def: $ => seq(
      $.identifier,
      $.column_type,
      repeat($.column_constraint),
    ),
    table_constraint: $ => seq(
      optional(seq(kw("CONSTRAINT"), $.identifier)),
      choice(
        seq(kw("CHECK"), "(", $.expression, ")", optional(kw("NO INHERIT"))),
        seq(
          kw("UNIQUE"),
          uniqueNulls(),
          columnList($),
        ),
        seq(
          kw("PRIMARY KEY"),
          columnList($),
        ),
        seq(
          kw("EXCLUDE"),
          optional(seq(kw("USING"), $.identifier)),
          "(", sep1(exclusionElement($), ","), ")",
          optional(seq(kw("WHERE"), "(", $.expression, ")")),
        ),
        seq(
          kw("FOREIGN KEY"),
          columnList($),
          kw("REFERENCES"),
          $._relation_name,
          optional(columnList($)),
          referentialOptions($),
        ),
      ),
      optional(choice(kw("DEFERRABLE"), kw("NOT DEFERRABLE"))),
      optional(choice(kw("INITIALLY DEFERRED"), kw("INITIALLY IMMEDIATE"))),
    ),
    referential_action: $ => choice(
      kw("NO ACTION"),
      kw("RESTRICT"),
      kw("CASCADE"),
      seq(choice(kw("SET NULL"), kw("SET DEFAULT")), optional(columnList($))),
    ),
    column_constraint: $ => choice(
      seq(
        optional(seq(kw("CONSTRAINT"), $.identifier)),
        choice(
          kw("NOT NULL"),
          kw("NULL"),
          seq(kw("CHECK"), "(", $.expression, ")", optional(kw("NO INHERIT"))),
          seq(kw("DEFAULT"), $.expression),
          seq(kw("GENERATED ALWAYS AS"), "(", $.expression, ")", kw("STORED")),
          seq(kw("GENERATED"), choice(kw("ALWAYS"), kw("BY DEFAULT")), kw("AS IDENTITY"), optional(seq("(", repeat1(sequenceOption($)), ")"))),
          // Accept an optional column list in addition to standard column UNIQUE.
          seq(kw("UNIQUE"), uniqueNulls(), optional(columnList($))),
          kw("PRIMARY KEY"),
          seq(
            kw("REFERENCES"),
            $._relation_name,
            optional(seq("(", $.identifier, ")")),
            referentialOptions($),
          ),
        ),
      ),
      kw("DEFERRABLE"),
      kw("NOT DEFERRABLE"),
      kw("INITIALLY DEFERRED"),
      kw("INITIALLY IMMEDIATE"),
    ),
    column_type: $ => seq(
      $._column_type,
      repeat(choice("[]", seq("[", optional($.number), "]"))),
    ),
    _column_type: $ => choice(
      kw("BIGINT"), kw("INT8"),
      kw("BIGSERIAL"), kw("SERIAL8"),
      precisionType("BIT", $.number),
      precisionType("BIT VARYING", $.number), precisionType("VARBIT", $.number),
      kw("BOOLEAN"), kw("BOOL"),
      kw("BOX"),
      kw("BYTEA"),
      precisionType("CHARACTER", $.number), precisionType("CHAR", $.number),
      precisionType("CHARACTER VARYING", $.number), precisionType("VARCHAR", $.number),
      kw("CIDR"),
      kw("CIRCLE"),
      kw("DATE"),
      kw("DOUBLE PRECISION"), kw("FLOAT8"),
      precisionType("FLOAT", $.number),
      kw("INET"),
      kw("INTEGER"), kw("INT"), kw("INT4"),
      precisionType("INTERVAL", $.number),
      kw("JSON"),
      kw("JSONB"),
      kw("LINE"),
      kw("LSEG"),
      kw("MACADDR"),
      kw("MACADDR8"),
      kw("MONEY"),
      numericType("NUMERIC", $.number), numericType("DECIMAL", $.number),
      kw("PATH"),
      kw("PG_LSN"),
      kw("POINT"),
      kw("POLYGON"),
      kw("REAL"), kw("FLOAT4"),
      kw("REGCLASS"),
      kw("SMALLINT"), kw("INT2"),
      kw("SMALLSERIAL"), kw("SERIAL2"),
      kw("SERIAL"), kw("SERIAL4"),
      kw("TEXT"),
      seq(precisionType("TIME", $.number), optional(kw("WITHOUT TIME ZONE"))),
      seq(precisionType("TIME", $.number), kw("WITH TIME ZONE")),
      precisionType("TIMETZ", $.number),
      seq(precisionType("TIMESTAMP", $.number), optional(kw("WITHOUT TIME ZONE"))),
      seq(precisionType("TIMESTAMP", $.number), kw("WITH TIME ZONE")),
      precisionType("TIMESTAMPTZ", $.number),
      kw("TSQUERY"),
      kw("TSVECTOR"),
      kw("UUID"),
      kw("XML"),
    ),
    _relation_name: $ => choice($.identifier, $.qualified_identifier),
    qualified_identifier: $ => seq($.identifier, ".", $.identifier),
    identifier: $ => choice(
      $._quoted_identifier,
      $._unquoted_identifier,
    ),
    // Keep comment markers and whitespace inside quoted tokens literal.
    _quoted_identifier: _ => token(seq('"', repeat1(choice(/[^"]/, '""')), '"')),
    number: $ => {
      const digits = /[0-9]+(_[0-9]+)*/;
      const exponent = seq(/[eE][\+-]?/, digits);

      return token(
        seq(
          choice(
            seq(digits, ".", optional(digits), optional(exponent)),
            seq(optional(digits), ".", digits, optional(exponent)),
            seq(digits, exponent),
            digits,
          ),
        ),
      );
    },
    string: _ => token(seq("'", repeat(choice(/[^']/, "''")), "'")),
    boolean: $ => choice(
      kw("TRUE"),
      kw("FALSE"),
    ),
    null: $ => kw("NULL"),
    array: $ => seq(
      "[",
      sep1($.expression, ","),
      "]",
    ),
    object: $ => seq(
      "{",
      sep1($.object_field, ","),
      "}",
    ),
    object_field: $ => seq(
      $.identifier,
      ":",
      $.expression,
    ),
    function_call: $ => seq(
      $.identifier,
      "(",
      sep($.expression, ","),
      ")",
    ),
    parenthesized_expression: $ => seq("(", $.expression, ")"),
    binary_expression: $ => choice(
      ...[
        [PREC.multiplicative, choice("*", "/", "%")],
        [PREC.additive, choice("+", "-")],
        [PREC.comparison, choice("=", "<>", "!=", "<", "<=", ">", ">=")],
        [PREC.and, kw("AND")],
        [PREC.or, kw("OR")],
      ].map(([precedence, operator]) =>
        prec.left(precedence, seq($.expression, operator, $.expression)),
      ),
    ),
    unary_expression: $ => choice(
      prec(PREC.sign, seq(choice("-", "+"), $.expression)),
      prec(PREC.not, seq(kw("NOT"), $.expression)),
    ),
    is_expression: $ => prec.left(PREC.is, seq(
      $.expression,
      kw("IS"),
      optional(kw("NOT")),
      choice($.null, $.boolean, kw("UNKNOWN")),
    )),
    in_expression: $ => prec.left(PREC.in, seq(
      $.expression,
      kw("IN"),
      "(", sep1($.expression, ","), ")",
    )),
    cast_expression: $ => prec.left(PREC.cast, seq(
      $.expression,
      "::",
      $.column_type,
    )),
    _operator: _ => /[-+*\/<>=~!@#%^&|`?]+/,
    // Keep this rule last: the lexer breaks ties by definition order, so keywords win.
    _unquoted_identifier: $ => /[\p{L}_][\p{L}\p{M}0-9_$]*/,
  }
});
