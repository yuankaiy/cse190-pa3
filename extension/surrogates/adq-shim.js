(function () {
  const existingCmd = (window.adq && Array.isArray(window.adq.cmd)) ? window.adq.cmd.slice() : [];
  const cmd = [];
  cmd.push = function (...fns) {
    for (const fn of fns) {
      if (typeof fn === "function") {
        fn();
      }
    }
    return 0;
  };

  window.adq = {
    loaded: true,
    cmd: cmd,
    display: function (id) {}
  };

  for (const fn of existingCmd) {
    if (typeof fn === "function") {
      fn();
    }
  }
})();