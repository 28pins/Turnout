#!/usr/bin/env node
/// Turnout.js
/// Lets me control ai model routing from a beautiful web ui, terminal commands, or the menu bar (using swiftbar)
/// Simply call its OpenAI-compatible endpoint and it calls other providers' endpoints for you, switching between them based on menu bar/terminal commands or the config file.

const express = require('express');
const app = express();
app.use(express.json());

app.get('/status', (req, res) => {
    res.send(currentStatusCache);
});

const port = 11435;

const { exec, execSync, spawn } = require('child_process');

const fs = require('fs');
const path = require('path');
const configFilePathStr = "~/.config/Turnout/config.json";
const configOldFilePathStr = "~/.config/Turnout/config-archive.json";
const configOldFilePath = path.resolve(configOldFilePathStr.replace(/^~(?=$|\/|\\)/, process.env.HOME));
const configFilePath = path.resolve(configFilePathStr.replace(/^~(?=$|\/|\\)/, process.env.HOME));

let currentStatusCache = 'offline';

function writeStatus(status) {
    currentStatusCache = status;
}

function readStatus() {
    return currentStatusCache;
}

function parseCurrentModel(value) {
    const normalized = (value || '').trim();
    if (!normalized) {
        return { providerName: '', modelName: '' };
    }
    if (normalized.includes('>')) {
        const [providerName, ...modelParts] = normalized.split('>');
        return { providerName: providerName.trim(), modelName: modelParts.join('>').trim() };
    }
    if (normalized.includes(' ')) {
        const [providerName, ...modelParts] = normalized.split(/\s+/);
        return { providerName: providerName.trim(), modelName: modelParts.join(' ').trim() };
    }
    return { providerName: normalized, modelName: '' };
}

if (process.argv.includes('--help') || process.argv.includes('-h') || process.argv.includes('help')) {
    if (process.argv.includes('config')) {
        console.log('\n  --config <config_file>      Specify a custom configuration file to save and load model routing settings');
        console.log('  Requirements: ');
        console.log('    - Must be a .json file');
        console.log('    - Path must be absolute file path');
        console.log('  Format:');
        console.log('    {');
        console.log('      "providers": [');
        console.log('           {');
        console.log('               "name": "provider1",');
        console.log('               "endpoint": "endpoint_url",');
        console.log('               "api_key": "your_api_key", // Not required');
        console.log('               "models": [');
        console.log('                  "model:42b",');
        console.log('                  "lab/model-max:42b-cloud"');
        console.log('               ],');
        console.log('               "auto_detect": true,');
        console.log('               "refresh_rate": 120 // In seconds, how often to check for new models');
        console.log('               "command": "ollama serve" // Optional, command to run to start the provider server');
        console.log('            },');
        console.log('           {');
        console.log('              ...');
        console.log('           }');
        console.log('      ],');
        console.log('    "current_model": "provider1>model:42b"');
        console.log('    }');
        process.exit(0);
    }

    console.log('\nTurnout.js - Local first, private, and flexible - Control AI model routing via terminal commands or the menu bar (using SwiftBar).');
    console.log('Usage:');
    console.log('  turnout [options]');
    console.log('Options:');
    console.log('  help / -h / --help                      Show this help message'); // [x]
    console.log('  version / -v / --version                Show version information'); // [x]
    console.log('  ls / list                               List all available models'); // [x]
    console.log('  switch provider_name>model_name         Switch to the specified model'); // [x]
    console.log('  current                                 Show the currently active model'); // [x]
    console.log('  stop                                    Stop the Turnout server'); // [x]
    console.log('  status                                  Show the status of the Turnout server (streaming, generating, idle, error, offline)'); // [x]
    console.log('  config <config_file>                    Specify a custom configuration file to be copied to the default location. (--config help for details)'); // [x]
    console.log('  config --undo                           Restore the previous configuration file from the backup'); // [x]
    console.log('\n\nPress enter to exit...');
    process.exit(0);
}

