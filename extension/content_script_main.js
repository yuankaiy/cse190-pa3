// PA3 ad blocker: content script that uses the "MAIN" world (meaning, JS
// objects and variables are shared with the page).
//
// TODO: Implement any logic that requires access to MAIN world here.

(function () {
    let applied = false;

    function resolveConstant(rawValue) {
        switch (rawValue) {
            case "true":
                return true;
            case "false":
                return false;
            case "null":
                return null;
            case "undefined":
                return undefined;
            case "0":
                return 0;
            case "1":
                return 1;
            case "emptyStr":
                return "";
            case "noopFunc":
                return function () {};
            case "noopTrue":
                return function () {
                    return true;
                };
            case "noopFalse":
                return function () {
                    return false;
                };
            default:
                return rawValue;
        }
    }

    function defineLeafConstant(target, prop, constantValue) {
        try {
            Object.defineProperty(target, prop, {
                configurable: true,
                enumerable: true,
                get() {
                    return constantValue;
                },
                set() {
                    // Prevent page scripts from overwriting the spoofed constant
                }
            });
        } catch (e) {}
    }

    function defineLeafAbort(target, prop) {
        try {
            Object.defineProperty(target, prop, {
                configurable: true,
                enumerable: true,
                get() {
                    throw new ReferenceError(`${prop} is not defined`);
                },
                set() {}
            });
        } catch (e) {}
    }

    function applyToPath(path, installLeafFn) {
        const parts = path.split(".");
        if (parts.length === 1) {
            installLeafFn(window, parts[0]);
            return;
        }

        function hookNested(currentObj, index) {
            const key = parts[index];
            if (index === parts.length - 1) {
                installLeafFn(currentObj, key);
                return;
            }

            let internalVal = currentObj[key];
            if (internalVal && typeof internalVal === "object") {
                hookNested(internalVal, index + 1);
            }

            try {
                Object.defineProperty(currentObj, key, {
                    configurable: true,
                    enumerable: true,
                    get() {
                        return internalVal;
                    },
                    set(newVal) {
                        internalVal = newVal;
                        if (newVal && typeof newVal === "object") {
                            hookNested(newVal, index + 1);
                        }
                    }
                });
            } catch (e) {}
        }

        hookNested(window, 0);
    }

    function runScriptlets(scriptlets) {
        if (applied || !Array.isArray(scriptlets)) return;
        applied = true;

        for (const s of scriptlets) {
            if (!s || !Array.isArray(s.args) || s.args.length === 0) continue;

            if (s.name === "set-constant") {
                const [propPath, rawVal] = s.args;
                const constantVal = resolveConstant(rawVal);
                applyToPath(propPath, (target, prop) => defineLeafConstant(target, prop, constantVal));
            } else if (s.name === "abort-on-property-read") {
                const [propPath] = s.args;
                applyToPath(propPath, (target, prop) => defineLeafAbort(target, prop));
            }
        }
    }

    const bridge = document.getElementById("pa3-scriptlets-data");
    if (bridge) {
        try {
            const scriptlets = JSON.parse(bridge.textContent || "[]");
            bridge.remove();
            runScriptlets(scriptlets);
            return;
        } catch (e) {
            console.error("PA3: failed to parse scriptlets", e);
        }
    }

    window.addEventListener(
        "pa3-scriptlets-ready",
        (event) => {
            const staleBridge = document.getElementById("pa3-scriptlets-data");
            if (staleBridge) staleBridge.remove();
            runScriptlets(event.detail || []);
        },
        { once: true }
    );
})();