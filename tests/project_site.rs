//! The project's own site, checked against `project-site/`.

#![expect(
    clippy::expect_used,
    clippy::unwrap_used,
    clippy::indexing_slicing,
    reason = "a test file's helpers are test code, which clippy.toml lets panic"
)]

use std::collections::BTreeSet;
use std::fs::{read_dir, read_to_string};
use std::path::{Path, PathBuf};
use std::process::Command;

use gherkin::{Feature, GherkinEnv, Scenario, Step};

#[path = "support/project_site.rs"]
mod project_site;
#[path = "support/site_files.rs"]
mod site_files;
#[path = "support/store_json.rs"]
mod store_json;
#[path = "support/version_placeholder.rs"]
mod version_placeholder;

use project_site::{builds, fixture_folders, fixtures_left_out, repository, scratch, text};
use site_files::assert_same_site;

/// The feature files under `folder`, as paths from it.
fn feature_files(folder: &Path) -> BTreeSet<PathBuf> {
    let mut found = BTreeSet::new();
    let mut folders = vec![PathBuf::new()];
    while let Some(relative) = folders.pop() {
        for entry in read_dir(folder.join(&relative)).expect("the folder is listed") {
            let entry = entry.expect("an entry of the folder");
            let path = relative.join(entry.file_name());
            if entry.path().is_dir() {
                folders.push(path);
            } else if path
                .extension()
                .is_some_and(|extension| extension == "feature")
            {
                found.insert(path);
            }
        }
    }
    found
}

/// The media type written after a doc string's opening delimiter, on the line after its step.
fn media_type<'a>(source: &'a str, step: &Step) -> Option<&'a str> {
    let opener = source.lines().nth(step.position.line)?.trim();
    let rest = opener
        .strip_prefix("\"\"\"")
        .or_else(|| opener.strip_prefix("```"))?
        .trim();
    Some(rest).filter(|rest| !rest.is_empty())
}

// What it holds: rules 178 and 179.

#[test]
fn every_fixture_left_out_exists_and_says_why() {
    let text = read_to_string(repository().join("project-site/fixtures-left-out")).unwrap();
    let mut said_why = false;
    for line in text.lines().map(str::trim) {
        if line.starts_with('#') {
            said_why = true;
        } else if line.is_empty() {
            said_why = false;
        } else {
            assert!(said_why, "a comment says why {line} is left out");
            assert!(fixture_folders().contains(line), "{line} is a fixture");
            said_why = false;
        }
    }
}

#[test]
fn every_fixture_the_site_shows_reads_with_no_problem() {
    let shown: Vec<_> = fixture_folders()
        .difference(&fixtures_left_out())
        .cloned()
        .collect();
    assert!(!shown.is_empty());
    for name in shown {
        builds(&repository().join("tests/fixtures").join(&name), &name);
    }
}

/// Every scenario of a feature, its rules' included.
fn scenarios(feature: &Feature) -> impl Iterator<Item = &Scenario> {
    feature
        .scenarios
        .iter()
        .chain(feature.rules.iter().flat_map(|rule| &rule.scenarios))
}

fn steps(feature: &Feature) -> impl Iterator<Item = &Step> {
    let backgrounds = feature
        .background
        .iter()
        .chain(feature.rules.iter().flat_map(|rule| &rule.background));
    backgrounds
        .flat_map(|background| &background.steps)
        .chain(scenarios(feature).flat_map(|scenario| &scenario.steps))
}

fn non_empty(text: &Option<String>) -> bool {
    text.as_deref().is_some_and(|text| !text.trim().is_empty())
}

// Rule 179: the example suite's site, the same as its committed copy byte
// for byte, so that a change to any page shows in review. `cargo xtask build`
// writes the copy again.

#[test]
fn the_example_suite_s_site_is_its_committed_copy() {
    let written = scratch("example-site").join("site");
    let result = Command::new(env!("CARGO_BIN_EXE_ghg"))
        .args(["build", "--config"])
        .arg(repository().join("project-site/ghg.toml"))
        .arg("--output")
        .arg(&written)
        .output()
        .expect("ghg runs");
    assert_eq!(text(&result.stderr), "");
    assert_eq!(result.status.code(), Some(0));
    assert_same_site(&written, &repository().join("project-site/expected"));
}

