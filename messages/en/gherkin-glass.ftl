### gherkin-glass's own interface text, in English.
### docs/ARCHITECTURE.md, "Interface text", says how it is written and used.

## The command line.

## What each command does, and each option, as every help words it. fluent-bundle 0.16.0
## drops the spaces before a placeable that starts a line, so such a line starts with {"  "}.

-does-build = reads the feature files and writes a site without versions, or reports every file that cannot be read.
-does-serve = builds the site and serves it on this machine, to preview it.
-does-version-add = reads the feature files and adds them to the output folder as the version of that name.
-does-version-remove = removes the version of that name from the output folder.
-does-preview-add = reads the feature files and adds them to the output folder as the preview of that name, whose pages ask search engines not to index them.
-does-preview-remove = removes the preview of that name from the output folder.

-option-config = --config <file>: the configuration file to read, instead of ghg.toml in the current folder.
-option-input = --input <folder>: the folder of feature files to read, instead of the configuration's input.
-option-output = --output <folder>: the folder to write the site into, instead of the configuration's output.
-option-title = --title <text>: the site's title, instead of the configuration's title.
-option-front-page = --front-page <file>: the Markdown template of the site's front page, instead of the configuration's front_page.
-option-only = --only <file>: builds the site from the feature files the file lists, one path on each line, alone. --only - reads the list from standard input.
-option-keep-in-output = --keep-in-output <pattern>: leaves alone what the pattern matches in the output folder, in the gitignore syntax, instead of the configuration's keep_in_output. Give it once for each pattern.
-option-source-link = --source-link <address>: the address of each feature file's source, with {"{"}path{"}"} and {"{"}line{"}"}, instead of the configuration's source_link.
-option-allow-unnamed = --allow-unnamed <true or false>: whether features, rules and scenarios may have no name, instead of the configuration's allow_unnamed.
-option-collapse-rules = --collapse-rules <true or false>: whether rules start collapsed, instead of the configuration's collapse_rules.
-option-collapse-scenarios = --collapse-scenarios <true or false>: whether scenarios and backgrounds start collapsed, instead of the configuration's collapse_scenarios.
-option-show-tree = --show-tree <true or false>: whether the folder tree is shown when a reader first opens the site, instead of the configuration's show_tree.
-option-inline-backgrounds = --inline-backgrounds <true or false>: whether pages start with the backgrounds inside each scenario expanded, instead of the configuration's inline_backgrounds.
-option-accent-light = --accent-light <colour>: the light theme's accent colour, such as "#0b4f9c", instead of the configuration's accent_light.
-option-accent-dark = --accent-dark <colour>: the dark theme's accent colour, such as "#8cc4ff", instead of the configuration's accent_dark.
-option-tag-link = --tag-link <pattern> <address> <text>: links the tags the pattern matches to that address, with that text. Give it once for each link; the links given replace the configuration's tag_links.
-option-replace-existing-version = --replace-existing-version <true or false>: whether a build replaces the site or the version an earlier build wrote, instead of the configuration's replace_existing_version.
-option-message-format = --message-format <format>: human, the default, or json, which also prints one JSON object to standard output saying how the command ended, for a program to read.
-option-host = --host <address>: the address to listen on, instead of 127.0.0.1.
-option-port = --port <number>: the port to listen at, instead of 8000. 0 lets the system choose one.
-option-no-build = --no-build: serves the output folder as it is, without building it.
-option-watch = --watch: rebuilds the site when its files change, and reloads the pages open in a browser.
-option-help = --help, -h: prints this help.
-option-version = --version, -V: prints the version.

## The options of every command that reads the feature files.

-options-of-a-build =
    {"  "}{ -option-config }
    {"  "}{ -option-input }
    {"  "}{ -option-output }
    {"  "}{ -option-title }
    {"  "}{ -option-front-page }
    {"  "}{ -option-only }
    {"  "}{ -option-keep-in-output }
    {"  "}{ -option-source-link }
    {"  "}{ -option-allow-unnamed }
    {"  "}{ -option-collapse-rules }
    {"  "}{ -option-collapse-scenarios }
    {"  "}{ -option-show-tree }
    {"  "}{ -option-inline-backgrounds }
    {"  "}{ -option-accent-light }
    {"  "}{ -option-accent-dark }
    {"  "}{ -option-tag-link }

