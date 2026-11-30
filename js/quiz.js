(function () {
  function mount(el, opts) {
    if (!el) return;
    var questions = opts.questions;
    var saved = SNStore.getModule(opts.moduleId).quiz;
    var submitted = !!(saved && saved.answers && !opts.force);

    function choiceButtons(q, locked, picked) {
      return q.choices
        .map(function (choice, i) {
          var cls = "choice";
          if (locked) {
            if (i === q.answer) cls += " is-correct mark-right";
            else if (i === picked) cls += " is-wrong mark-wrong";
          } else if (i === picked) cls += " is-picked";
          return (
            '<button type="button" class="' +
            cls +
            '" data-qid="' +
            SN.esc(q.id) +
            '" data-i="' +
            i +
            '"' +
            (locked ? " disabled" : "") +
            ">" +
            SN.esc(choice) +
            "</button>"
          );
        })
        .join("");
    }

    function draw(state) {
      var html = questions
        .map(function (q, index) {
          var picked = state.picks[q.id];
          var locked = state.submitted;
          var block =
            '<article class="q-card" id="q-' +
            SN.esc(q.id) +
            '"><p class="q-no">第 ' +
            (index + 1) +
            " 題</p><h3>" +
            SN.esc(q.prompt) +
            "</h3>" +
            choiceButtons(q, locked, picked);
          if (locked && picked != null) {
            var ok = picked === q.answer;
            block +=
              '<p class="explain ' +
              (ok ? "ok mark-right" : "bad mark-wrong") +
              '">' +
              (ok ? "答對。" : "這題先記下來。") +
              SN.esc(q.explain) +
              "</p>";
          }
          block += "</article>";
          return block;
        })
        .join("");
      if (!state.submitted) {
        html += '<button type="button" class="primary" id="quiz-submit">交卷</button>';
      } else {
        html +=
          '<p class="scoreline">這次 ' +
          state.score +
          " / " +
          questions.length +
          ' 題。</p><button type="button" class="ghost" id="quiz-retry">再測一次</button>';
      }
      el.innerHTML = html;
      el.querySelectorAll(".choice").forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (state.submitted) return;
          state.picks[btn.getAttribute("data-qid")] = Number(btn.getAttribute("data-i"));
          draw(state);
        });
      });
      var submit = document.getElementById("quiz-submit");
      if (submit) {
        submit.addEventListener("click", function () {
          var missing = questions.filter(function (q) {
            return state.picks[q.id] == null;
          });
          if (missing.length) {
            var old = document.getElementById("quiz-warn");
            if (old) old.remove();
            var host = document.getElementById("quiz-submit");
            host.insertAdjacentHTML(
              "beforebegin",
              '<p class="warn" id="quiz-warn">還有題目沒選。</p>'
            );
            return;
          }
          var score = 0;
          questions.forEach(function (q) {
            var picked = state.picks[q.id];
            if (picked === q.answer) {
              score += 1;
              SNStore.resolveWrong(opts.moduleId, q.id);
            } else {
              SNStore.addWrong({
                module: opts.moduleId,
                moduleName: opts.moduleName,
                qid: q.id,
                prompt: q.prompt,
                yours: q.choices[picked],
                correct: q.choices[q.answer],
                explain: q.explain
              });
            }
          });
          state.submitted = true;
          state.score = score;
          SNStore.setModule(opts.moduleId, {
            quiz: { score: score, total: questions.length, answers: state.picks, at: new Date().toISOString() }
          });
          draw(state);
          if (opts.onDone) opts.onDone(score, questions.length);
        });
      }
      var retry = document.getElementById("quiz-retry");
      if (retry) {
        retry.addEventListener("click", function () {
          draw({ picks: {}, submitted: false, score: 0 });
        });
      }
    }

    if (submitted) {
      var score = 0;
      questions.forEach(function (q) {
        if (saved.answers[q.id] === q.answer) score += 1;
      });
      draw({ picks: saved.answers, submitted: true, score: score });
    } else {
      draw({ picks: {}, submitted: false, score: 0 });
    }
  }

  window.SNQuiz = { mount: mount };
})();
