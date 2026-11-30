(function () {
  var MODULES = {
    statements: "三大報表組裝台",
    treasure: "海底尋寶",
    growth: "增長與資金模擬器",
    books: "兩套帳到一套帳",
    gravity: "財報地心引力",
    diagnosis: "我的公司診斷準備"
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function wrongOpenCount() {
    if (!window.SNStore) return 0;
    return SNStore.getWrongs().filter(function (row) {
      return !row.reviewed;
    }).length;
  }

  function renderChrome() {
    var top = document.getElementById("topbar");
    if (top) {
      var n = wrongOpenCount();
      top.innerHTML =
        '<a class="brand" href="index.html">超級數字力 CEO 練功房</a>' +
        '<div class="top-actions">' +
        '<span class="ver" title="目前版本">v' + esc(window.SN_VERSION || "") + "</span>" +
        '<a class="top-link" href="notebook.html">錯題本' + (n ? '<span class="count">' + n + "</span>" : "") + "</a>" +
        "</div>";
    }
    var foot = document.getElementById("site-footer");
    if (foot) {
      foot.innerHTML =
        "<p>v" + esc(window.SN_VERSION || "") + " · 練習用解說，不是課程講義，也不使用課堂投影片。</p>" +
        "<p>進度與你輸入的公司數字只存在這台裝置的瀏覽器，不會送到伺服器，也不會寫進網站檔案。</p>";
    }
  }

  function showBanner(text) {
    var host = document.getElementById("version-banner");
    if (!host) return;
    host.hidden = false;
    host.innerHTML =
      "<p>" + esc(text) + '</p><button type="button" id="reload-btn">重新整理</button>';
    var btn = document.getElementById("reload-btn");
    if (btn) {
      btn.addEventListener("click", function () {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: "SKIP_WAITING" });
        }
        location.reload();
      });
    }
  }

  function checkVersion() {
    if (navigator.onLine === false) return;
    fetch("version.json?ts=" + Date.now(), { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.version) return;
        if (String(data.version) !== String(window.SN_VERSION)) {
          showBanner("有新版本 v" + data.version + "。請重新整理後再練，主畫面捷徑也請關掉重開一次。");
        }
      })
      .catch(function () {
        /* 離線時沿用已安裝的版本 */
      });
  }

  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    if (location.protocol !== "http:" && location.protocol !== "https:") return;
    navigator.serviceWorker
      .register("sw.js")
      .then(function (reg) {
        function poke(worker) {
          if (!worker) return;
          if (worker.state === "installed" && navigator.serviceWorker.controller) {
            showBanner("練功房已更新到新版本。請重新整理後再繼續。");
          }
        }
        if (reg.waiting && navigator.serviceWorker.controller) poke(reg.waiting);
        reg.addEventListener("updatefound", function () {
          var worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", function () {
            poke(worker);
          });
        });
      })
      .catch(function () {
        var note = document.getElementById("sw-note");
        if (note) {
          note.hidden = false;
          note.textContent = "這次沒有裝上離線快取，不影響現在的練習。連線正常時重新開啟即可。";
        }
      });
  }

  function stackChrome() {
    var top = document.getElementById("topbar");
    if (!top || document.getElementById("site-chrome")) return;
    var chrome = document.createElement("div");
    chrome.id = "site-chrome";
    chrome.className = "no-speak";
    top.parentNode.insertBefore(chrome, top);
    chrome.appendChild(top);
    var banner = document.getElementById("version-banner");
    if (banner) chrome.appendChild(banner);
    function apply() {
      document.documentElement.style.setProperty("--chrome-h", chrome.offsetHeight + "px");
    }
    apply();
    if (window.ResizeObserver) new ResizeObserver(apply).observe(chrome);
  }

  document.addEventListener("sn-store", renderChrome);
  document.addEventListener("DOMContentLoaded", function () {
    stackChrome();
    renderChrome();
    checkVersion();
    registerSW();
  });

  window.SN = {
    esc: esc,
    modules: MODULES,
    renderChrome: renderChrome
  };
})();