## ghg --help.

help =
    ghg turns a folder of Gherkin feature files into an accessible website.

    Usage: ghg <command> [options]

    Commands:
      build: { -does-build }
      serve: { -does-serve }
      version add <name>: { -does-version-add }
      version remove <name>: { -does-version-remove }
      preview add <name>: { -does-preview-add }
      preview remove <name>: { -does-preview-remove }

    Options of ghg build, ghg serve, ghg version add and ghg preview add:
    { -options-of-a-build }

    Options of ghg build, ghg serve and ghg version add only:
    {"  "}{ -option-replace-existing-version }

    Options of ghg version remove and ghg preview remove:
      --config <file>, --output <folder> and --keep-in-output <pattern>, as for ghg build.

    Options of every command but ghg serve:
    {"  "}{ -option-message-format }

    Options of ghg serve only:
    {"  "}{ -option-host }
    {"  "}{ -option-port }
    {"  "}{ -option-no-build }
    {"  "}{ -option-watch }

    Other options:
    {"  "}{ -option-help }
    {"  "}{ -option-version }

## --help after a command.

help-build =
    ghg build: { -does-build }

    Usage: ghg build [options]

    Options:
    { -options-of-a-build }
    {"  "}{ -option-replace-existing-version }
    {"  "}{ -option-message-format }
    {"  "}{ -option-help }
    {"  "}{ -option-version }

help-serve =
    ghg serve: { -does-serve }

    Usage: ghg serve [options]

    Options:
    { -options-of-a-build }
    {"  "}{ -option-replace-existing-version }
    {"  "}{ -option-host }
    {"  "}{ -option-port }
    {"  "}{ -option-no-build }
    {"  "}{ -option-watch }
    {"  "}{ -option-help }
    {"  "}{ -option-version }

help-version =
    Usage: ghg version <subcommand> <name> [options]

    Subcommands:
      add <name>: { -does-version-add }
      remove <name>: { -does-version-remove }

    ghg version add --help and ghg version remove --help list their options.

help-version-add =
    ghg version add <name>: { -does-version-add }

    Usage: ghg version add <name> [options]

    Options:
    { -options-of-a-build }
    {"  "}{ -option-replace-existing-version }
    {"  "}{ -option-message-format }
    {"  "}{ -option-help }
    {"  "}{ -option-version }

help-version-remove =
    ghg version remove <name>: { -does-version-remove }

    Usage: ghg version remove <name> [options]

    Options:
    {"  "}{ -option-config }
    {"  "}{ -option-output }
    {"  "}{ -option-keep-in-output }
    {"  "}{ -option-message-format }
    {"  "}{ -option-help }
    {"  "}{ -option-version }

help-preview =
    Usage: ghg preview <subcommand> <name> [options]

    Subcommands:
      add <name>: { -does-preview-add }
      remove <name>: { -does-preview-remove }

    ghg preview add --help and ghg preview remove --help list their options.

help-preview-add =
    ghg preview add <name>: { -does-preview-add }

    Usage: ghg preview add <name> [options]

    Options:
    { -options-of-a-build }
    {"  "}{ -option-message-format }
    {"  "}{ -option-help }
    {"  "}{ -option-version }

help-preview-remove =
    ghg preview remove <name>: { -does-preview-remove }

    Usage: ghg preview remove <name> [options]

    Options:
    {"  "}{ -option-config }
    {"  "}{ -option-output }
    {"  "}{ -option-keep-in-output }
    {"  "}{ -option-message-format }
    {"  "}{ -option-help }
    {"  "}{ -option-version }

version = ghg { $version }

## A mistake on the command line. $command is "ghg" or the command, such as
## "ghg build", "ghg version" or "ghg preview add".

