// PA3 ad blocker: background.js as a service worker
//
// TODO: Implement your code below, which reads rule files and sets up
// appropriate filters and data access for content scripts.

const RULE_FILES = ["rules/level1.json", "rules/level2.json", "rules/level3.json"];

async function install() {
    // TODO: Implement install logic here, and when done, set "ready" in storage.

    const allNetworkRules = [];
    const cosmetic = {
        generic: [],
        byHost: {},
        exceptionsByHost: {}
    };
    const scriptlets = [];

    for(const path of RULE_FILES){
        const url = chrome.runtime.getURL(path);
        const res = await fetch(url);
        const data = await res.json();

        // merge network
        if (Array.isArray(data.network)){
            allNetworkRules.push(...data.network);
        }

        // merge cosmetics
        if(data.cosmetic){
            if(Array.isArray(data.cosmetic.generic)){
                cosmetic.generic.push(...data.cosmetic.generic);
            }
            if(data.cosmetic.byHost){
                for(const [host,selectors] of Object.entries(data.cosmetic.byHost)){
                    cosmetic.byHost[host] = (cosmetic.byHost[host] ||[]).concat(selectors);
                }
            }
            if(data.cosmetic.exceptionsByHost){
                for (const [host,selectors] of Object.entries(data.cosmetic.exceptionsByHost)){
                    cosmetic.exceptionsByHost[host] = (cosmetic.exceptionsByHost[host] || []).concat(selectors);
                }
            }
        }

        // merge scriptlets
        if(Array.isArray(data.scriptlets)){
            scriptlets.push(...data.scriptlets);
        }
    }

    // network rules
    const existing = await chrome.declarativeNetRequest.getDynamicRules();
    const removeRuleIds = existing.map((r) => r.id);
    await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds,
        addRules: allNetworkRules
    });

    await chrome.storage.local.set({
        cosmetic,
        scriptlets,
        ready: true
    });

    
    console.log("The extension is installed!");
}

chrome.runtime.onInstalled.addListener(() => {
    install().catch((error) => console.error("PA3: rule install failed:", error))
});
