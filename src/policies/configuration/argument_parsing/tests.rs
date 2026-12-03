mod help;
mod key_option_mistakes;
mod key_options;
mod mistakes;
mod removing;
mod serving;

use std::collections::BTreeSet;
use std::path::PathBuf;

use clap::CommandFactory;
use rstest::rstest;

use super::*;
use crate::entities::{
    BuildOptions, BuildTarget, KeptInOutput, KeptPattern, MessageFormat, PathList, RemoveOptions,
    ServeMode, ServeOptions,
};
use crate::test_support::name;

fn parse(arguments: &[&str]) -> Result<Invocation, ArgumentError> {
    parse_arguments(arguments.iter().map(OsString::from))
}

fn build(options: BuildOptions) -> Result<Invocation, ArgumentError> {
    Ok(Invocation::Build {
        options,
        message_format: MessageFormat::Human,
    })
}

fn paths(config: Option<&str>, input: Option<&str>) -> BuildOptions {
    BuildOptions {
        config: config.map(PathBuf::from),
        input: input.map(PathBuf::from),
        ..BuildOptions::default()
    }
}

/// The long options `command` takes, without their dashes, but for
/// `--help` and `--version`, which every command takes.
fn long_options(command: &str) -> BTreeSet<String> {
    let mut arguments = Arguments::command();
    arguments.build();
    arguments
        .find_subcommand(command)
        .into_iter()
        .flat_map(|command| command.get_arguments())
        .filter_map(|argument| argument.get_long())
        .filter(|long| !is_every_command_s(long))
        .map(str::to_string)
        .collect()
}

/// The long options of `ghg build` that set how a site is built, which `ghg serve` takes too:
/// all but `--message-format`, which sets how `ghg build` says how it ended.
fn building_options() -> BTreeSet<String> {
    let mut options = long_options("build");
    options.remove("message-format");
    options
}

fn is_every_command_s(long: &str) -> bool {
    ["help", "version"].contains(&long)
}

#[test]
fn clap_accepts_the_commands_as_they_are_declared() {
    Arguments::command().debug_assert();
}

// Rule 56: ghg serve has the options of ghg build that set how a site is built.
#[test]
fn serve_takes_every_option_of_build_that_sets_how_a_site_is_built() {
    let serve = long_options("serve");
    assert!(
        building_options().is_subset(&serve),
        "ghg serve takes {serve:?}"
    );
}

#[rstest]
#[case::nothing(&["build"], paths(None, None))]
#[case::input_then_joined_config(
    &["build", "--input", "specs", "--config=ci/ghg.toml"],
    paths(Some("ci/ghg.toml"), Some("specs"))
)]
#[case::config_then_joined_input(
    &["build", "--config", "a.toml", "--input=b"],
    paths(Some("a.toml"), Some("b"))
)]
#[case::a_value_that_starts_with_a_dash(&["build", "--input", "--help"], paths(None, Some("--help")))]
#[case::nothing_after_the_end_of_the_options(&["build", "--"], paths(None, None))]
#[case::the_command_after_the_end_of_the_options(&["--", "build"], paths(None, None))]
#[case::an_output_folder(&["build", "--output=out"], BuildOptions {
    output: Some(PathBuf::from("out")),
    ..BuildOptions::default()
})]
#[case::a_title(&["build", "--title", "Banking & more"], BuildOptions {
    title: Some("Banking & more".into()),
    ..BuildOptions::default()
})]
// Rule 204.
#[case::a_list_of_files(&["build", "--only", "changed.txt"], BuildOptions {
    only: Some(PathList::File(PathBuf::from("changed.txt"))),
    ..BuildOptions::default()
})]
#[case::a_list_on_standard_input(&["build", "--only=-"], BuildOptions {
    only: Some(PathList::StandardInput),
    ..BuildOptions::default()
})]
// Rule 257.
#[case::a_version(&["version", "add", "v1.2.0", "--input=specs"], BuildOptions {
    input: Some(PathBuf::from("specs")),
    target: BuildTarget::Version(name("v1.2.0")),
    ..BuildOptions::default()
})]
#[case::a_version_not_replaced(&["version", "add", "--replace-existing-version", "false", "main"], BuildOptions {
    target: BuildTarget::Version(name("main")),
    replace_existing_version: Some(false),
    ..BuildOptions::default()
})]
// Rule 258.
#[case::a_preview(&["preview", "add", "pr-131", "--output", "site"], BuildOptions {
    output: Some(PathBuf::from("site")),
    target: BuildTarget::Preview(name("pr-131")),
    ..BuildOptions::default()
})]
// Rule 224.
#[case::patterns_to_keep(&["build", "--keep-in-output", ".nojekyll", "--keep-in-output=CNAME"], BuildOptions {
    keep_in_output: Some(KeptInOutput::new(vec![
        KeptPattern::new(".nojekyll").expect("valid"),
        KeptPattern::new("CNAME").expect("valid"),
    ])),
    ..BuildOptions::default()
})]
fn build_takes_its_options_in_either_spelling_and_order(
    #[case] arguments: &[&str],
    #[case] options: BuildOptions,
) {
    assert_eq!(parse(arguments), build(options));
}