#[test]
fn the_example_suite_shows_every_construct() {
    let suite = repository().join("project-site/features");
    builds(&suite, "suite");
    let mut shown = BTreeSet::new();
    let mut show = |construct: &'static str, here: bool| {
        if here {
            shown.insert(construct);
        }
    };
    for path in feature_files(&suite) {
        let source = read_to_string(suite.join(&path)).unwrap();
        let feature = &Feature::parse(&source, GherkinEnv::default()).expect("parsed");
        show("folders within folders", path.components().count() > 2);
        show(
            "a language other than English",
            !["Feature", "Business Need", "Ability"].contains(&feature.keyword.as_str()),
        );
        show("a feature's tags", !feature.tags.is_empty());
        show("a feature's description", non_empty(&feature.description));
        show("a feature's background", feature.background.is_some());
        show("a rule", !feature.rules.is_empty());
        for rule in &feature.rules {
            show("a rule's tags", !rule.tags.is_empty());
            show("a rule's description", non_empty(&rule.description));
            show("a rule's background", rule.background.is_some());
        }
        for scenario in scenarios(feature) {
            show("a scenario as Example", scenario.keyword == "Example");
            show(
                "an outline as Scenario Template",
                scenario.keyword == "Scenario Template",
            );
            show("a scenario's tags", !scenario.tags.is_empty());
            show("a scenario's description", non_empty(&scenario.description));
            show("several examples blocks", scenario.examples.len() > 1);
            for examples in &scenario.examples {
                show("examples as Scenarios", examples.keyword == "Scenarios");
                show("named examples", non_empty(&examples.name));
                show("unnamed examples", !non_empty(&examples.name));
                show("an examples block's tags", !examples.tags.is_empty());
            }
        }
        for step in steps(feature) {
            if let Some(table) = &step.table {
                show("a data table", true);
                let cells = table.rows.iter().flatten();
                show(
                    "a | in a table's cell",
                    cells.clone().any(|cell| cell.contains('|')),
                );
            }
            if let Some(content) = &step.docstring {
                show(
                    "a doc string with a media type",
                    media_type(&source, step).is_some(),
                );
                show(
                    "a doc string without one",
                    media_type(&source, step).is_none(),
                );
                show(
                    "an escaped delimiter",
                    content.contains(r#"\"\"\""#) || content.contains(r"\`\`\`"),
                );
            }
        }
        let delimiters = source.lines().map(str::trim);
        show(
            "a doc string in backticks",
            delimiters.clone().any(|line| line.starts_with("```")),
        );
        show(
            "a doc string in quotes",
            delimiters.clone().any(|line| line.starts_with("\"\"\"")),
        );
    }
    let every: BTreeSet<_> = [
        "folders within folders",
        "a language other than English",
        "a feature's tags",
        "a feature's description",
        "a feature's background",
        "a rule",
        "a rule's tags",
        "a rule's description",
        "a rule's background",
        "a scenario as Example",
        "an outline as Scenario Template",
        "examples as Scenarios",
        "a scenario's tags",
        "a scenario's description",
        "several examples blocks",
        "named examples",
        "unnamed examples",
        "an examples block's tags",
        "a data table",
        "a | in a table's cell",
        "a doc string with a media type",
        "a doc string without one",
        "an escaped delimiter",
        "a doc string in backticks",
        "a doc string in quotes",
    ]
    .into_iter()
    .collect();
    assert_eq!(
        every.difference(&shown).collect::<Vec<_>>(),
        Vec::<&&str>::new(),
        "constructs the example suite does not show"
    );
}

// Rule 179: the other English words for a scenario, an outline and an
// examples block are all in one feature, so the suite's other English
// features read with only the usual ones.
#[test]
fn the_other_english_keywords_are_in_a_feature_of_their_own() {
    let suite = repository().join("project-site/features");
    let holding: Vec<_> = feature_files(&suite)
        .into_iter()
        .filter(|path| uses_other_words(&suite.join(path)))
        .collect();
    assert_eq!(holding, [PathBuf::from("other-gherkin-syntax.feature")]);
}

/// Whether the feature file at `path` writes a scenario as `Example`, an
/// outline as `Scenario Template` or an examples block as `Scenarios`.
fn uses_other_words(path: &Path) -> bool {
    let source = read_to_string(path).unwrap();
    let feature = Feature::parse(&source, GherkinEnv::default()).expect("parsed");
    scenarios(&feature).any(is_written_in_other_words)
}

fn is_written_in_other_words(scenario: &Scenario) -> bool {
    ["Example", "Scenario Template"].contains(&scenario.keyword.as_str())
        || scenario
            .examples
            .iter()
            .any(|examples| examples.keyword == "Scenarios")
}
