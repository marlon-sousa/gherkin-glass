//! The project's own site, as the scripts of `project-site/` assemble its input, publish it and write
//! its front page, which run only on Unix.

#![cfg(unix)]
#![expect(
    clippy::expect_used,
    clippy::unwrap_used,
    clippy::indexing_slicing,
    reason = "a test file's helpers are test code, which clippy.toml lets panic"
)]

use std::env::{join_paths, split_paths, var_os};
use std::fs::{copy, create_dir_all, read_dir, read_to_string, remove_dir_all, write};
use std::io::Write;
use std::path::Path;
use std::process::{Command, Output, Stdio};

use rstest::rstest;
use serde_json::Value;

#[path = "support/project_site.rs"]
mod project_site;

use project_site::{builds, fixture_folders, fixtures_left_out, repository, scratch, text};

// What it holds: rules 178 and 179.

#[test]
fn the_input_holds_the_example_suite_and_the_fixtures_and_reads_with_no_problem() {
    let input = scratch("input").join("input");
    let output = Command::new(repository().join("project-site/assemble-input.sh"))
        .arg(&input)
        .output()
        .expect("the script runs");
    assert!(output.status.success(), "{}", text(&output.stderr));

    let mut expected = builds(&repository().join("project-site/features"), "suite-pages");
    for name in fixture_folders().difference(&fixtures_left_out()) {
        let fixture = repository().join("tests/fixtures").join(name);
        let pages = builds(&fixture, &format!("pages-{name}"));
        expected.extend(pages.iter().map(|page| format!("fixtures/{name}/{page}")));
    }
    assert_eq!(builds(&input, "input-site"), expected);
}

#[test]
fn the_input_is_never_written_over_an_existing_folder() {
    let existing = scratch("existing");
    let output = Command::new(repository().join("project-site/assemble-input.sh"))
        .arg(&existing)
        .output()
        .expect("the script runs");
    assert_eq!(output.status.code(), Some(1));
}

// How a release adds to it: rules 180 and 181.

/// `git` with `arguments`, run in `folder`, with no configuration but the
/// identity a commit needs.
fn git(folder: &Path, arguments: &[&str]) -> Output {
    Command::new("git")
        .args(["-c", "user.name=Test", "-c", "user.email=test@example.com"])
        .args(arguments)
        .current_dir(folder)
        .env("GIT_CONFIG_GLOBAL", "/dev/null")
        .env("GIT_CONFIG_NOSYSTEM", "1")
        .env_remove("GIT_DIR")
        .env_remove("GIT_WORK_TREE")
        .env_remove("GIT_INDEX_FILE")
        .env_remove("GIT_COMMON_DIR")
        .output()
        .expect("git runs")
}

fn git_ok(folder: &Path, arguments: &[&str]) -> String {
    let output = git(folder, arguments);
    assert!(
        output.status.success(),
        "git {arguments:?}: {}",
        text(&output.stderr)
    );
    text(&output.stdout)
}

/// `project-site/publish.sh` with `arguments`, run in the checkout `folder`.
fn publish(folder: &Path, arguments: &[&str]) -> Output {
    Command::new(repository().join("project-site/publish.sh"))
        .args(arguments)
        .current_dir(folder)
        .env("GIT_CONFIG_GLOBAL", "/dev/null")
        .env("GIT_CONFIG_NOSYSTEM", "1")
        .env_remove("GIT_DIR")
        .env_remove("GIT_WORK_TREE")
        .env_remove("GIT_INDEX_FILE")
        .env_remove("GIT_COMMON_DIR")
        .output()
        .expect("the script runs")
}

fn publish_ok(folder: &Path, arguments: &[&str]) {
    let output = publish(folder, arguments);
    assert!(
        output.status.success(),
        "publish.sh {arguments:?}: {}",
        text(&output.stderr)
    );
}

