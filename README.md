# Turnout

**Switch tracks. Change models. Keep the data flowing.**

Turnout is a high-performance, OpenAI-compatible routing layer that sits between your tools and your LLMs. Instead of updating API keys and model strings in every single app, you point them all to Turnout and switch your backend provider globally with a single command.

Whether you're jumping between providers or need to see what model your frontend is using, Turnout is the tool for you!

## Why Turnout?

- **Unified Endpoint**: One OpenAI-compatible API (`http://localhost:11435`) for all your tools.
- **Global Switching**: Change the model for *every* connected application simultaneously.
- **Provider Agnostic**: Route to any provider (OpenAI, Anthropic, Local, etc.) that follows the standard.
- **Zero Friction**: Manage everything via a sleek CLI or a native macOS menu bar plugin for SwiftBar.
- **Local First**: Designed to work seamlessly with local LLM runners like Ollama.

## Prerequisites

- **Node.js**: Required to run the Turnout server and SwiftBar plugin.

- **Node.js**: Required to run the Turnout server and SwiftBar plugin.

## Installation

The project ships a convenient shell script to install the `turnout` command and optional SwiftBar plugin.

```bash
# clone the repo
git clone https://github.com/28Pins/Turnout.git
cd turnout

# run the installer (you may be prompted for your password)
./install.sh
```

The installer will:
1. Create a symlink `/usr/local/bin/turnout` pointing to `Turnout.js`.
2. Set up a background script in `~/Library/Application Support/Turnout`.
3. Optionally install the SwiftBar plugin.

After installation, you can verify with:

```bash
turnout --version
turnout --help
```

## Usage

The `turnout` command allows you to manage AI model routing from your terminal. The server runs on port `11435` and is OpenAI compatible.

### Quick Test
You can verify the server is working with a simple `curl` request:

```bash
curl http://localhost:11435/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "model": "current",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

### Basic Commands
- `turnout ls` or `turnout list`: List all available models.
- `turnout current`: Show the currently active model.
- `turnout switch <provider>:<model>`: Switch to a specific model.
- `turnout status`: Check the server status (streaming, generating, idle, error, offline).
- `turnout stop`: Stop the Turnout server.

### Configuration
By default, Turnout uses the configuration file located at `~/.config/Turnout/config.json`.

You can specify a custom configuration file using:
`turnout config <absolute_path_to_json_file>`

To restore a previous configuration from backup:
`turnout config --undo`

#### Configuration Format
The configuration must be a `.json` file with the following structure:
```json
{
  "providers": [
    {
      "name": "provider1",
      "endpoint": "endpoint_url",
      "api_key": "your_api_key",
      "models": ["model:42b", "lab/model-max:42b-cloud"],
      "auto_detect": true,
      "refresh_rate": 120,
      "command": "ollama serve"
    }
  ],
  "current_model": "provider1>model:42b"
}
```

## SwiftBar Plugin


Turnout includes a SwiftBar plugin (`TurnoutControl.5s.js`) that provides a menu bar interface for:
- **Real-time Status**: Monitor if Turnout is idle, generating, streaming, or offline.
- **Model Switching**: Quickly switch between available AI models and providers.
- **Configuration**: Direct access to edit your `config.json` file.
- **Server Control**: Start and stop the Turnout server directly from the menu.

## Contributing

Pull requests are welcome. Please open an issue first to discuss changes.

## Uninstall

To remove the `turnout` command and any installed components, run the provided uninstall script:

```bash
./uninstall.sh
```

The script will:
1. Remove the `/usr/local/bin/turnout` symlink.
2. Delete the background script and configuration.
3. Optionally uninstall SwiftBar if it was installed.

## License

This project is licensed under the 28Pins/NoAILicense.

---
*Inspired by the efficiency of a [train turnout](https://en.wikipedia.org/wiki/Turnout_(railway))—switching tracks effortlessly to keep the data flowing.*