missing-command = ghg needs a command, such as ghg build. ghg --help lists the commands.
unknown-command = ghg has no command named { $name }. ghg --help lists the commands.
unknown-option = { $command } has no option { $option }. ghg --help lists the options.
missing-value = The option { $option } needs a value.
unexpected-value = The option { $option } takes no value.
repeated-option = The option { $option } is given more than once.
unexpected-argument = { $command } takes no argument { $argument }.
not-a-port = The option --port needs a whole number from 0 to 65535, not { $value }.
not-a-message-format = The option --message-format takes human or json, not { $value }.
watch-without-build = The options --watch and --no-build cannot be used together.
only-without-build = The options --only and --no-build cannot be used together.
missing-subcommand = { $command } needs a subcommand, add or remove. ghg --help lists the commands.
unknown-subcommand = { $command } has no subcommand named { $name }, only add and remove. ghg --help lists the commands.
missing-name = { $command } needs a name, such as { $command } v1.0.0.

## One line of the report of what stops a build: the path, the line when
## there is one, and what is wrong.

problem = { $path }: { $message }
problem-with-line = { $path }:{ $line }: { $message }

## What is wrong with a file or folder of the input. Every $reason is the
## operating system's or a library's words.

input-missing = the input folder does not exist. Create it, or name another with input in ghg.toml or with --input.
input-cannot-be-listed = cannot be listed: { $reason }
input-cannot-be-read = cannot be read: { $reason }
input-syntax-error = Syntax error.
input-changed = changed while it was being read

## A block of a feature with no name, while the configuration's
## allow_unnamed is false. allow_unnamed is a key, never translated.

unnamed-feature = The feature has no name, and allow_unnamed is false.
unnamed-rule = The rule has no name, and allow_unnamed is false.
unnamed-scenario = The scenario has no name, and allow_unnamed is false.
unnamed-scenario-outline = The scenario outline has no name, and allow_unnamed is false.

## Two feature files whose pages would have the same name. $page is that
## name, and $first the input path of the file that has it.

same-page = has the same page, { $page }, as { $first }.

## A feature file whose page would be in the folder of the tag pages. $page
## is that page's name; tags is the folder's name, never translated.

in-tags-folder = has its page, { $page }, in the folder tags, which holds the tag pages.

## A feature file whose page would be the page of step sentences. $page is
## that page's name, steps.

reserved-page = has the same page, { $page }, as the step sentences.

## A feature file whose page would be the page of search results. $page is
## that page's name, search.

search-page-clash = has the same page, { $page }, as the search results.

## A file of the site that cannot be written. $reason is the operating
## system's words.

cannot-be-written = cannot be written: { $reason }

## A warning after a build that succeeded. $size is the size of the site's
## data in millions of bytes, with one decimal, such as 6.3.

site-data-large = The site's data is { $size } MB, larger than the 5 MB above which its pages and search can be slow to start, mostly on phones.

## What is wrong with the configuration file. $reason is the operating
## system's words, and $key a key as the file writes it.

config-cannot-be-read = cannot be read: { $reason }
config-unknown-key = ghg has no setting named { $key }.
config-not-text = { $key } must be text, in quotes.
config-not-boolean = { $key } must be true or false.
config-empty = { $key } must not be empty.
config-not-colour = { $key } must be a colour in hexadecimal, in quotes, such as "#0b4f9c".

## An accent colour that does not reach 7:1 against one of its theme's
## backgrounds. $colour and $background are colours in hexadecimal, such as
## #0b4f9c, and $ratio is the ratio reached, rounded down, such as 4.47.

config-accent-light-contrast = { $key } is { $colour }, which reaches only { $ratio }:1 against the light theme's background { $background }. It needs at least 7:1.
config-accent-dark-contrast = { $key } is { $colour }, which reaches only { $ratio }:1 against the dark theme's background { $background }. It needs at least 7:1.
config-not-table-list = tag_links must be a list of tables, each written [[tag_links]].
config-not-text-list = keep_in_output must be a list of text, each in quotes.
config-missing = { $key } is missing.
config-not-regex = { $key } is not a regular expression: { $reason }
config-regex-too-large = { $key } is too large a regular expression.
config-unknown-group = { $key } names the group { $group }, which the pattern does not have.

