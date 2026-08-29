echo "Uninstalling Turnout.js - password may be required"
sudo rm -f /usr/local/bin/turnout
plugin_path_file="$HOME/.config/Turnout/swiftbar_plugin_path"
if [ -f "$plugin_path_file" ]; then
    rm -f "$(cat "$plugin_path_file")"
    rm -f "$plugin_path_file"
fi
rm -rf ~/.config/Turnout
sudo rm -f /tmp/turnout-status.txt
sudo rm -f /tmp/turnout-status.tmp
echo "Uninstallation complete.  Would you like to uninstall SwiftBar as well? (y/n)"
read -r response
if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
    if command -v brew &> /dev/null; then
        brew uninstall --cask swiftbar
        if [ $? -eq 0 ]; then
            echo "SwiftBar uninstalled successfully."
        else
            echo "Failed to uninstall SwiftBar. Please try uninstalling it manually."
        fi
    else
        echo "Homebrew is not installed. Please uninstall SwiftBar manually."
    fi
fi