#[rstest]
// Rule 231.
#[case::by_default(&["build"], MessageFormat::Human)]
#[case::for_a_person(&["build", "--message-format", "human"], MessageFormat::Human)]
#[case::for_a_program(&["build", "--message-format=json"], MessageFormat::Json)]
fn build_takes_its_message_format(#[case] arguments: &[&str], #[case] format: MessageFormat) {
    let Ok(Invocation::Build { message_format, .. }) = parse(arguments) else {
        panic!("{arguments:?} is not a build");
    };
    assert_eq!(message_format, format);
}

// Rule 18.
#[rstest]
#[case::help(&["--help"], Invocation::Help(CommandName::Ghg))]
#[case::h(&["-h"], Invocation::Help(CommandName::Ghg))]
#[case::help_before_build(&["--help", "build"], Invocation::Help(CommandName::Ghg))]
#[case::help_after_build(&["build", "--help"], Invocation::Help(CommandName::Build))]
#[case::help_after_options(&["serve", "--input", "x", "-h"], Invocation::Help(CommandName::Serve))]
#[case::help_after_version(&["version", "--help"], Invocation::Help(CommandName::Version))]
#[case::help_after_version_add(&["version", "add", "v1", "-h"], Invocation::Help(CommandName::VersionAdd))]
#[case::help_after_version_remove(&["version", "remove", "--help"], Invocation::Help(CommandName::VersionRemove))]
#[case::help_after_preview(&["preview", "-h"], Invocation::Help(CommandName::Preview))]
#[case::help_after_preview_add(&["preview", "add", "--help"], Invocation::Help(CommandName::PreviewAdd))]
#[case::help_after_preview_remove(&["preview", "remove", "pr-1", "--help"], Invocation::Help(CommandName::PreviewRemove))]
#[case::version(&["--version"], Invocation::Version)]
#[case::v(&["-V"], Invocation::Version)]
#[case::version_after_build(&["build", "-V"], Invocation::Version)]
#[case::the_first_of_both(&["-hV"], Invocation::Help(CommandName::Ghg))]
fn help_and_version_answer_wherever_they_are(
    #[case] arguments: &[&str],
    #[case] invocation: Invocation,
) {
    assert_eq!(parse(arguments), Ok(invocation));
}

#[cfg(unix)]
#[test]
fn a_path_is_kept_as_it_is_and_a_title_is_read_as_text() {
    use std::ffi::OsStr;
    use std::os::unix::ffi::OsStrExt;
    let not_unicode = OsStr::from_bytes(b"a\xff");
    let arguments = [
        OsStr::new("build"),
        OsStr::new("--input"),
        not_unicode,
        OsStr::new("--title"),
        not_unicode,
    ];
    assert_eq!(
        parse_arguments(arguments.map(OsString::from)),
        build(BuildOptions {
            input: Some(PathBuf::from(not_unicode)),
            title: Some("a\u{fffd}".into()),
            ..BuildOptions::default()
        })
    );
}
