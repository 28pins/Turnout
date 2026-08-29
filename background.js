const { execSync } = require('child_process');
const fs = require('fs');
let lastStatus = '';

setInterval(() => {
    try {
        const status = execSync('turnout status').toString().trim();
        if (status !== lastStatus) {
            lastStatus = status;
            execSync(`curl -X GET "swiftbar://refresh?name=TurnoutControl.5s.js"`);
            execSync(`curl -X GET "xbar://refresh?name=TurnoutControl.5s.js"`);
        }
    } catch (error) {
        console.error('Error executing turnout status:', error);
    }
    if (fs.existsSync('/tmp/turnout_quit_bkg.txt')) {
        process.exit(0);
    }
}, 1000);