/// A checkout of `remote`, as a release's run starts with.
fn checkout(remote: &Path, folder: &Path) {
    git_ok(
        folder.parent().unwrap(),
        &[
            "clone",
            "--quiet",
            remote.to_str().unwrap(),
            folder.to_str().unwrap(),
        ],
    );
}

/// The files of gh-pages on `remote`, each with its blob.
fn published(remote: &Path) -> Vec<String> {
    git_ok(remote, &["ls-tree", "-r", "gh-pages"])
        .lines()
        .map(|line| line.split_once(' ').unwrap().1.to_string())
        .collect()
}

fn path(folder: &Path) -> &str {
    folder.to_str().unwrap()
}

fn commits(remote: &Path) -> usize {
    git_ok(remote, &["rev-list", "--count", "gh-pages"])
        .trim()
        .parse()
        .unwrap()
}

#[test]
fn each_release_adds_only_its_own_folder_and_the_versions_page() {
    let folder = scratch("publish");
    let remote = folder.join("remote.git");
    git_ok(&folder, &["init", "--quiet", "--bare", "remote.git"]);
    let seed = folder.join("seed");
    checkout(&remote, &seed);
    write(seed.join("README.md"), "The repository.\n").unwrap();
    git_ok(&seed, &["add", "README.md"]);
    git_ok(&seed, &["commit", "--quiet", "-m", "start"]);
    git_ok(&seed, &["push", "--quiet", "origin", "HEAD"]);

    // The first release creates the branch, with .nojekyll.
    let first = folder.join("first");
    checkout(&remote, &first);
    let site = folder.join("first-pages");
    publish_ok(&first, &["open", path(&site)]);
    let mut names: Vec<_> = read_dir(&site)
        .unwrap()
        .map(|entry| entry.unwrap().file_name().into_string().unwrap())
        .collect();
    names.sort();
    assert_eq!(names, [".git", ".nojekyll"]);
    create_dir_all(site.join("v0.1.0")).unwrap();
    write(site.join("v0.1.0/index.html"), "0.1.0\n").unwrap();
    write(site.join("index.html"), "v0.1.0\n").unwrap();
    create_dir_all(site.join("assets/0.1.0")).unwrap();
    write(site.join("assets/0.1.0/versions.css"), "a {}\n").unwrap();
    publish_ok(&first, &["publish", path(&site), "v0.1.0"]);
    let after_first = published(&remote);
    let files: Vec<_> = after_first
        .iter()
        .map(|line| line.split('\t').nth(1).unwrap())
        .collect();
    assert_eq!(
        files,
        [
            ".nojekyll",
            "assets/0.1.0/versions.css",
            "index.html",
            "v0.1.0/index.html"
        ]
    );
    assert_eq!(commits(&remote), 1);

    // A later release that changed an earlier version publishes nothing.
    let second = folder.join("second");
    checkout(&remote, &second);
    let site = folder.join("second-pages");
    publish_ok(&second, &["open", path(&site)]);
    assert_eq!(
        read_to_string(site.join("v0.1.0/index.html")).unwrap(),
        "0.1.0\n"
    );
    create_dir_all(site.join("v0.2.0")).unwrap();
    write(site.join("v0.2.0/index.html"), "0.2.0\n").unwrap();
    write(site.join("index.html"), "v0.2.0\nv0.1.0\n").unwrap();
    create_dir_all(site.join("assets/0.2.0")).unwrap();
    write(site.join("assets/0.2.0/versions.css"), "b {}\n").unwrap();
    write(site.join("v0.1.0/index.html"), "changed\n").unwrap();
    let output = publish(&second, &["publish", path(&site), "v0.2.0"]);
    assert_eq!(output.status.code(), Some(1));
    assert!(text(&output.stderr).contains("v0.1.0/index.html"));
    assert_eq!(published(&remote), after_first);

    // Nor does one that changed the folder of assets of an earlier ghg.
    write(site.join("v0.1.0/index.html"), "0.1.0\n").unwrap();
    write(site.join("assets/0.1.0/versions.css"), "changed {}\n").unwrap();
    let output = publish(&second, &["publish", path(&site), "v0.2.0"]);
    assert_eq!(output.status.code(), Some(1));
    assert!(text(&output.stderr).contains("assets/0.1.0/versions.css"));
    assert_eq!(published(&remote), after_first);

    // Without those changes, it adds its folder, its assets and the versions page alone.
    write(site.join("assets/0.1.0/versions.css"), "a {}\n").unwrap();
    publish_ok(&second, &["publish", path(&site), "v0.2.0"]);
    let after_second = published(&remote);
    assert_eq!(commits(&remote), 2);
    for line in after_first
        .iter()
        .filter(|line| line.contains("v0.1.0/") || line.ends_with(".nojekyll"))
    {
        assert!(after_second.contains(line), "{line} stays as it was");
    }
    assert!(
        after_second
            .iter()
            .any(|line| line.ends_with("\tv0.2.0/index.html"))
    );

    // Publishing the same build again adds no commit.
    publish_ok(&second, &["publish", path(&site), "v0.2.0"]);
    assert_eq!(commits(&remote), 2);

    // Publishing a version again replaces its folder, removals included.
    create_dir_all(site.join("v0.2.0/more")).unwrap();
    write(site.join("v0.2.0/more/page.html"), "more\n").unwrap();
    publish_ok(&second, &["publish", path(&site), "v0.2.0"]);
    assert_eq!(commits(&remote), 3);
    remove_dir_all(site.join("v0.2.0/more")).unwrap();
    publish_ok(&second, &["publish", path(&site), "v0.2.0"]);
    assert_eq!(commits(&remote), 4);
    assert_eq!(published(&remote), after_second);

    // A name that is not one folder is refused.
    for version in [
        "",
        ".",
        "..",
        ".hidden",
        "a/b",
        "index.html",
        "assets",
        "ghg-site.json",
    ] {
        let output = publish(&second, &["publish", path(&site), version]);
        assert_eq!(output.status.code(), Some(1), "{version:?}");
    }
}

