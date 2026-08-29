chmod +x Turnout.js
echo "Installing Turnout.js to /usr/local/bin..."
echo "You may be prompted for your password to allow the installation"
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
SCRIPT_NAME="Turnout.js"
CMD_NAME="turnout"
INSTALL_DIR="/usr/local/bin"
sudo ln -sf "$SCRIPT_DIR/$SCRIPT_NAME" "$INSTALL_DIR/$CMD_NAME"
mkdir -p "$HOME/Library/Application Support/Turnout"
ln -sf "$SCRIPT_DIR/background.js" "$HOME/Library/Application Support/Turnout/background.js"
if [ $? -eq 0 ]; then
    echo "Success! You can now run Turnout.js by typing '$CMD_NAME' in your terminal."
else
    echo "Installation failed."
fi
echo "Would you like to enable the SwiftBar plugin? (y/n)"
read -r response
if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
    echo "Installing SwiftBar..."
    if ! command -v brew &> /dev/null; then
        echo "Homebrew is not installed. Please install Homebrew first."
        echo "Would you like to install Homebrew? (y/n)"
        read -r brew_response
        if [[ "$brew_response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
            /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
        else
            echo "Homebrew installation skipped. Please install it manually and rerun the script."
            exit 1
        fi
    fi
    brew install --cask swiftbar
    if [ $? -eq 0 ]; then
        echo "SwiftBar installed successfully."
    fi
    echo "What is the path to your SwiftBar plugins directory?"
    read -r swiftbar_dir
    if [[ "$swiftbar_dir" == "~" ]]; then
        swiftbar_dir="$HOME"
    elif [[ "$swiftbar_dir" == "~"/* ]]; then
        swiftbar_dir="$HOME/${swiftbar_dir#\~/}"
    fi
    if [ -d "$swiftbar_dir" ]; then
        mkdir -p "$swiftbar_dir"
        ln -sf "$SCRIPT_DIR/TurnoutControl.5s.js" "$swiftbar_dir/TurnoutControl.5s.js"
        mkdir -p "$HOME/.config/Turnout"
        printf '%s\n' "$swiftbar_dir/TurnoutControl.5s.js" > "$HOME/.config/Turnout/swiftbar_plugin_path"
        echo "SwiftBar plugin installed successfully."
    else
        echo "The specified directory does not exist. Please ensure you provide the correct path."
    fi
fi
echo "Installation complete."
turnout --version
turnout --help
turnout config --help