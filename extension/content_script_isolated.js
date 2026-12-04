// PA3 ad blocker: content script that uses an isolated world (JS objects are
// not shared with the page) but can still access the DOM. 
//
// Note (may or may not be useful to you): This script runs before
// content_main.js because it is listed first in manifest.json. 

function hostMatches(hostname, ruleHost) {
    return hostname === ruleHost || hostname.endsWith(`.${ruleHost}`);
}

async function main() {
    const { cosmeticRules } = await chrome.storage.local.get("cosmeticRules");
    if (!cosmeticRules) {
        return;
    }

    const selectors = new Set();

    // get all the generic selectors and the selectors for this host
    for (const cosmeticRule of cosmeticRules) {
        for (const genericSelector of cosmeticRule.generic || []) {
            selectors.add(genericSelector);
        }

        for (const [host, hostSelectors] of Object.entries(cosmeticRule.byHost || {})) {
            if (hostMatches(location.hostname, host)) {
                for (const hostSelector of hostSelectors) {
                    selectors.add(hostSelector);
                }
            }
        }  
    }

    // remove any selectors that are exceptions for this host
    for (const cosmeticRule of cosmeticRules) {
        for (const [host, exceptionSelectors] of Object.entries(cosmeticRule.exceptionsByHost || [])) {
            if (hostMatches(location.hostname, host)) {
                for (const exceptionSelector of exceptionSelectors) {
                    selectors.delete(exceptionSelector);
                }
            }
        }
    }

    const css = [...selectors].map((selector) => `${selector} { display: none !important; }`).join("\n");

    const style = document.createElement("style");
    style.textContent = css;
    document.documentElement.appendChild(style);

}



main().catch((error) => console.error("PA3: content script failed:", error));