#[test]
fn a_release_onto_a_site_of_gherkin_glass_1_adds_its_versions_again() {
    // Rule 180: a gh-pages branch that holds an output folder of gherkin-glass 1 is emptied
    // but for a new .nojekyll, its versions, the folders its marker names, are named for the
    // release to add again, one commit each, and nothing is pushed until the release's own
    // version is added.
    let folder = scratch("publish-again");
    let remote = folder.join("remote.git");
    git_ok(&folder, &["init", "--quiet", "--bare", "remote.git"]);
    let seed = folder.join("seed");
    checkout(&remote, &seed);
    git_ok(&seed, &["checkout", "--quiet", "--orphan", "gh-pages"]);
    for version in ["v1.0.0", "v1.1.0"] {
        create_dir_all(seed.join(version)).unwrap();
        write(seed.join(format!("{version}/index.html")), "1.x\n").unwrap();
    }
    create_dir_all(seed.join("assets")).unwrap();
    write(seed.join("assets/gherkin-glass.css"), "a {}\n").unwrap();
    create_dir_all(seed.join("notes")).unwrap();
    write(seed.join("notes/kept.txt"), "not a version\n").unwrap();
    write(seed.join("index.html"), "v1.1.0\nv1.0.0\n").unwrap();
    write(
        seed.join("ghg-versions.json"),
        "{\"versions\":{\"v1.0.0\":[],\"v1.1.0\":[]}}\n",
    )
    .unwrap();
    write(seed.join(".nojekyll"), "").unwrap();
    git_ok(&seed, &["add", "--all"]);
    git_ok(&seed, &["commit", "--quiet", "-m", "site: v1.1.0"]);
    git_ok(&seed, &["push", "--quiet", "origin", "gh-pages"]);
    let published_by_1 = published(&remote);

    let release = folder.join("release");
    checkout(&remote, &release);
    let site = folder.join("pages");
    let opened = publish(&release, &["open", path(&site)]);
    assert!(opened.status.success(), "{}", text(&opened.stderr));
    assert_eq!(text(&opened.stdout), "v1.0.0\nv1.1.0\n");
    let mut names: Vec<_> = read_dir(&site)
        .unwrap()
        .map(|entry| entry.unwrap().file_name().into_string().unwrap())
        .collect();
    names.sort();
    assert_eq!(names, [".git", ".nojekyll"]);

    // Each version added again is committed, and nothing is pushed yet.
    for version in ["v1.0.0", "v1.1.0"] {
        create_dir_all(site.join(version)).unwrap();
        write(site.join(format!("{version}/index.html")), "2\n").unwrap();
        write(site.join("index.html"), format!("{version}\n")).unwrap();
        write(site.join("ghg-site.json"), "{\"format\":1}\n").unwrap();
        publish_ok(&release, &["commit", path(&site), version]);
    }
    assert_eq!(published(&remote), published_by_1);
    assert_eq!(commits(&remote), 1);

    // The release's own version pushes them all, each a commit of its own.
    create_dir_all(site.join("v2.0.0")).unwrap();
    write(site.join("v2.0.0/index.html"), "2\n").unwrap();
    write(site.join("index.html"), "v2.0.0\n").unwrap();
    publish_ok(&release, &["publish", path(&site), "v2.0.0"]);
    assert_eq!(commits(&remote), 4);
    let files: Vec<_> = published(&remote)
        .iter()
        .map(|line| line.split('\t').nth(1).unwrap().to_string())
        .collect();
    assert_eq!(
        files,
        [
            ".nojekyll",
            "ghg-site.json",
            "index.html",
            "v1.0.0/index.html",
            "v1.1.0/index.html",
            "v2.0.0/index.html"
        ]
    );
    let subjects = git_ok(&remote, &["log", "--format=%s", "gh-pages"]);
    assert_eq!(
        subjects,
        "site: v2.0.0\nsite: v1.1.0\nsite: v1.0.0\nsite: v1.1.0\n"
    );

    // A site of gherkin-glass 2 is kept as it is, and names no version to add again.
    let next = folder.join("next");
    checkout(&remote, &next);
    let site = folder.join("next-pages");
    let opened = publish(&next, &["open", path(&site)]);
    assert!(opened.status.success(), "{}", text(&opened.stderr));
    assert_eq!(text(&opened.stdout), "");
    assert_eq!(
        read_to_string(site.join("v2.0.0/index.html")).unwrap(),
        "2\n"
    );
}

