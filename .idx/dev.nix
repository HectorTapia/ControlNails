# To learn more about how to use Nix to configure your environment
# see: https://developers.google.com/idx/guides/customize-idx-env
{ pkgs, ... }: {
  # Which nixpkgs channel to use.
  channel = "stable-23.11"; # or "unstable"

  # Use https://search.nixos.org/packages to find packages
  packages = [
    pkgs.python3
  ];

  # Sets environment variables in the workspace
  env = {};

  # Search for the extensions you want on https://open-vsx.org/ and use "publisher.id"
  idx.extensions = [
    "google.gemini-cli-vscode-ide-companion"
  ];

  # Enable previews and customize configuration based on documentation
  idx.previews = {
    enable = true;
    previews = {
      web = {
        # The command should be a list of strings with commas.
        # Use $PORT which is provided by the environment.
        command = [
          "python3"
          "-m"
          "http.server"
          "$PORT"
        ];
        manager = "web";
      };
    };
  };
}
