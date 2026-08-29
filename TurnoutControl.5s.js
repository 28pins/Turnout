#!/usr/bin/env node
// <xbar.title>Turnout Control</xbar.title>
// <xbar.version>v1.0</xbar.version>
// <xbar.author>Sam Clark</xbar.author>
// <xbar.author.github>28pins</xbar.author.github>
// <xbar.desc>Provides insight and control over AI model routing when using Turnout.</xbar.desc>
// <xbar.image>https://github.com/28pins/Turnout/raw/main/Turnout.png</xbar.image>
// <xbar.dependencies>node</xbar.dependencies>
// <xbar.abouturl>https://github.com/28pins/Turnout</xbar.abouturl>
// <swiftbar.hideAbout>true</swiftbar.hideAbout>
// <swiftbar.hideRunInTerminal>true</swiftbar.hideRunInTerminal>
// <swiftbar.hideLastUpdated>true</swiftbar.hideLastUpdated>
// <swiftbar.hideDisablePlugin>true</swiftbar.hideDisablePlugin>
// <swiftbar.hideSwiftBar>true</swiftbar.hideSwiftBar>
// <swiftbar.refreshOnOpen>true</swiftbar.refreshOnOpen>

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
try {
    if (execSync('which turnout').toString().trim() === '') {
        console.log(`Error\n---\nTurnout is not installed.\nClick here to install. | bash=/bin/bash param1=-c param2='curl -fsSL https://raw.githubusercontent.com/28pins/Turnout/main/install.sh | bash'`);
        process.exit(0);
    }
} catch (error) {
    console.log(`Error\n---\nTurnout is not installed.\nClick here to install. | bash=/bin/bash param1=-c param2='curl -fsSL https://raw.githubusercontent.com/28pins/Turnout/main/install.sh | bash'`);
    process.exit(0);
}
function main() {
    const status = execSync('turnout status').toString().trim();
    const currentModelLine = execSync('turnout current').toString().trim();
    const currentModelMatch = currentModelLine.match(/^Current model:\s*(.*?)\s+from provider\s+(.*)$/i);
    const currentModel = currentModelMatch ? currentModelMatch[1].trim() : '';
    const currentProvider = currentModelMatch ? currentModelMatch[2].trim() : '';
    const availableModelsRaw = execSync('turnout list').toString().trim().split('\n');
    let availableModels = [];
    for (let i = 0; i < availableModelsRaw.length; i++) {
        const model = availableModelsRaw[i].trim();
        if (model.startsWith('- ')) {
            const lastProvider = availableModels[availableModels.length - 1];
            if (lastProvider) {
                lastProvider.models.push(model.substring(2).trim());
            }
        } else if (model.startsWith('(') && model.endsWith(')')) {
            const lastProvider = availableModels[availableModels.length - 1];
            if (lastProvider) {
                lastProvider.hostname = model.slice(1, -1);
            }
        } else if (model.startsWith('=====') && model.endsWith('=====')) {
            const providerName = model.replace(/^=====\s*|\s*=====$/g, '').trim();
            availableModels.push({ providerName, hostname: '', models: [] });
        }
    }

    // If idle, show "Idle" in the menu bar and offer a button to start the server.

    let statusIcon = 'questionmark.circle';
    switch (status) {
        case 'streaming':
            statusIcon = 'steeringwheel.road.lane';
            break;
        case 'generating':
            statusIcon = 'steeringwheel.road.lane.dashed';
            break;
        case 'idle':
            statusIcon = 'steeringwheel';
            break;
        case 'error':
            statusIcon = 'steeringwheel.exclamationmark';
            break;
        case 'offline':
            statusIcon = 'steeringwheel.slash';
            break;
        default:
            statusIcon = 'questionmark.circle';
            break;
    }
    if (process.env.SWIFTBAR_PLUGIN_REFRESH_REASON === 'MenuOpen') {
        statusIcon = 'steeringwheel.and.hands';
    }

    // If running:
    // Status and Name
    // Models, grouped by provider, with hostname as subtitle and current model marked with a checkmark (clicking on one switches to that model)
    // Version
    // Edit config file
    // Uninstall..., About, Help

    console.log(`| sfimage=${statusIcon}`);
    console.log('---');
    console.log(`Turnout ${status}`);
    if (status !== 'offline') {
        console.log('---');
        for (const provider of availableModels) {
            console.log(`${provider.providerName}${provider.hostname ? ` (${provider.hostname})` : ''} | color=yellow `);
            for (const model of provider.models) {
                const isCurrent = provider.providerName === currentProvider && model === currentModel;
                const checkmark = isCurrent ? '> ' : '  ';
                const switchValue = `${provider.providerName}>${model}`;
                console.log(`${checkmark}${model} | bash=/bin/bash param1=-c param2="/usr/local/bin/turnout switch '${switchValue}'" terminal=false`);
            }
            console.log('---');
        }
    } else {
        console.log('Click to start Turnout | bash=/bin/bash param1=-c param2="/usr/local/bin/turnout" terminal=false');
        console.log(`Current model: ${currentModel} from ${currentProvider}`);
    }
    // Open the Turnout config file in TextEdit without a terminal window.
    console.log(`Edit config file | bash=/usr/bin/open param1='-a' param2='TextEdit' param3='${process.env.HOME}/.config/Turnout/config.json' terminal=false`);
    if (status !== 'offline') {
        console.log('Stop Turnout server | bash=/bin/bash param1=-c param2="/usr/local/bin/turnout stop" terminal=false');
    }
    console.log('---');
    console.log("About Turnout | bash=/usr/bin/open param1='https://raw.githubusercontent.com/28pins/Turnout/main/README.md' terminal=false");
}

main();

const statusPath = `${os.tmpdir()}/TurnoutBackgroundStatus.txt`;

if (fs.existsSync(statusPath)) {
    process.exit(0);
}
fs.writeFileSync(statusPath, 'true');

// Start a background process to detect each second if status has changed, and if so, refresh the plugin via SwiftBar's refresh url scheme. This is done to avoid refreshing the plugin every second, which would be inefficient and could cause issues with SwiftBar.
const backgroundScript = path.join(os.homedir(), 'Library', 'Application Support', 'Turnout', 'background.js');
const child = spawn('node', [backgroundScript], { detached: true, stdio: 'ignore' });
child.unref();
process.exit(0);