/// `project-site/publish.sh rebuild <pages> <front page>`, run in the checkout `folder` with
/// ghg on the path and `versions` on standard input.
fn rebuild(folder: &Path, pages: &Path, front_page: &Path, versions: &str) -> Output {
    let ghg = Path::new(env!("CARGO_BIN_EXE_ghg")).parent().unwrap();
    let mut search = vec![ghg.to_path_buf()];
    search.extend(split_paths(&var_os("PATH").unwrap()));
    let mut child = Command::new(repository().join("project-site/publish.sh"))
        .args(["rebuild", path(pages), path(front_page)])
        .current_dir(folder)
        .env("PATH", join_paths(search).unwrap())
        .env("GIT_CONFIG_GLOBAL", "/dev/null")
        .env("GIT_CONFIG_NOSYSTEM", "1")
        .env_remove("GIT_DIR")
        .env_remove("GIT_WORK_TREE")
        .env_remove("GIT_INDEX_FILE")
        .env_remove("GIT_COMMON_DIR")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .expect("the script runs");
    child
        .stdin
        .take()
        .unwrap()
        .write_all(versions.as_bytes())
        .unwrap();
    child.wait_with_output().unwrap()
}

#[test]
fn a_version_of_gherkin_glass_1_is_built_again_from_its_own_tag() {
    // Rule 180: each version named is built with ghg from the example suite and the
    // fixtures of its own tag, gathered by that tag's assemble-input.sh, and committed on
    // its own; a version with no tag stops the rebuild, naming it, and commits nothing more.
    let folder = scratch("rebuild");
    let remote = folder.join("remote.git");
    git_ok(&folder, &["init", "--quiet", "--bare", "remote.git"]);
    let seed = folder.join("seed");
    checkout(&remote, &seed);
    create_dir_all(seed.join("project-site/features")).unwrap();
    create_dir_all(seed.join("tests/fixtures/only")).unwrap();
    copy(
        repository().join("project-site/assemble-input.sh"),
        seed.join("project-site/assemble-input.sh"),
    )
    .unwrap();
    write(seed.join("project-site/fixtures-left-out"), "").unwrap();
    write(
        seed.join("project-site/features/lending.feature"),
        "Feature: Lending\n  Scenario: Borrowing\n    Given a book\n",
    )
    .unwrap();
    write(
        seed.join("tests/fixtures/only/kept.feature"),
        "Feature: Kept\n  Scenario: Kept\n    Given a fixture\n",
    )
    .unwrap();
    git_ok(&seed, &["add", "--all"]);
    git_ok(&seed, &["commit", "--quiet", "-m", "v1.0.0"]);
    git_ok(&seed, &["tag", "v1.0.0"]);
    git_ok(&seed, &["push", "--quiet", "--tags", "origin", "HEAD"]);

    let release = folder.join("release");
    checkout(&remote, &release);
    let site = folder.join("pages");
    publish_ok(&release, &["open", path(&site)]);
    let front_page = folder.join("front-page.md");
    write(&front_page, "# Examples\n\n<!-- ghg:contents -->\n").unwrap();

    let built = rebuild(&release, &site, &front_page, "v1.0.0\n");
    assert!(built.status.success(), "{}", text(&built.stderr));
    let descriptor: Value =
        serde_json::from_str(&read_to_string(site.join("data/versions/v1.0.0.json")).unwrap())
            .unwrap();
    let pages: Vec<_> = descriptor["features"]
        .as_array()
        .unwrap()
        .iter()
        .map(|feature| feature["page"].as_str().unwrap().to_string())
        .collect();
    assert_eq!(pages, ["fixtures/only/kept", "lending"]);
    assert_eq!(
        git_ok(&site, &["log", "--format=%s"]),
        "site: v1.0.0\n",
        "committed on its own"
    );
    assert_eq!(
        git_ok(&remote, &["branch", "--list", "gh-pages"]),
        "",
        "nothing pushed"
    );

    let missing = rebuild(&release, &site, &front_page, "v0.9.0\nv1.0.0\n");
    assert_eq!(missing.status.code(), Some(1));
    assert!(text(&missing.stderr).starts_with("v0.9.0: "));
    assert_eq!(git_ok(&site, &["log", "--format=%s"]), "site: v1.0.0\n");
}

