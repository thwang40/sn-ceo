(function () {
  function render() {
    var host = document.getElementById("wrong-list");
    var rows = SNStore.getWrongs();
    var filter = document.getElementById("filter").value;
    var view = rows.filter(function (row) {
      if (filter === "open") return !row.reviewed;
      if (filter === "done") return row.reviewed;
      if (filter && filter !== "all") return row.module === filter;
      return true;
    });
    if (!view.length) {
      host.innerHTML = '<p class="okbox">這一篩選沒有錯題。答錯的練習與測驗會自動收在這裡。</p>';
      return;
    }
    host.innerHTML = view
      .map(function (row) {
        var when = row.at ? row.at.slice(0, 16).replace("T", " ") : "";
        return (
          '<article class="panel"><p class="kicker">' +
          SN.esc(row.moduleName || row.module) +
          " · " +
          SN.esc(when) +
          (row.reviewed ? " · 已複習" : "") +
          "</p><h3>" +
          SN.esc(row.prompt) +
          "</h3><p>你的答案：" +
          SN.esc(row.yours) +
          "</p><p>參考答案：" +
          SN.esc(row.correct) +
          "</p><p>" +
          SN.esc(row.explain) +
          '</p><button type="button" class="ghost" data-id="' +
          SN.esc(row.id) +
          '" data-reviewed="' +
          (row.reviewed ? "1" : "0") +
          '">' +
          (row.reviewed ? "標回未複習" : "標記已複習") +
          "</button></article>"
        );
      })
      .join("");
    host.querySelectorAll("[data-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        SNStore.setWrongReviewed(btn.getAttribute("data-id"), btn.getAttribute("data-reviewed") !== "1");
        render();
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var filter = document.getElementById("filter");
    var options = '<option value="all">全部</option><option value="open">未複習</option><option value="done">已複習</option>';
    Object.keys(SN.modules).forEach(function (id) {
      options += '<option value="' + id + '">' + SN.esc(SN.modules[id]) + "</option>";
    });
    filter.innerHTML = options;
    filter.addEventListener("change", render);
    document.getElementById("clear-wrongs").addEventListener("click", function () {
      if (!window.confirm("清除全部錯題？各模組的練習進度會留下。")) return;
      SNStore.clearWrongs();
      render();
    });
    document.getElementById("clear-progress").addEventListener("click", function () {
      if (!window.confirm("清除六個模組的練習與測驗進度？診斷頁的公司數字會留下。")) return;
      var wrongs = SNStore.getWrongs();
      SNStore.clearProgress();
      SNStore.setWrongs(wrongs);
      render();
    });
    render();
  });
})();