## The name of a version or a preview that cannot be one. assets, data,
## index.html, ghg-site.json, previews, con and nul are names, never translated.

invalid-kept-pattern = { $pattern } is not a pattern in the gitignore syntax: { $reason }
invalid-version-name = { $name } cannot be the name of a version or a preview. Such a name is made of letters, digits, dots, hyphens, underscores and plus signs, starts with a letter or a digit, does not end with a dot, and is not assets, data, index.html, ghg-site.json, previews, or a name Windows keeps for a device, such as con or nul.

## What stops a build without a version, said of the output folder.
## replace_existing_version is a key, never translated.

site-already-built = a site is already built here, and replace_existing_version is false.
site-holds-versions = the output folder holds versions of a site, so add a version with ghg version add, or build into another folder.
site-not-a-site = this is not a site ghg built, so it is left as it is. Build into an empty or new folder.

## What stops writing a build, said of its output folder or of a version's
## folder. Every $reason is the operating system's words.

output-cannot-be-read = cannot be read: { $reason }
output-cannot-be-written = cannot be written: { $reason }
output-not-safe = ghg did not write this, so the output folder is left as it is.
output-kept-clash = the pattern { $pattern } keeps this, but ghg writes it or the folder it is in, so the output folder is left as it is.
output-gherkin-glass-one = a site of gherkin-glass 1 is built here, which gherkin-glass 2 cannot add to, so it is left as it is. Build into an empty or new folder.

## A store in a format newer than this ghg's. $ghg is the version of ghg
## the marker names, such as 3.0.0.

output-newer-store = the site's data was written by ghg { $ghg }, in a newer format than this ghg reads, so it is left as it is. Use ghg { $ghg } or later.

## What stops a build writing its front page, said of the front page's
## template. $reason is the operating system's words.

front-page-cannot-be-read = cannot be read: { $reason }
front-page-no-title = has no level-one heading, written with one #, for the front page's title.
front-page-second-title = holds a second level-one heading, but a front page has one only.
front-page-no-marker = has no marker <!-- ghg:contents --> on a line of its own, where ghg puts its part of the front page.
front-page-second-marker = holds a second marker <!-- ghg:contents -->, but ghg puts its part of the front page in one place only.
front-page-marker-not-alone = the marker <!-- ghg:contents --> must be on a line of its own, outside any list, quote or table.
front-page-marker-too-deep = the marker <!-- ghg:contents --> follows a level 5 or level 6 heading, so ghg's own headings would have no level below it.
front-page-raw-html = raw HTML cannot be written in a front page; only the marker <!-- ghg:contents --> and other comments can.

## What stops adding a version or a preview, said of its folder, or of the
## output folder. replace_existing_version is a key, never translated.

version-already-built = the version { $name } is already built, and replace_existing_version is false.
version-missing = the site's data holds this version, but its folder is missing, so the output folder is left as it is.
version-holds-site = a site without versions is built here, so build it with ghg build, or add versions into another folder.
version-other-capitals = the output folder holds a version whose name differs from this one only in its capitals, which some systems would put in the same folder, so it is left as it is.
preview-other-capitals = the output folder holds a preview whose name differs from this one only in its capitals, which some systems would put in the same folder, so it is left as it is.

## What ghg version remove and ghg preview remove print when the output
## folder holds none of that name. $output is the output folder, and $name
## the name, as given.

version-nothing-to-remove = { $output }: holds no version { $name }, so nothing was removed.
preview-nothing-to-remove = { $output }: holds no preview { $name }, so nothing was removed.

## What ghg build adds, once the site is written, when neither the command
## line nor ghg.toml gives the site a title. title is a key, never translated.

no-title = The site has no title, so its home page is called Feature files. Set title in ghg.toml, or give --title.

## What ghg build and ghg serve say when they read no feature file, so that
## they write nothing:
## $input is the input folder, and $list the list of --only, - for standard
## input.

nothing-to-build = { $input }: the input folder holds no feature file, so no site was built.
nothing-to-build-only = { $list }: names no feature file of the input, so no site was built.
nothing-to-build-no-path = { $list }: names no path, so there is nothing to build.