/// `ghg version add` of the site's input as `version`, into `site`, a
/// checkout of gh-pages, keeping `.nojekyll` and `.git` as the release does.
fn build_site(input: &Path, site: &Path, version: &str) {
    let output = Command::new(env!("CARGO_BIN_EXE_ghg"))
        .args(["version", "add", version])
        .args(["--title", "gherkin-glass examples", "--input"])
        .arg(input)
        .arg("--output")
        .arg(site)
        .args(["--keep-in-output", ".nojekyll", "--keep-in-output", ".git"])
        .current_dir(input)
        .output()
        .expect("ghg runs");
    assert!(output.status.success(), "{}", text(&output.stderr));
}

#[test]
fn a_release_publishes_what_ghg_builds_and_keeps_the_earlier_ones() {
    let folder = scratch("release");
    let remote = folder.join("remote.git");
    git_ok(&folder, &["init", "--quiet", "--bare", "remote.git"]);
    let input = folder.join("input");
    let assembled = Command::new(repository().join("project-site/assemble-input.sh"))
        .arg(&input)
        .output()
        .expect("the script runs");
    assert!(assembled.status.success(), "{}", text(&assembled.stderr));

    let mut before = Vec::new();
    for version in ["v0.1.0", "v0.2.0"] {
        let checked_out = folder.join(format!("checkout-{version}"));
        checkout(&remote, &checked_out);
        let site = folder.join(format!("pages-{version}"));
        publish_ok(&checked_out, &["open", path(&site)]);
        build_site(&input, &site, version);
        publish_ok(&checked_out, &["publish", path(&site), version]);
        let after = published(&remote);
        for line in before
            .iter()
            .filter(|line: &&String| line.contains("\tv0.1.0/"))
        {
            assert!(after.contains(line), "{line} stays as it was");
        }
        before = after;
    }
    assert_eq!(commits(&remote), 2);
    for page in [
        "index.html",
        "ghg-site.json",
        "v0.1.0/index.html",
        "v0.2.0/index.html",
        "data/versions/v0.2.0.json",
    ] {
        assert!(
            before
                .iter()
                .any(|line| line.ends_with(&format!("\t{page}"))),
            "{page} is published"
        );
    }
}

