fn main() {
    let src_dir = std::path::Path::new("src");

    let mut c_config = cc::Build::new();
    c_config.include(&src_dir);
    c_config
        .flag_if_supported("-Wno-unused-parameter")
        .flag_if_supported("-Wno-unused-but-set-variable")
        .flag_if_supported("-Wno-trigraphs");
    for filename in ["parser.c", "scanner.c", "tree_sitter/parser.h"] {
        let path = src_dir.join(filename);
        println!("cargo:rerun-if-changed={}", path.display());
        if filename.ends_with(".c") {
            c_config.file(path);
        }
    }
    c_config.compile("parser");
}
