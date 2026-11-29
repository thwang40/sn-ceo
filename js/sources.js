(function () {
  var dialog = document.getElementById("shot-view");
  var full = document.getElementById("shot-full");
  var caption = document.getElementById("shot-caption");
  var stage = document.getElementById("shot-stage");
  var openFile = document.getElementById("shot-open");

  document.querySelectorAll("button.shot").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = btn.getAttribute("data-full");
      full.src = src;
      full.alt = btn.getAttribute("data-alt") || "";
      caption.textContent = btn.getAttribute("data-caption") || "";
      if (openFile) openFile.href = src;
      stage.scrollTop = 0;
      stage.scrollLeft = 0;
      dialog.showModal();
    });
  });

  document.getElementById("shot-close").addEventListener("click", function () {
    dialog.close();
    full.removeAttribute("src");
  });

  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) dialog.close();
  });
})();