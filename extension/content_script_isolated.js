// PA3 ad blocker: content script that uses an isolated world (JS objects are
// not shared with the page) but can still access the DOM. 
//
// Note (may or may not be useful to you): This script runs before
// content_main.js because it is listed first in manifest.json. 

function hostMatches(currentHost, ruleHost){
    return currentHost === ruleHost || currentHost.endsWith("." + ruleHost);
}

function getSelectors(cosmetic, hostname){
    if(!cosmetic){
        return [];
    }

    const selectors = new Set(cosmetic.generic || []);

    if (cosmetic.byHost){
        for (const [ruleHost, hostSelectors] of Object.entries(cosmetic.byHost)){
            if (hostMatches(hostname, ruleHost)){
                for (const sel of hostSelectors){
                    selectors.add(sel);
                }
            }
        }
    }

    // part 3
    if (cosmetic.exceptionsByHost) {
        for (const [ruleHost, exceptionSelectors] of Object.entries(cosmetic.exceptionsByHost)) {
            if (hostMatches(hostname, ruleHost)){
                for (const sel of exceptionSelectors){
                    selectors.delete(sel);
                }
            }
        }
    }

    return Array.from(selectors);
}

function applyCosmeticHiding(selectors) {
    if(!selectors || selectors.length === 0){
        return;
    }

    const STYLE_ID = "pa3-cosmetic-style";
    const cssText = selectors.map((sel) => `${sel}{display: none !important;}`).join("\n");

    const ensureStyle = () => {
        const root = document.head || document.documentElement;

        if(!root){
            return;
        }

        let styleElement = document.getElementById(STYLE_ID);
        if(!styleElement){
            styleElement = document.createElement("style");
            styleElement.id = STYLE_ID;
            root.appendChild(styleElement);
        }
        if (styleElement.textContent !== cssText){
            styleElement.textContent = cssText;
        }
    };

    ensureStyle();

    if (document.documentElement) {
        const observer = new MutationObserver(() => ensureStyle());
        observer.observe(document.documentElement, {childList: true, subtree: true});
    }
}

function passScriptletsToMain(scriptlets, hostname){
    const active = scriptlets.filter(
        (s) => Array.isArray(s.hosts) && s.hosts.some((h) => hostMatches(hostname, h))
    );

    const root = document.documentElement;
    if (!root){
        return;
    }

    const bridge = document.createElement("script");
    bridge.id = "pa3-scriptlets-data";
    bridge.type = "application/json";
    bridge.textContent = JSON.stringify(active);
    root.appendChild(bridge);

    window.dispatchEvent(new CustomEvent("pa3-scriptlets-ready", { detail: active }));
}

async function init(){
    const hostname = window.location.hostname;

    const data = await chrome.storage.local.get(["cosmetic", "scriptlets"]);

    if (data.cosmetic){
        applyCosmeticHiding(getSelectors(data.cosmetic,hostname));
        passScriptletsToMain(data.scriptlets || [], hostname);
    } else{
        const listener = (changes, area) => {
            if(area === "local" && changes.cosmetic?.newValue){
                chrome.storage.onChanged.removeListener(listener);
                applyCosmeticHiding(getSelectors(changes.cosmetic.newValue, hostname));
                passScriptletsToMain(changes.scriptlets?.newValue || [], hostname);
            }
        };
        chrome.storage.onChanged.addListener(listener);
    }
}

init().catch((err) => console.error("isolate error:", err));