// PA3 ad blocker: background.js as a service worker
//
// TODO: Implement your code below, which reads rule files and sets up
// appropriate filters and data access for content scripts.

const RULE_FILES = ["rules/level1.json", "rules/level2.json", "rules/level3.json"];

async function install() {
    // TODO: Implement install logic here, and when done, set "ready" in
    // storage.
    const allRules = await Promise.all(RULE_FILES.map(async (file) => {
        const response = await fetch(chrome.runtime.getURL(file));
        return response.json();
    }));

    const networkRules = allRules.flatMap((rules) => rules.network || []);
    await chrome.storage.local.set({cosmeticRules: allRules.flatMap((rules) => rules.cosmetic || [])});

    const existingRules = await chrome.declarativeNetRequest.getDynamicRules(); 

    await chrome.declarativeNetRequest.updateDynamicRules({
        addRules: networkRules,
        removeRuleIds: existingRules.map((rule) => rule.id),
    });

    

    console.log("The extension is installed!");
    await chrome.storage.local.set({ready: true});
}

chrome.runtime.onInstalled.addListener(() => {
    install().catch((error) => console.error("PA3: rule install failed:", error))
});