#[test]
fn every_release_s_site_opens_on_the_readme_of_its_tag() {
    // Rules 192 and 193: the front page made from the README holds the marker, after the
    // part only the site shows, and without the part only GitHub shows, and builds as the
    // versions page's template; the release makes it and passes it to the build.
    let scratch = scratch("readme-front-page");
    let front_page = scratch.join("front-page.md");
    let made = front_page_of(&repository().join("README.md"), &front_page);
    assert_eq!(text(&made.stderr), "");
    assert!(made.status.success());
    let site = scratch.join("site");
    let output = Command::new(env!("CARGO_BIN_EXE_ghg"))
        .args(["version", "add", "v0.1.0"])
        .args(["--title", "gherkin-glass examples", "--input"])
        .arg(repository().join("project-site/features"))
        .arg("--front-page")
        .arg(&front_page)
        .arg("--output")
        .arg(&site)
        .output()
        .expect("ghg runs");
    assert_eq!(text(&output.stderr), "");
    assert!(output.status.success());
    let page = read_to_string(site.join("index.html")).expect("the versions page is read");
    assert!(page.contains("<title>gherkin-glass</title>"), "{page}");
    assert!(
        page.contains(
            "<a href=\"https://github.com/marlon-sousa/gherkin-glass\">its repository on GitHub</a>"
        ),
        "{page}"
    );
    assert!(page.contains("<h2>Status</h2>\n<p>"), "{page}");
    assert!(
        page.contains("<h2>The example suite</h2>\n<p>Each version of gherkin-glass builds"),
        "{page}"
    );
    assert!(page.contains("<h3 id=\"releases\">Releases</h3>"), "{page}");
    assert!(!page.contains("Contributing"), "{page}");
    let workflow = read_to_string(repository().join(".github/workflows/site.yml"))
        .expect("the site's workflow is read");
    assert!(
        workflow.contains(
            "\n        run: project-site/front-page.sh README.md \"$RUNNER_TEMP/front-page.md\"\n"
        ),
        "{workflow}"
    );
    assert!(
        workflow.contains(
            "project-site/publish.sh build \"$RUNNER_TEMP/pages\" \"$VERSION\" \"$RUNNER_TEMP/input\" \"$RUNNER_TEMP/front-page.md\"\n"
        ),
        "{workflow}"
    );
    let script = read_to_string(repository().join("project-site/publish.sh"))
        .expect("the publishing script is read");
    assert!(
        script.contains("\n    --front-page \"$front_page\" \\\n"),
        "{script}"
    );
}