## What ghg serve --watch says when the site it serves was built from no
## feature file, $input and $list as above.

empty-site = { $input }: the input folder holds no feature file, so the site served shows none.
empty-site-only = { $list }: names no feature file of the input, so the site served shows none.
empty-site-no-path = { $list }: names no path, so the site served shows none.

## ghg serve. $address is the address to open in a browser, $host an
## address to listen on as it was given, $port a port number, $path a
## path, and $reason the operating system's or a library's words.

serve-listening = The site is served at { $address }. Press Control+C to stop.
serve-rebuilt = The site was rebuilt.
serve-not-rebuilt = The site was not rebuilt, so the last site that built is still served.
serve-port-taken = Port { $port } is already in use. Choose another with --port.
serve-cannot-listen = ghg serve cannot listen at { $host }, port { $port }: { $reason }
serve-cannot-watch = ghg serve cannot watch { $path } for changes: { $reason }
serve-cannot-handle-signals = ghg serve cannot handle Control+C and the signals that stop it: { $reason }
serve-stopped = The site is no longer served.

## What ghg serve answers a browser with, as plain text.

serve-not-found = Nothing is at this address in the site.
serve-wrong-method = ghg serve answers only GET and HEAD requests.

## A shell's title and description, before the script draws a page in it.
## $site is the site's title, $version a version, worded as
## versions-development-version and versions-pre-release-version below word
## it, and $title the shell's title.

version-shell-title = { $site }, { $version }
shell-description = The feature files of { $title }, shown as pages.

### ghg:page-messages
### Every message below is a page's, which each shell carries for the script.

## A feature's page. $heading is the feature's keyword and name, and $path
## the feature file's path below the input folder, both as written.

page-title = { $heading }, { $path }
page-contents = Contents
collapse-all = Collapse all
expand-all = Expand all
source-link = Source: { $path }

## The page an address that names no page of its shell draws, its title
## its $heading, then the $site's title, and the paragraph drawn in place of
## a page whose site's data cannot be fetched or read.

page-missing = Nothing is at this address
page-missing-title = { $heading }, { $site }
page-missing-text = This site has no page at this address.
page-not-loaded = This page could not be loaded. Load it again, or check that the site is served.

## The control every page has to choose its theme, and its three choices.

theme = Theme
theme-system = System
theme-light = Light
theme-dark = Dark
## The name of every page's breadcrumb, a navigation landmark.

breadcrumb = Breadcrumb

## A folder's page. $folder is the folder's path below the input folder, and
## $site the site's title, the configuration's or default-title; and the
## headings of its folders and its features, which the home page has too.

folder-page-title = { $folder }, { $site }
folders = Folders
features = Features
default-title = Feature files

## Counts, on the home page and beside each feature of a folder page.

folder-count =
    { $count ->
        [one] { $count } folder
       *[other] { $count } folders
    }
feature-count =
    { $count ->
        [one] { $count } feature
       *[other] { $count } features
    }
rule-count =
    { $count ->
        [one] { $count } rule
       *[other] { $count } rules
    }
scenario-count =
    { $count ->
        [one] { $count } scenario
       *[other] { $count } scenarios
    }

## The accessible name of the button that shows a feature's contents on a
## folder page. It starts with the words of scenario-count, which the button
## shows. $feature is the feature's heading, as written.

feature-scenarios =
    { $count ->
        [one] { $count } scenario of { $feature }
       *[other] { $count } scenarios of { $feature }
    }

## First in every page, the dialog opened only when the page is opened from
## disk: its name, what it says, and its one button, which closes it.

opened-from-disk-title = Opened from disk
opened-from-disk = This site is meant to be served, so its pages cannot be shown when opened from disk, only its front page. Run ghg serve in the folder of your ghg.toml, or serve the site's folder with any web server, then open the address it gives.
opened-from-disk-agree = I agree

## What a shell opened from disk writes in its main, in place of a page it
## cannot draw, and what it says when JavaScript is turned off.

opened-from-disk-page = This page cannot be shown when opened from disk. Serve the site, then open the address the server gives.
needs-script = This site needs JavaScript to show its pages. Turn it on, then load this page again.