if (process.argv.includes('stop')) {
    console.log('Stopping Turnout server...');
    fs.writeFileSync('/tmp/turnout_quit_bkg.txt', 'quit');
    process.exit(0);
}

if (process.argv.includes('--version') || process.argv.includes('-v') || process.argv.includes('version')) {
    console.log('Turnout.js version 1.0.0');
    console.log('by 28Pins');
    process.exit(0);
}

if (!fs.existsSync(configFilePath)) {
    fs.mkdirSync(path.dirname(configFilePath), { recursive: true });
    fs.writeFileSync(configFilePath, JSON.stringify({ providers: [], current_model: '' }, null, 2));
    console.log(`Created default config file at ${configFilePath}`);
}
let config = JSON.parse(fs.readFileSync(configFilePath, 'utf8'));
if (!config.providers || !Array.isArray(config.providers) || config.providers.length === 0) {
    config = { providers: [], current_model: '' };
}
let configJSON = JSON.stringify(config, null, 2);

if (process.argv.includes('switch')) {
    const switchIndex = process.argv.indexOf('switch');
    const switchValue = process.argv[switchIndex + 1];
    const modelName = process.argv[switchIndex + 2];
    const parsedSwitch = switchValue && switchValue.includes('>') ? parseCurrentModel(switchValue) : { providerName: switchValue, modelName };
    const providerName = parsedSwitch.providerName || process.argv[switchIndex + 1];
    const resolvedModelName = parsedSwitch.modelName || modelName;
    if (!resolvedModelName) {
        console.error('Error: No model name specified. Usage: turnout switch <provider_name> <model_name>');
        process.exit(1);
    }
    const provider = config.providers.find(p => p.name === providerName);
    if (!provider) {
        console.error(`Error: Provider ${providerName} not found in config`);
        process.exit(1);
    }
    if (!provider.models.includes(resolvedModelName)) {
        console.error(`Error: Model ${resolvedModelName} not found in provider ${providerName}`);
        process.exit(1);
    }
    config.current_model = `${providerName}>${resolvedModelName}`;
    fs.writeFileSync(configFilePath, JSON.stringify(config, null, 2));
    console.log(`Switched to model ${resolvedModelName} from provider ${providerName}`);
    process.exit(0);
}

if (process.argv.includes('current')) {
    const { providerName: currentProvider, modelName: currentModel } = parseCurrentModel(config.current_model);
    console.log(`Current model: ${currentModel} from provider ${currentProvider}`);
    process.exit(0);
}
if (process.argv.includes('config')) {
    if (process.argv.includes('--undo')) {
        if (!fs.existsSync(configOldFilePath)) {
            console.error(`Error: No backup config file found at ${configOldFilePath}`);
            process.exit(1);
        }
        const oldConfigData = fs.readFileSync(configOldFilePath, 'utf8');
        try {
            JSON.parse(oldConfigData);
        } catch (error) {
            console.error(`Error: Backup config file ${configOldFilePath} is not valid JSON`);
            process.exit(1);
        }
        fs.writeFileSync(configFilePath, oldConfigData);
        console.log(`Restored previous config file from ${configOldFilePath} to ${configFilePath}`);
        process.exit(0);
    }
    const configIndex = process.argv.indexOf('config');
    const configFileOverridePath = process.argv[configIndex + 1];
    const oldJSON = JSON.stringify(config, null, 2);
    fs.writeFileSync(configOldFilePath, oldJSON);
    if (!configFileOverridePath) {
        try {
            execSync(`open ${configFilePathStr} -a "Visual Studio Code"`);
        } catch (error) {
            try {
                execSync(`open ${configFilePathStr} -a "Visual Studio Code - Insiders"`);
            } catch (error) {
                execSync(`open ${configFilePathStr} -a TextEdit`);
            }
        }
        process.exit(0);
    }
    if (!fs.existsSync(configFileOverridePath)) {
        console.error(`Error: Config file ${configFileOverridePath} does not exist`);
        process.exit(1);
    }
    const configData = fs.readFileSync(configFileOverridePath, 'utf8');
    try {
        JSON.parse(configData);
    } catch (error) {
        console.error(`Error: Config file ${configFileOverridePath} is not valid JSON`);
        process.exit(1);
    }
    fs.writeFileSync(configFilePath, configData);
    console.log(`Config file ${configFileOverridePath} copied to default location.\nOld config file backed up to ${configOldFilePath}`);
    process.exit(0);
}

