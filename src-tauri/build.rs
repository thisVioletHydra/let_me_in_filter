fn main() {
    if std::env::var("CARGO_CFG_TARGET_OS").unwrap() == "macos" {
        let dir = std::env::var("OUT_DIR").unwrap();
        let target = std::env::var("TARGET")
            .unwrap()
            .replace("aarch64", "arm64")
            .replace("darwin", "macosx14.0");
        println!("cargo:rerun-if-changed=src/platform.swift");
        assert!(
            std::process::Command::new("swiftc")
                .args([
                    "-target",
                    &target,
                    "-parse-as-library",
                    "-emit-library",
                    "-static",
                    "-O",
                    "src/platform.swift",
                    "-o",
                    &format!("{dir}/libplatform.a")
                ])
                .status()
                .unwrap()
                .success()
        );
        println!("cargo:rustc-link-search=native={dir}");
        println!("cargo:rustc-link-search=native=/usr/lib/swift");
        println!("cargo:rustc-link-lib=static=platform");
    }
    tauri_build::build()
}