## Before every page's content: the link past the folder tree, the checkbox
## that shows or hides it, and the name of its landmark.

skip-to-content = Skip to content
show-folder-tree = Show the folder tree
folder-tree = Folder tree

## After every page's content: what built it. $name is gherkin-glass, a link
## to its repository, and $version the version of ghg, such as 0.1.0-alpha.2.

built-with = Built with { $name } { $version }

## First in every page's main content when the site was built with --only,
## and, on its home page, in place of its folders and features when none of
## the files --only lists is read.

only-note = This site shows only the feature files given with --only.
only-nothing-given = No feature file was given with --only.

## The heading of each background a scenario holds, the heading of the
## scenario's own steps after them, and the checkbox that chooses whether
## those or the backgrounds in their own place are expanded.

from-background = From the background
from-rule-background = From the rule's background
from-scenario = From the scenario
inline-backgrounds = Show backgrounds inside each scenario
## The tag pages. $tag is a tag as written, with its @, $scenario a
## scenario's heading, and $count a number of scenarios.

tag-index-title = Tags
tag-index-entry = { $tag }, { $count ->
    [0] no scenarios
    [one] one scenario
   *[other] { $count } scenarios
}
tag-index-empty = No feature file has a tag.
tag-page-title = Tag { $tag }
tag-no-scenario = None of its scenarios carries the tag.
tag-through-examples = { $scenario }, through its examples
tag-through-rule = { $scenario }, through its rule
tag-through-feature = { $scenario }, through its feature
## The versions page, at the root of a versioned site, whose title is the
## first link of the breadcrumb of every page of a version. $name is a
## version's name, as given, and $site the site's title.

versions-title = Versions
versions-page-title = Versions, { $site }
versions-development = Development versions
versions-releases = Releases
versions-pre-releases = Pre-releases
versions-development-version = { $name }, a development version
versions-pre-release-version = { $name }, a pre-release

## The end of the title of every page of a version, after the page's own
## $title: the $version, worded as the two messages above word it.

version-page-title = { $title }, { $version }

## A block's heading on a feature's page: its kind alone, or its kind and
## its $name. $kind is one of feature, background, rule, scenario,
## scenario-outline and examples, never shown; $name is as written in the
## file.

unnamed-heading =
    { $kind ->
        [feature] Feature
        [background] Background
        [rule] Rule
        [scenario-outline] Scenario outline
        [examples] Examples
       *[scenario] Scenario
    }
named-heading =
    { $kind ->
        [feature] Feature: { $name }
        [background] Background: { $name }
        [rule] Rule: { $name }
        [scenario-outline] Scenario outline: { $name }
        [examples] Examples: { $name }
       *[scenario] Scenario: { $name }
    }

## At the top of a block whose file writes its $kind, as unnamed-heading
## selects it, with another keyword: a note, whose $opener is a button that
## opens the dialog below, worded by keyword-note-opener with the $keyword as
## written in the file. The opener ends the sentence, its full stop included,
## so that nothing is left after the button, which wraps as one box, on a
## line of its own.

keyword-note =
    { $kind ->
        [feature] Note: in the Gherkin feature file, this feature is { $opener }
        [background] Note: in the Gherkin feature file, this background is { $opener }
        [rule] Note: in the Gherkin feature file, this rule is { $opener }
        [scenario-outline] Note: in the Gherkin feature file, this scenario outline is { $opener }
        [examples] Note: in the Gherkin feature file, these examples are { $opener }
       *[scenario] Note: in the Gherkin feature file, this scenario is { $opener }
    }
keyword-note-opener = defined with the keyword "{ $keyword }".

## The dialog that explains the note above, one on each page with such a
## note: its heading, its text and its one button.

note-dialog-title = About this note
note-dialog-text = Gherkin lets authors use different words for the same kind of block. For example, Scenario and Example both define a scenario, and Examples and Scenarios both define examples. This site names every block by its kind, so pages read the same whichever word was used. The note only tells you which word the feature file uses; it changes nothing about the block.
note-dialog-close = Got it

## An unnamed examples block, by its $place among its outline's blocks, from 1.