if (process.argv.includes('status')) {
    (async () => {
        try {
            const response = await fetch(`http://localhost:${port}/status`);
            const status = await response.text();
            console.log(status);
        } catch (error) {
            console.log('offline');
        }
        process.exit(0);
    })();
}

if (process.argv.includes('ls') || process.argv.includes('list')) {
    for (let i = 0; i < config.providers.length; i++) {
        const provider = config.providers[i];
        console.log(`===== ${provider.name} =====`);
        console.log(` (${provider.endpoint})`)
        for (const model of provider.models) {
            console.log(`   - ${model}`);
        }
    }
    process.exit(0);
}

(async () => {
    for (let i = 0; i < config.providers.length; i++) {
        let provider = config.providers[i];
        if (provider.command) {
            try {
                spawn(provider.command, { shell: true, detached: true, stdio: 'ignore' }).unref();
            } catch (error) {
                console.error(`Error executing command for provider ${provider.name}: ${error.message}.  If you are using a command that auto runs, like 'ollama serve', you may want to remove the command from the config file and use auto_detect instead.`);
            }
        }
        await new Promise(resolve => setTimeout(resolve, 500));
        if (provider.auto_detect == true && provider.endpoint && provider.refresh_rate) {
            setInterval(() => {
                exec(`curl -s ${provider.endpoint}/v1/models`, (error, stdout, stderr) => {
                    if (error) {
                        console.error(`Error fetching models from ${provider.endpoint}: ${error.message}`);
                        return;
                    }
                    if (stderr) {
                        console.error(`Error fetching models from ${provider.endpoint}: ${stderr}`);
                        return;
                    }
                    try {
                        const response = JSON.parse(stdout);
                        if (!Array.isArray(response.data)) {
                            throw new Error('response data is not an array');
                        }
                        const models = response.data.map(model => model.id).filter(Boolean);
                        provider.models = models;
                        config.providers[i] = provider;
                        if (JSON.stringify(config, null, 2) !== configJSON) {
                            fs.writeFileSync(configFilePath, JSON.stringify(config, null, 2));
                            configJSON = JSON.stringify(config, null, 2);
                        }
                    } catch (error) {
                        console.error(`Invalid model response from ${provider.endpoint}: ${error.message}`);
                    }
                });
            }, provider.refresh_rate * 1000);
        } else if (provider.auto_detect == true && (!provider.endpoint || !provider.refresh_rate)) {
            console.error(`Error: Provider ${provider.name} has auto_detect enabled but is missing endpoint or refresh_rate`);
        }
    }
})();

process.on('SIGINT', () => {
    console.log('Stopping Turnout server...');
    writeStatus('offline');
    process.exit(0);
});

process.on('exit', () => {
    writeStatus('offline');
});

if (fs.existsSync('/tmp/turnout_quit_bkg.txt')) {
    fs.rmSync('/tmp/turnout_quit_bkg.txt');
}

