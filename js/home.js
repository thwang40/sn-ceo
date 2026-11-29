(function () {
  function practiceScore(id, practice) {
    if (!practice) return 0;
    if (id === "statements") {
      var assembly = (practice.assemblyCorrect || 0) / (practice.assemblyTotal || 16);
      var scenario = (practice.scenarioDone || 0) / (practice.scenarioTotal || 6);
      return 40 * (0.5 * assembly + 0.5 * scenario);
    }
    if (practice.answered && practice.total) return 40 * (practice.answered / practice.total);
    if (practice.done) return 40;
    if (practice.orderOk || practice.scenes) return 20;
    return 0;
  }

  function textFor(id, mod) {
    var practice = mod.practice || {};
    var parts = [];
    if (id === "statements") {
      parts.push("組裝 " + (practice.assemblyCorrect || 0) + "/" + (practice.assemblyTotal || 16));
      parts.push("情境 " + (practice.scenarioDone || 0) + "/" + (practice.scenarioTotal || 6));
    } else if (practice.done) parts.push("練習已走完");
    else if (practice.answered) parts.push("練習 " + practice.answered + "/" + practice.total);
    else parts.push("練習未開始");
    if (mod.quiz && mod.quiz.total) parts.push("測驗 " + mod.quiz.score + "/" + mod.quiz.total);
    else parts.push("測驗未交卷");
    return parts.join(" · ");
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-module]").forEach(function (card) {
      var id = card.getAttribute("data-module");
      var mod = SNStore.getModule(id);
      var quizPart = mod.quiz && mod.quiz.total ? (60 * mod.quiz.score) / mod.quiz.total : 0;
      var pct = Math.round(Math.max(0, Math.min(100, practiceScore(id, mod.practice) + quizPart)));
      var bar = card.querySelector(".bar span");
      var label = card.querySelector("[data-progress]");
      if (bar) bar.style.width = pct + "%";
      if (label) label.textContent = textFor(id, mod) + " · 完成度 " + pct + "%";
    });
    var open = SNStore.getWrongs().filter(function (row) {
      return !row.reviewed;
    }).length;
    var note = document.getElementById("wrong-note");
    if (note) note.textContent = open ? "錯題本有 " + open + " 題還沒複習。" : "錯題本目前沒有未複習的題目。";
  });
})();
