"use strict";

(function () {
  var target = "index.html#demo";
  if (typeof window !== "undefined" && window.location && typeof window.location.replace === "function") {
    window.location.replace(target);
  }
})();
