#!/usr/bin/env node
/// TrackSwitcher.js
/// Lets me control ai model routing from a beautiful web ui, terminal commands, or the menu bar (using swiftbar)

const express = require('express');
const app = express();
const port = 11435;

const { exec } = require('child_process');

if (process.argv.includes('--help') || process.argv.includes('-h') || process.argv.includes('help')) {
    console.log(`
  TrackSwitcher.js - Control AI model routing from a web UI, terminal commands, or the menu bar (using swiftbar).
  `);
    if (process.argv.includes('config') || process.argv.includes('--config')) {
        console.log('  --config <config_file>      Specify a custom configuration file to save and load model routing settings');
        console.log('  Requirements: ');
        console.log('    - Must be a .json file');
        console.log('    - Path must be absolute file path');
        console.log('  Format:');
        console.log('    {');
        console.log('      "provider": {');
        console.log('        "endpoint": "endpoint_url",');
        console.log('        "api_key": "your_api_key" // Not required');
        console.log('        "models": [');
        console.log('          "model:42b",');
        console.log('          "lab/model-max:42b-cloud"');
        console.log('        ]');
        console.log('      "auto_detect": "true"');
        console.log('      "refresh_rate": 60 // In seconds, how often to check for new models');
        console.log('      },');
        console.log('      },');
        console.log('      "provider2": {');
        console.log('        ...');
        console.log('      }');
        console.log('    }');
        process.exit(0);
    }
    console.log('Usage:');
    console.log('  node TrackSwitcher.js [options]');
    console.log('Options:');
    console.log('  --help / -h / help         Show this help message');
    console.log('  --version / -v / version   Show version information');
    console.log('  ls / list                  List all available models');
    console.log('  switch <model_name>        Switch to the specified model');
    console.log('  current                    Show the currently active model');
    console.log('  start                      Start the TrackSwitcher server');
    console.log('  stop                       Stop the TrackSwitcher server');
    console.log('  status                     Show the status of the TrackSwitcher server (thinking, generating, idle, error)');
    console.log(' --config <config_file>      Specify a custom configuration file to save and load model routing settings (--config help for details)');
    process.exit(0);
}

if (process.argv.includes('--version') || process.argv.includes('-v') || process.argv.includes('version')) {
    console.log('TrackSwitcher.js version 1.0.0');
    process.exit(0);
}

if (process.argv.includes('ls') || process.argv.includes('list')) {