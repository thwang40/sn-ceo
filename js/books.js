(function () {
  var STEPS = [
    { id: "decide", text: "負責人寫下來：對內、對外只承認同一套真實交易。" },
    { id: "count", text: "盤點現金、存貨、應收、設備與借款，列出帳和實況的差異。" },
    { id: "book", text: "在會計師與法律顧問協助下，把少記的真實交易補進正式帳，不另做一本隱藏帳。" },
    { id: "dim", text: "每筆交易加上產品線、客戶、廠別，讓同一套帳切得出管理報表。" },
    { id: "month", text: "每月用同一套數字，同時出法定財報與經營月報。" },
    { id: "only", text: "此後只討論分攤與分類，不再討論哪一套才是真的營收。" }
  ];
  var order = STEPS.map(function (step) {
    return step.id;
  });
  for (var i = order.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }

  function stepById(id) {
    for (var k = 0; k < STEPS.length; k++) if (STEPS[k].id === id) return STEPS[k];
    return null;
  }

  function renderOrder() {
    var host = document.getElementById("order-list");
    host.innerHTML = order
      .map(function (id, index) {
        return (
          '<div class="panel order-step"><p class="kicker">第 ' +
          (index + 1) +
          ' 步</p><p>' +
          SN.esc(stepById(id).text) +
          '</p><div class="row-actions"><button type="button" class="mini" data-move="' +
          index +
          '" data-dir="-1">上移</button><button type="button" class="mini" data-move="' +
          index +
          '" data-dir="1">下移</button></div></div>'
        );
      })
      .join("");
    host.querySelectorAll("[data-move]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var index = Number(btn.getAttribute("data-move"));
        var dir = Number(btn.getAttribute("data-dir"));
        var next = index + dir;
        if (next < 0 || next >= order.length) return;
        var swap = order[index];
        order[index] = order[next];
        order[next] = swap;
        document.getElementById("order-result").textContent = "";
        renderOrder();
      });
    });
  }

  function checkOrder() {
    var correct = STEPS.map(function (step) {
      return step.id;
    });
    var ok = order.every(function (id, index) {
      return id === correct[index];
    });
    var result = document.getElementById("order-result");
    if (ok) {
      result.className = "okbox mark-right";
      result.textContent = "順序通順。核心是：先承認只有一套事實，再讓報表用不同切法服務經營與申報。";
      SNStore.resolveWrong("books", "order");
    } else {
      result.className = "warn mark-wrong";
      result.textContent = "還有步驟前後不順。先決定用同一套事實，再盤點、補進正式帳，然後才是管理維度與每月兩份觀點。";
      SNStore.addWrong({
        module: "books",
        moduleName: "兩套帳到一套帳",
        qid: "order",
        prompt: "把兩套帳收成一套帳，步驟怎麼排？",
        yours: order
          .map(function (id) {
            return stepById(id).text;
          })
          .join(" → "),
        correct: STEPS.map(function (step) {
          return step.text;
        }).join(" → "),
        explain: "先定調只有一套真實交易，盤點差異，在專業協助下補進正式帳，再加上管理維度，每月出兩種觀點。"
      });
    }
    var mod = SNStore.getModule("books");
    var practice = Object.assign({ scenes: 0 }, mod.practice || {});
    practice.orderOk = ok;
    practice.done = !!(practice.orderOk && practice.scenes >= 2);
    SNStore.setModule("books", { practice: practice });
    var correctIds = STEPS.map(function (step) {
      return step.id;
    });
    document.querySelectorAll("#order-list .order-step").forEach(function (row, index) {
      var right = order[index] === correctIds[index];
      row.classList.toggle("mark-right", right);
      row.classList.toggle("mark-wrong", !right);
    });
  }

  function mountScenes() {
    var scenes = [
      {
        id: "hide",
        ask: "有人建議外帳少報一點收入，內帳才記真的。下一步？",
        choices: ["拒絕。這不是兩種觀點，是帳上的事實不完整。找會計師與法律顧問，把真實交易補進正式帳。", "先維持，只要內帳自己看得懂就好。"],
        answer: 0,
        explain: "少報收入不是管理會計。本頁不教怎麼做，也不提供任何隱匿或避稅步驟。歷史差異怎麼調整，交給會計師與法律顧問。"
      },
      {
        id: "view",
        ask: "老闆想看接單，會計要等出貨才認收入。怎樣才仍是一套帳？",
        choices: ["正式帳依交付認列收入，另外用訂單台帳看接單，不把接單提前當成收入。", "正式帳改成接單就認列，申報時再改回出貨的數字。"],
        answer: 0,
        explain: "一套帳的意思是交易事實只有一套。接單可以當管理資訊，但不能做成另一套收入。"
      }
    ];
    var host = document.getElementById("scenes");
    host.innerHTML = scenes
      .map(function (scene) {
        return (
          '<article class="panel" id="scene-' +
          scene.id +
          '"><h3>' +
          SN.esc(scene.ask) +
          "</h3>" +
          scene.choices
            .map(function (choice, i) {
              return '<button type="button" class="choice" data-scene="' + scene.id + '" data-i="' + i + '">' + SN.esc(choice) + "</button>";
            })
            .join("") +
          '<p class="explain" hidden></p></article>'
        );
      })
      .join("");
    var answered = {};
    host.querySelectorAll("[data-scene]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-scene");
        if (answered[id]) return;
        answered[id] = true;
        var scene = null;
        scenes.forEach(function (item) {
          if (item.id === id) scene = item;
        });
        var picked = Number(btn.getAttribute("data-i"));
        var box = btn.parentNode;
        box.querySelectorAll(".choice").forEach(function (choice) {
          choice.disabled = true;
          var i = Number(choice.getAttribute("data-i"));
          if (i === scene.answer) choice.classList.add("is-correct", "mark-right");
          else if (i === picked) choice.classList.add("is-wrong", "mark-wrong");
        });
        var explain = box.querySelector(".explain");
        explain.hidden = false;
        explain.classList.add(picked === scene.answer ? "ok" : "bad", picked === scene.answer ? "mark-right" : "mark-wrong");
        explain.textContent = scene.explain;
        if (picked === scene.answer) SNStore.resolveWrong("books", "scene-" + id);
        else {
          SNStore.addWrong({
            module: "books",
            moduleName: "兩套帳到一套帳",
            qid: "scene-" + id,
            prompt: scene.ask,
            yours: scene.choices[picked],
            correct: scene.choices[scene.answer],
            explain: scene.explain
          });
        }
        var mod = SNStore.getModule("books");
        var practice = Object.assign({ scenes: 0, sceneIds: [], orderOk: false }, mod.practice || {});
        var ids = practice.sceneIds.slice();
        if (ids.indexOf(id) < 0) ids.push(id);
        practice.sceneIds = ids;
        practice.scenes = ids.length;
        practice.done = !!(practice.orderOk && practice.scenes >= 2);
        SNStore.setModule("books", { practice: practice });
      });
    });
  }

  var QUIZ = [
    {
      id: "q-one",
      prompt: "「一套帳」比較接近哪一句？",
      choices: ["交易事實只有一套，法定財報與管理報表是不同切法。", "內帳、外帳各記各的收入，月底再平均。", "管理報表可以比正式帳少記幾筆庫存。"],
      answer: 0,
      explain: "觀點可以不同，例如產品別貢獻。事實不該有兩套，例如同一個月兩套營收。"
    },
    {
      id: "q-risk",
      prompt: "長期用兩套收入數字，最實在的風險是？",
      choices: ["決策、融資、接班看的數字對不上，也有法令責任。", "只是會計師比較忙，經營沒差。", "管理報表會自動變準。"],
      answer: 0,
      explain: "老闆若用另一套數字做決定，正式帳又是別的故事，診斷與對外溝通都會失真。真實記帳是法律要求，不是技巧問題。"
    },
    {
      id: "q-okdiff",
      prompt: "同一套帳裡，哪種差異仍然可以討論？",
      choices: ["費用要按產品線分攤，還是先看全公司。", "申報收入用較小的那一套。", "庫存帳面少於倉庫，就當沒看到。"],
      answer: 0,
      explain: "分攤方式是觀點。收入金額與庫存數量是事實，不能各說各話。"
    },
    {
      id: "q-legal",
      prompt: "這一個模組不會做的事是？",
      choices: ["教人如何少報、隱匿或安排兩套收入。", "提醒管理月報該看產品別與現金。", "建議歷史差異找會計師處理。"],
      answer: 0,
      explain: "練習停在合法與可經營的範圍。稅務爭議與補帳步驟交給合格專業人士，本站不提供做法。"
    }
  ];

  document.addEventListener("DOMContentLoaded", function () {
    renderOrder();
    document.getElementById("check-order").addEventListener("click", checkOrder);
    mountScenes();
    SNQuiz.mount(document.getElementById("quiz"), {
      moduleId: "books",
      moduleName: "兩套帳到一套帳",
      questions: QUIZ
    });
  });
})();
