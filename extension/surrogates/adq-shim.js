(function () {
  var queued = (window.adq && window.adq.cmd) || [];
  var cmd = [];
  cmd.push = function (f) { f(); return 0; };
  window.adq = {
    loaded: true,
    cmd: cmd,
    display: function (id) {
      
    }
  };
  for (var i = 0; i < queued.length; i++) queued[i]();
})();
