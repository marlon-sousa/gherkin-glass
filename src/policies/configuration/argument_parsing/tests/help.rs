//! Rule 18: each command's help names its own options, and no other, and words each line as
//! `ghg --help` does.

use std::collections::BTreeSet;

use clap::CommandFactory;
use i18n_embed_fl::fl;
use rstest::rstest;

use super::Arguments;
use crate::policies::CATALOGUE;

/// The long options clap gives the command `path` names, such as `["version", "add"]`, without
/// their dashes.
fn options_of(path: &[&str]) -> BTreeSet<String> {
    let mut arguments = Arguments::command();
    arguments.build();
    let command = path
        .iter()
        .try_fold(&arguments, |command, name| command.find_subcommand(name));
    command
        .into_iter()
        .flat_map(|command| command.get_arguments())
        .filter_map(|argument| argument.get_long())
        .map(str::to_string)
        .collect()
}

/// The long options the lines of `help` name, each line `  --<option>` followed by its
/// value, its short form or its description.
fn options_named_in(help: &str) -> BTreeSet<String> {
    help.lines()
        .filter_map(|line| line.strip_prefix("  --"))
        .filter_map(option_name)
        .map(str::to_string)
        .collect()
}

/// The option a line of the help names, the line's start without its dashes, up to its value,
/// its short form or its description.
fn option_name(line: &str) -> Option<&str> {
    line.split([' ', ':', ',']).next()
}

/// The lines of `help` that are not about an option.
fn lines_of_commands(help: &str) -> impl Iterator<Item = &str> {
    help.lines().filter(is_about_a_command)
}

fn is_about_a_command(line: &&str) -> bool {
    !line.starts_with("  --")
}

/// Every command, and every subcommand of `ghg version` and `ghg preview`.
const COMMANDS: [&[&str]; 6] = [
    &["build"],
    &["serve"],
    &["version", "add"],
    &["version", "remove"],
    &["preview", "add"],
    &["preview", "remove"],
];

// Rule 18.
#[test]
fn the_help_names_every_option() {
    let options = COMMANDS.iter().flat_map(|path| options_of(path)).collect();
    assert_eq!(options_named_in(&fl!(CATALOGUE, "help")), options);
}

#[rstest]
#[case::build(&["build"], fl!(CATALOGUE, "help-build"))]
#[case::serve(&["serve"], fl!(CATALOGUE, "help-serve"))]
#[case::version_add(&["version", "add"], fl!(CATALOGUE, "help-version-add"))]
#[case::version_remove(&["version", "remove"], fl!(CATALOGUE, "help-version-remove"))]
#[case::preview_add(&["preview", "add"], fl!(CATALOGUE, "help-preview-add"))]
#[case::preview_remove(&["preview", "remove"], fl!(CATALOGUE, "help-preview-remove"))]
fn a_command_s_help_names_exactly_its_options(#[case] path: &[&str], #[case] help: String) {
    let options = options_of(path);
    assert!(options.contains("help"), "clap gives {path:?} --help");
    assert_eq!(options_named_in(&help), options, "{help}");
}

#[rstest]
#[case::version("version", fl!(CATALOGUE, "help-version"))]
#[case::preview("preview", fl!(CATALOGUE, "help-preview"))]
fn a_command_with_subcommands_names_them_and_where_their_options_are(
    #[case] command: &str,
    #[case] help: String,
) {
    for subcommand in ["add", "remove"] {
        assert!(
            help.contains(&format!("\n  {subcommand} <name>: ")),
            "{help}"
        );
        assert!(
            help.contains(&format!("ghg {command} {subcommand} --help")),
            "{help}"
        );
    }
    assert_eq!(options_named_in(&help), BTreeSet::new(), "{help}");
}

// Rule 18: each line of a command's help is worded as ghg --help words it.
#[rstest]
#[case::build(fl!(CATALOGUE, "help-build"), "ghg build: ", "  build: ", 1)]
#[case::serve(fl!(CATALOGUE, "help-serve"), "ghg serve: ", "  serve: ", 1)]
#[case::version_add(
    fl!(CATALOGUE, "help-version-add"),
    "ghg version add <name>: ",
    "  version add <name>: ",
    1
)]
#[case::version_remove(
    fl!(CATALOGUE, "help-version-remove"),
    "ghg version remove <name>: ",
    "  version remove <name>: ",
    1
)]
#[case::preview_add(
    fl!(CATALOGUE, "help-preview-add"),
    "ghg preview add <name>: ",
    "  preview add <name>: ",
    1
)]
#[case::preview_remove(
    fl!(CATALOGUE, "help-preview-remove"),
    "ghg preview remove <name>: ",
    "  preview remove <name>: ",
    1
)]
#[case::version(fl!(CATALOGUE, "help-version"), "  ", "  version ", 2)]
#[case::preview(fl!(CATALOGUE, "help-preview"), "  ", "  preview ", 2)]
fn a_command_s_help_words_each_line_as_the_whole_help_does(
    #[case] help: String,
    #[case] start: &str,
    #[case] start_in_the_whole_help: &str,
    #[case] commands: usize,
) {
    let whole_help = fl!(CATALOGUE, "help");
    let lines_of_the_whole_help: BTreeSet<&str> = whole_help.lines().collect();
    let what_commands_do: BTreeSet<String> = lines_of_commands(&help)
        .filter_map(|line| line.strip_prefix(start))
        .map(|rest| format!("{start_in_the_whole_help}{rest}"))
        .collect();
    let lines_of_options = help.lines().filter(|line| line.starts_with("  --"));
    let shared: BTreeSet<&str> = what_commands_do
        .iter()
        .map(String::as_str)
        .chain(lines_of_options)
        .collect();
    assert_eq!(what_commands_do.len(), commands, "{help}");
    assert!(
        shared.is_subset(&lines_of_the_whole_help),
        "{:?} not in:\n{whole_help}",
        shared
            .difference(&lines_of_the_whole_help)
            .collect::<Vec<_>>()
    );
}