app.use(/^\/v1\/.*/, async (req, res) => { // OpenAI-compatible endpoint for model switching
    try {
        if (req.originalUrl.split('?')[0] === '/v1/models') { // Intercept the /v1/models request and return the current model list
            const now = Math.floor(Date.now() / 1000);
            const modelsList = [];
            for (let i = 0; i < config.providers.length; i++) {
                const provider = config.providers[i];
                for (let j = 0; j < provider.models.length; j++) {
                    const model = provider.models[j];
                    modelsList.push({
                        id: model,
                        object: 'model',
                        created: now - (j + i),
                        owned_by: 'library'
                    });
                }
            }
            modelsList.push({
                id: "turnout",
                object: 'model',
                created: now,
                owned_by: 'library'
            });
            res.json({ object: 'list', data: modelsList });
            return;
        }
        if (!req.body || Object.keys(req.body).length === 0) {
            return res.status(400).json({ error: "Request body is missing or empty" });
        }
        // First, get the current downstream model from the config file.
        const persistedConfig = JSON.parse(fs.readFileSync(configFilePath, 'utf8'));
        config.current_model = persistedConfig.current_model;
        let { providerName: currentProviderName, modelName: currentModel } = parseCurrentModel(config.current_model);
        if (!currentProviderName || !currentModel) {
            if (config.providers.length > 0 && config.providers[0].models.length > 0) {
                config.current_model = `${config.providers[0].name}>${config.providers[0].models[0]}`;
                fs.writeFileSync(configFilePath, JSON.stringify(config, null, 2));
                ({ providerName: currentProviderName, modelName: currentModel } = parseCurrentModel(config.current_model));
            } else {
                res.status(500).json({ error: 'No providers or models available in config' });
                return;
            }
        }

        const provider = config.providers.find(p => p.name === currentProviderName);
        if (!provider) {
            res.status(500).json({ error: 'Current provider not found in config' });
            writeStatus('error');
            return;
        }

        const baseUrl = (provider.endpoint || '').replace(/\/+$/, '');
        const requestPath = req.originalUrl.startsWith('/v1/') && baseUrl.endsWith('/v1')
            ? req.originalUrl.replace(/^\/v1/, '')
            : req.originalUrl;
        const targetUrl = `${baseUrl}${requestPath}`;
        const apiKey = provider.apiKey ?? provider.api_key ?? '';
        const fetchOptions = {
            method: req.method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            }
        };

        if (['POST', 'PUT', 'PATCH'].includes(req.method) && Object.keys(req.body).length > 0) {
            fetchOptions.body = JSON.stringify(req.body);
            // Then, modify the request to point to the current model's id.
            const modifiedReqBody = { ...req.body };

            if (modifiedReqBody.model) {
                modifiedReqBody.model = currentModel;
            }
            fetchOptions.body = JSON.stringify(modifiedReqBody);
        }

        // Now, check if the current model is in the provider's models list.
        if (!provider.models.includes(currentModel)) {
            res.status(500).json({ error: 'Current model not found in provider models' });
            return;
        }
        console.log(`Routing request to ${targetUrl} with model ${currentModel} and body: ${JSON.stringify(req.body)}`);
        writeStatus('generating');
        const response = await fetch(targetUrl, fetchOptions);

        if (!response.ok) {
            writeStatus('error');
            const errorData = await response.text();
            return res.status(response.status).send(errorData);
        }

        // 1. Check if the client requested a stream
        const isStream = req.body && req.body.stream === true;

        if (isStream) {
            // 2. Set headers for Server-Sent Events (SSE)
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');

            // 3. Pipe the data chunks as they arrive
            try {
                for await (const chunk of response.body) {
                    res.write(chunk);
                }
            } catch (err) {
                console.error('Stream error:', err);
            }

            // 4. Close the connection when the stream ends
            res.end();
            writeStatus('idle');
        } else {
            // Standard JSON response
            const data = await response.json();
            res.json(data);
            writeStatus('streaming');
            setTimeout(() => {
                writeStatus('idle');
            }, 5000);
        }
    } catch (error) {
        console.error(`Error in POST /v1/*: ${error.message}`);
        res.status(500).json({ error: 'Internal server error' });
        writeStatus('error');
    }
});

setInterval(() => {
    if (fs.existsSync('/tmp/turnout_quit_bkg.txt')) {
        writeStatus('offline');
        process.exit(0);
    }
}, 1000);

setTimeout(() => {
    app.listen(port, () => {
        writeStatus('idle');
        console.log(`Turnout server is listening at http://localhost:${port}`);
    });
}, 1000)