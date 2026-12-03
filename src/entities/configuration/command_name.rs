//! Entity: the command, or the command and its subcommand, that the arguments name.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum CommandName {
    /// `ghg` itself, when the arguments name no command.
    Ghg,
    Build,
    Serve,
    /// `ghg version`, when the arguments name none of its subcommands.
    Version,
    VersionAdd,
    VersionRemove,
    /// `ghg preview`, when the arguments name none of its subcommands.
    Preview,
    PreviewAdd,
    PreviewRemove,
}

impl CommandName {
    /// As a person types it, such as `ghg version add`.
    pub(crate) fn as_typed(self) -> &'static str {
        match self {
            CommandName::Ghg => "ghg",
            CommandName::Build => "ghg build",
            CommandName::Serve => "ghg serve",
            CommandName::Version => "ghg version",
            CommandName::VersionAdd => "ghg version add",
            CommandName::VersionRemove => "ghg version remove",
            CommandName::Preview => "ghg preview",
            CommandName::PreviewAdd => "ghg preview add",
            CommandName::PreviewRemove => "ghg preview remove",
        }
    }
}