numbered-examples = Examples { $place }

## The block of the scenarios outside every rule, in a file with a rule.

outside-rules = Outside any rule

## After an outline's steps, before the list of its examples.

runs-for-each-row = Runs once for each row of these examples:

## An examples block with no row below its header, after its $heading.

nothing-to-run = { $heading } (nothing to run)

## In an examples block, the runs its rows produce, one per row. A
## produced scenario is named by its outline's $name and its row's $values, each
## value worded by example-value and separated by example-values-separator.
## $column and $value are as written.

runs-one-per-row = Runs, one per row
example-scenario-name = { $name } ({ $values })
example-value = { $column }: { $value }
example-values-separator = {", "}

## The lists of a feature's page, and of each of its blocks, in the other
## versions of a versioned site. $version is a version's name; $count is a
## number of blocks; $link is the link to a version, and $changes the counts
## of other-version-changed-blocks, other-version-not-there and
## other-version-only-there, joined by other-version-changes-separator.

other-versions-page = This page in other versions
other-versions-block = In other versions
other-versions-changed = Changed in
other-versions-missing = Not in
other-versions-unchanged = Unchanged in
other-version-newer = { $version }, newer
other-version-changes = { $link }: { $changes }
other-version-changed-blocks = { $count ->
    [one] 1 block changed
   *[other] { $count } blocks changed
}
other-version-not-there = { $count } not there
other-version-only-there = { $count } only there
other-version-changes-separator = {", "}

## The page of step sentences. $site is the site's title; $count is how many steps use a sentence;
## $heading is the heading of a step's block, and $path its feature file's
## path below the input folder, both as written; $link is the link that
## reads them, and $values the step's values, as written.

sentences-title = Step sentences
sentences-page-title = Step sentences, { $site }
sentences-given = Given
sentences-when = When
sentences-then = Then
sentences-none = No feature has a step.
sentence-uses = { $count ->
    [one] Used once.
   *[other] Used { $count } times.
}
sentence-use = { $heading }, { $path }
sentence-use-values = { $link }, with { $values }
sentence-values-separator = {", "}

## The search box on every page. The script puts what it found in place of
## each placeholder that is not $shown: $count is a number of results, $name,
## $feature, $rule and $outline the names of a block, its feature, its rule and
## its outline, $place an examples block's place among its outline's, from 1,
## and $words the words searched for.

search-label = Search features, rules and scenarios
search-loading = Loading search.
search-failed = Search could not be loaded.
search-none = No results.
search-count = Results: { $count }.
search-count-limited = Results: { $count }. The first { $shown } are listed.
# Stands in for the name of a block, a feature or a rule that has none, in
# the place of $name, $feature or $rule in the messages below.
search-no-name = no name
search-result-feature = { $name }, feature
search-result-rule = { $name }, rule in { $feature }
search-result-scenario = { $name }, scenario in { $feature }
search-result-scenario-in-rule = { $name }, scenario in { $rule }, { $feature }
search-result-scenario-outline = { $name }, scenario outline in { $feature }
search-result-scenario-outline-in-rule = { $name }, scenario outline in { $rule }, { $feature }
search-result-background = { $name }, background in { $feature }
search-result-background-in-rule = { $name }, background in { $rule }, { $feature }
search-result-examples = { $name }, examples in { $outline }, { $feature }
search-result-examples-in-rule = { $name }, examples in { $outline }, { $rule }, { $feature }
search-all-results = All results for "{ $words }"

## The page of search results. $site is the site's title. The script puts
## what it found in place of the other placeholders: $words are the words
## searched for, $count a number of results and $features of features,
## $blocks the headings of the blocks a result is in, each separated by
## search-page-separator.

search-page-heading = Search results
search-page-title = Search results, { $site }
search-page-heading-for = Results for "{ $words }"
search-page-title-for = Results for "{ $words }", { $site }
search-page-count = Results: { $count }. Features: { $features }.
search-page-within = In { $blocks }.
search-page-separator = {", "}
search-page-matching-steps = Matching steps:
search-page-matching-tags = Matching tags:
search-page-matching-cells = Matching cells:
