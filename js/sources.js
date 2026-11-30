(function () {
  var dialog = document.getElementById("shot-view");
  var full = document.getElementById("shot-full");
  var caption = document.getElementById("shot-caption");
  var badge = document.getElementById("shot-badge");
  var stage = document.getElementById("shot-stage");
  var openFile = document.getElementById("shot-open");

  document.querySelectorAll("button.shot").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = btn.getAttribute("data-full");
      full.src = src;
      full.alt = btn.getAttribute("data-alt") || "";
      var label = btn.getAttribute("data-caption") || "";
      caption.textContent = label;
      if (badge) badge.textContent = label;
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

  function markTall(img) {
    if (!img.naturalWidth || !img.naturalHeight) return;
    if (img.naturalHeight / img.naturalWidth > 2.4) {
      var btn = img.closest("button.shot");
      if (btn) btn.classList.add("is-tall");
    }
  }

  document.querySelectorAll(".thumbs img").forEach(function (img) {
    if (img.complete) markTall(img);
    else img.addEventListener("load", function () { markTall(img); });
  });
})();