/// Rule 193: each part marked for one place is kept or left out with its marks, and every
/// other line is kept as it is.
#[test]
fn the_front_page_keeps_the_site_s_parts_and_leaves_out_github_s() {
    let scratch = scratch("front-page-marks");
    let readme = scratch.join("README.md");
    write(
        &readme,
        "# Title\n\n<!-- site-only\nOn the site.\n-->\n\
         <!-- github-only -->\nOn GitHub.\n<!-- end github-only -->\n\
         <!-- ghg:contents -->\nEverywhere.\n",
    )
    .unwrap();
    let front_page = scratch.join("front-page.md");
    let output = front_page_of(&readme, &front_page);
    assert_eq!(text(&output.stderr), "");
    assert!(output.status.success());
    assert_eq!(
        read_to_string(&front_page).unwrap(),
        "# Title\n\nOn the site.\n<!-- ghg:contents -->\nEverywhere.\n"
    );
}

/// Rule 193: a mark out of place stops the script, naming its line, and nothing is written.
#[rstest]
#[case::nested(
    "nested",
    "<!-- site-only\n<!-- github-only -->\n",
    "2: a GitHub-only part opens inside another part."
)]
#[case::nested_site(
    "nested-site",
    "<!-- github-only -->\n<!-- site-only\n",
    "2: a site-only part opens inside another part."
)]
#[case::never_closed(
    "never-closed",
    "# Title\n<!-- site-only\nText.\n",
    "2: this part is never closed."
)]
#[case::closing_alone("closing-alone", "# Title\n-->\n", "2: --> closes no site-only part.")]
#[case::closing_the_other(
    "closing-the-other",
    "<!-- github-only -->\n-->\n",
    "2: --> closes no site-only part."
)]
#[case::end_alone(
    "end-alone",
    "<!-- end github-only -->\n",
    "1: <!-- end github-only --> closes no GitHub-only part."
)]
fn a_mark_out_of_place_stops_the_front_page(
    #[case] name: &str,
    #[case] readme_text: &str,
    #[case] message: &str,
) {
    let scratch = scratch(&format!("front-page-{name}"));
    let readme = scratch.join("README.md");
    write(&readme, readme_text).unwrap();
    let front_page = scratch.join("front-page.md");
    let output = front_page_of(&readme, &front_page);
    assert!(!output.status.success());
    assert_eq!(
        text(&output.stderr),
        format!("{}:{message}\n", readme.display())
    );
    assert!(!front_page.exists());
}

/// `project-site/front-page.sh`, writing the front page made from `readme` into `front_page`.
fn front_page_of(readme: &Path, front_page: &Path) -> Output {
    Command::new(repository().join("project-site/front-page.sh"))
        .arg(readme)
        .arg(front_page)
        .output()
        .expect("the script runs")
}

/// Rule 223: the crate's README is what `project-site/crate-readme.sh` writes from the README.
#[test]
fn the_crate_s_readme_is_written_from_the_readme() {
    let scratch = scratch("crate-readme");
    let crate_readme = scratch.join("README.crate.md");
    let output = Command::new(repository().join("project-site/crate-readme.sh"))
        .arg(repository().join("README.md"))
        .arg(&crate_readme)
        .output()
        .expect("the script runs");
    assert_eq!(text(&output.stderr), "");
    assert!(output.status.success());
    let written = read_to_string(&crate_readme).expect("the crate's README is written");
    let committed = read_to_string(repository().join("README.crate.md"))
        .expect("the committed crate's README is read");
    assert_eq!(
        committed, written,
        "README.crate.md is not what README.md gives: run project-site/crate-readme.sh README.md README.crate.md"
    );
    assert!(!written.contains("## Contributing"), "{written}");
    assert!(
        written.contains(
            "to show what its pages look like.\n\nSee them on [the project's site](https://marlon-sousa.github.io/gherkin-glass/).\n"
        ),
        "{written}"
    );
}
