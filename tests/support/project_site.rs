//! Test support: the folder `project-site/`, the fixtures the project's site shows, and the
//! features of a folder ghg builds. `tests/project_site.rs` and `tests/project_site_scripts.rs` bring it
//! in with `#[path]`.

use std::collections::BTreeSet;
use std::fs::{create_dir_all, read_dir, read_to_string, remove_dir_all};
use std::path::{Path, PathBuf};
use std::process::Command;

use serde_json::Value;

pub(crate) fn repository() -> &'static Path {
    Path::new(env!("CARGO_MANIFEST_DIR"))
}

/// Builds `input` with `ghg`, which fails if any of its files cannot be read, and gives the
/// name of every feature's page, as the site's descriptor lists them, so of every feature ghg
/// read.
pub(crate) fn builds(input: &Path, name: &str) -> BTreeSet<String> {
    let site = scratch(name).join("site");
    let output = Command::new(env!("CARGO_BIN_EXE_ghg"))
        .args(["build", "--title", "Check", "--input"])
        .arg(input)
        .arg("--output")
        .arg(&site)
        .output()
        .expect("ghg runs");
    assert!(
        output.status.success(),
        "{}: {}",
        input.display(),
        text(&output.stderr)
    );
    let descriptor = read_to_string(site.join("data/site.json")).expect("the descriptor is read");
    let descriptor: Value = serde_json::from_str(&descriptor).expect("the descriptor is JSON");
    descriptor["features"]
        .as_array()
        .expect("a list")
        .iter()
        .map(|feature| feature["page"].as_str().expect("a page").to_string())
        .collect()
}

/// An empty folder of its own for one test.
pub(crate) fn scratch(name: &str) -> PathBuf {
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR"))
        .join("project-site")
        .join(name);
    let _ = remove_dir_all(&folder);
    create_dir_all(&folder).expect("the scratch folder is made");
    folder
}

/// The names in `project-site/fixtures-left-out`, without comments and blank lines.
pub(crate) fn fixtures_left_out() -> BTreeSet<String> {
    read_to_string(repository().join("project-site/fixtures-left-out"))
        .expect("project-site/fixtures-left-out is read")
        .lines()
        .map(|line| line.split('#').next().unwrap_or("").trim().to_string())
        .filter(|name| !name.is_empty())
        .collect()
}

pub(crate) fn fixture_folders() -> BTreeSet<String> {
    read_dir(repository().join("tests/fixtures"))
        .expect("tests/fixtures is listed")
        .map(|entry| entry.expect("an entry of tests/fixtures"))
        .filter(|entry| entry.path().is_dir())
        .map(|entry| entry.file_name().to_string_lossy().into_owned())
        .filter(|name| !name.starts_with('.'))
        .collect()
}

pub(crate) fn text(bytes: &[u8]) -> String {
    String::from_utf8_lossy(bytes).into_owned()
}
