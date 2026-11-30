(function () {
  var GROUPS = [
    { id: "asset", title: "資產負債表", sub: "現（資產）" },
    { id: "liability", title: "資產負債表", sub: "負債" },
    { id: "equity", title: "資產負債表", sub: "權益" },
    { id: "is", title: "損益表", sub: "長期穩定獲利能力" },
    { id: "cfo", title: "現金流量表", sub: "OCF" },
    { id: "cfi", title: "現金流量表", sub: "投資" },
    { id: "cff", title: "現金流量表", sub: "籌資" }
  ];
  var CARDS = [
    { id: "cash", label: "現金", group: "asset", why: "現金是已經握在手上的資源，放資產。" },
    { id: "ar", label: "應收帳款", group: "asset", why: "貨交了、錢還沒進來，權利還在，放資產。" },
    { id: "inv", label: "存貨", group: "asset", why: "原料、在製、成品賣出前都還是資產，不是費用。" },
    { id: "fa", label: "固定資產", group: "asset", why: "機台與廠房供以後生產使用，放資產。" },
    { id: "loan", label: "借款", group: "liability", why: "向銀行借的錢以後要還，放負債。" },
    { id: "ap", label: "應付帳款", group: "liability", why: "貨進了、錢還沒付，義務放負債。" },
    { id: "deposit", label: "預收貨款", group: "liability", why: "錢先收、貨還沒交，還欠客戶，放負債，先不要當營收。" },
    { id: "capital", label: "股本", group: "equity", why: "股東投入的本錢，放權益。" },
    { id: "re", label: "保留盈餘", group: "equity", why: "歷年賺了而留下的累積，放權益。" },
    { id: "rev", label: "營收", group: "is", why: "這段期間已經交付的成果，放損益表。" },
    { id: "cogs", label: "銷貨成本", group: "is", why: "為了那些營收交出去的存貨成本，放損益表。" },
    { id: "opex", label: "費用", group: "is", why: "這段期間為了營運發生的開銷，放損益表。" },
    { id: "ni", label: "淨利", group: "is", why: "淨利先出現在損益表，期末才結轉到保留盈餘。" },
    { id: "collect", label: "向客戶收款", group: "cfo", why: "本業把應收變成現金，是營業現金流入。" },
    { id: "machine", label: "購買機台", group: "cfi", why: "買機台是為了以後的產能，是投資現金流出。" },
    { id: "borrow", label: "向銀行借入", group: "cff", why: "借款進來的現金，是籌資現金流入。" }
  ];

  var noted = {};
  var selected = null;
  var placed = {};

  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  var deck = shuffle(CARDS);

  function cardById(id) {
    for (var i = 0; i < CARDS.length; i++) if (CARDS[i].id === id) return CARDS[i];
    return null;
  }

  function savePractice() {
    var correct = 0;
    Object.keys(placed).forEach(function (id) {
      var card = cardById(id);
      if (card && placed[id] === card.group) correct += 1;
    });
    var mod = SNStore.getModule("statements");
    var practice = Object.assign({ scenarioDone: 0, scenarioTotal: STEPS.length }, mod.practice || {});
    practice.assemblyCorrect = correct;
    practice.assemblyTotal = CARDS.length;
    practice.done = correct === CARDS.length && practice.scenarioDone === STEPS.length;
    SNStore.setModule("statements", { practice: practice });
  }

  function renderAssembly() {
    var pile = document.getElementById("pile");
    var boards = document.getElementById("boards");
    var status = document.getElementById("assembly-status");
    var left = deck.filter(function (card) {
      return !placed[card.id];
    });
    pile.innerHTML = left
      .map(function (card) {
        return (
          '<button type="button" class="card-tap' +
          (selected === card.id ? " is-selected" : "") +
          '" data-card="' +
          card.id +
          '">' +
          SN.esc(card.label) +
          "</button>"
        );
      })
      .join("");
    if (!left.length) pile.insertAdjacentHTML("beforeend", '<p class="muted pile-empty">卡片都送出去了。</p>');
    function slotBox(groupId) {
      var items = CARDS.filter(function (card) {
        return placed[card.id] === groupId;
      });
      var inner = items
        .map(function (card) {
          var ok = card.group === groupId;
          return (
            '<button type="button" class="slot ' +
            (ok ? "is-correct mark-right" : "is-wrong mark-wrong") +
            '" data-placed="' +
            card.id +
            '">' +
            SN.esc(card.label) +
            '<small class="' +
            (ok ? "mark-right" : "mark-wrong") +
            '">' +
            (ok ? "放對了" : "再想一下。") +
            "</small></button>"
          );
        })
        .join("");
      var more = inner
        ? '<button type="button" class="slot" data-group-btn="' + groupId + '">再放一張</button>'
        : '<button type="button" class="slot" data-group-btn="' + groupId + '">放到這裡</button>';
      return '<div class="drop-zone" data-drop="' + groupId + '">' + inner + more + "</div>";
    }
    boards.innerHTML = SNStereo.frame({
      profit: slotBox("is"),
      asset: slotBox("asset"),
      liability: slotBox("liability"),
      equity: slotBox("equity"),
      ocf: slotBox("cfo"),
      invest: slotBox("cfi"),
      finance: slotBox("cff")
    });
var correct = CARDS.filter(function (card) {
    return placed[card.id] === card.group;
  }).length;
  if (correct === CARDS.length) status.textContent = "16 張都放對了。";
  else status.textContent = "放對 " + correct + " / " + CARDS.length + (selected ? "。現在選的是「" + cardById(selected).label + "」。" : "。");
    var fb = document.getElementById("assembly-feedback");
    pile.querySelectorAll("[data-card]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selected = btn.getAttribute("data-card");
        fb.className = "";
        fb.textContent = "";
        renderAssembly();
      });
    });
    boards.querySelectorAll("[data-group-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!selected) {
          fb.className = "";
          fb.textContent = "";
          return;
        }
        placeOnto(selected, btn.getAttribute("data-group-btn"));
      });
    });
    boards.querySelectorAll("[data-placed]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-placed");
        if (placed[id] !== cardById(id).group) {
          delete placed[id];
          selected = id;
          savePractice();
          renderAssembly();
        }
      });
    });
  }

  function placeOnto(id, group) {
    var card = cardById(id);
    var fb = document.getElementById("assembly-feedback");
    if (!card || !group) return;
    placed[id] = group;
    fb.className = group === card.group ? "mark-right" : "mark-wrong";
    if (group === card.group) {
      fb.textContent = "對。「" + card.label + "」" + card.why;
      SNStore.resolveWrong("statements", "card-" + card.id);
    } else {
      fb.textContent = "先拿回來。「" + card.label + "」" + card.why;
      if (!noted[card.id]) {
        noted[card.id] = true;
        SNStore.addWrong({
          module: "statements",
          moduleName: "三大報表組裝台",
          qid: "card-" + card.id,
          prompt: "「" + card.label + "」該放在哪一區？",
          yours: groupName(group),
          correct: groupName(card.group),
          explain: card.why
        });
      }
    }
    selected = null;
    savePractice();
    renderAssembly();
  }

  var dragState = null;
  var swallowClick = false;
  var ghost = null;

  function cardFromEvent(event) {
    var el = event.target && event.target.closest ? event.target.closest("[data-card], [data-placed]") : null;
    if (!el || !el.closest(".assembly-split")) return null;
    return el;
  }

  function zoneFromPoint(x, y) {
    if (ghost) ghost.hidden = true;
    var el = document.elementFromPoint(x, y);
    if (ghost) ghost.hidden = false;
    if (!el || !el.closest) return null;
    var zone = el.closest("[data-drop]");
    return zone ? zone.getAttribute("data-drop") : null;
  }

  function clearOver() {
    document.querySelectorAll(".is-over").forEach(function (node) {
      node.classList.remove("is-over");
    });
  }

  function markOver(name) {
    clearOver();
    if (!name) return;
    var zone = document.querySelector('[data-drop="' + name + '"]');
    if (zone) zone.classList.add("is-over");
  }

  function beginGhost(label, x, y) {
    ghost = document.createElement("div");
    ghost.className = "drag-ghost";
    ghost.textContent = label;
    document.body.appendChild(ghost);
    moveGhost(x, y);
    document.body.classList.add("is-card-dragging");
  }

  function moveGhost(x, y) {
    if (!ghost) return;
    ghost.style.left = x + "px";
    ghost.style.top = y + "px";
  }

  function endGhost() {
    if (ghost) ghost.remove();
    ghost = null;
    clearOver();
    document.body.classList.remove("is-card-dragging");
    document.querySelectorAll(".is-dragging").forEach(function (node) {
      node.classList.remove("is-dragging");
    });
  }

  document.addEventListener("pointerdown", function (event) {
    if (event.button != null && event.button !== 0) return;
    var card = cardFromEvent(event);
    if (!card) return;
    var id = card.getAttribute("data-card") || card.getAttribute("data-placed");
    dragState = {
      id: id,
      label: cardById(id).label,
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
      moved: false,
      el: card
    };
    try {
      card.setPointerCapture(event.pointerId);
    } catch (err) {
      /* 有些環境不能抓住指標 */
    }
  });

  document.addEventListener("pointermove", function (event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    var dx = event.clientX - dragState.x;
    var dy = event.clientY - dragState.y;
    if (!dragState.moved) {
      if (dx * dx + dy * dy < 36) return;
      dragState.moved = true;
      dragState.el.classList.add("is-dragging");
      beginGhost(dragState.label, event.clientX, event.clientY);
    }
    moveGhost(event.clientX, event.clientY);
    markOver(zoneFromPoint(event.clientX, event.clientY));
    event.preventDefault();
  }, { passive: false });

  function finishDrag(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    var moved = dragState.moved;
    var id = dragState.id;
    var zone = moved ? zoneFromPoint(event.clientX, event.clientY) : null;
    endGhost();
    dragState = null;
    if (!moved) return;
    swallowClick = true;
    if (!zone || zone === placed[id]) return;
    if (zone === "pool") {
      if (!placed[id]) return;
      delete placed[id];
      selected = null;
      var backNote = document.getElementById("assembly-feedback");
      backNote.className = "";
      backNote.textContent = "拿回卡片池了。";
      savePractice();
      renderAssembly();
      return;
    }
    placeOnto(id, zone);
  }

  document.addEventListener("pointerup", finishDrag);
  document.addEventListener("pointercancel", function (event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    var moved = dragState.moved;
    endGhost();
    dragState = null;
    if (moved) swallowClick = true;
  });
  document.addEventListener("click", function (event) {
    if (!swallowClick) return;
    swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  function groupName(id) {
    for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === id) return GROUPS[i].title + "・" + GROUPS[i].sub;
    return id;
  }

  function baseState() {
    return { cash: 80, ar: 20, inv: 30, fa: 100, loan: 40, ap: 15, capital: 100, re: 75, rev: 0, cogs: 0, opex: 0, ni: 0, cfo: 0, cfi: 0, cff: 0 };
  }

  var STEPS = [
    {
      id: "order",
      title: "接到一張刀具訂單",
      story: "客戶下單，下月交 500 把銑刀，價款 30 萬。今天還沒出貨，也還沒收款。",
      ask: "今天要先認列營收嗎？",
      choices: ["不要。訂單還不是收入。", "要。有訂單就先認一半。"],
      answer: 0,
      explain: "收入看交付，不看接單。這張訂單先留在訂單台帳，三大報表先不動。",
      apply: function () {}
    },
    {
      id: "buy",
      title: "用現金買原料",
      story: "付現 20 萬把原料買進倉庫。貨還沒開始做，更還沒賣。",
      ask: "現金少了 20 萬，損益表要先認列費用嗎？",
      choices: ["不要。先變成存貨。", "要。錢出去就是費用。"],
      answer: 0,
      explain: "原料還在倉庫，是存貨增加、現金減少。損益先不動。現金流量放在營業活動。",
      apply: function (s) {
        s.cash -= 20;
        s.inv += 20;
        s.cfo -= 20;
      }
    },
    {
      id: "wage",
      title: "生產並付工資",
      story: "領用的原料變成製成品，仍留在存貨裡。另外付現工資 5 萬，加進這批還沒賣的貨。",
      ask: "這 5 萬工資現在是費用還是存貨？",
      choices: ["存貨。還沒賣，先留在資產。", "費用。錢付了就要進損益。"],
      answer: 0,
      explain: "還沒賣出去的工資，先跟貨走，存貨增加。賣出時才跟著銷貨成本進損益。",
      apply: function (s) {
        s.cash -= 5;
        s.inv += 5;
        s.cfo -= 5;
      }
    },
    {
      id: "sale",
      title: "賒銷出貨",
      story: "出貨給客戶，售價 30 萬，這批貨的成本 17 萬。客戶下個月才付款。",
      ask: "淨利增加 13 萬，現金增加多少？",
      choices: ["0。這筆只有應收，沒有現金。", "13 萬。有淨利就有現金。"],
      answer: 0,
      explain: "應收增加 30、存貨減少 17、營收 30、銷貨成本 17、淨利 13，並結進保留盈餘。現金還在客戶那裡。",
      apply: function (s) {
        s.ar += 30;
        s.inv -= 17;
        s.rev += 30;
        s.cogs += 17;
        s.ni += 13;
        s.re += 13;
      }
    },
    {
      id: "collect",
      title: "收回貨款",
      story: "客戶把 30 萬匯進來。",
      ask: "收款時要再認列一次營收嗎？",
      choices: ["不要。營收在出貨時認過了。", "要。收到錢才算數。"],
      answer: 0,
      explain: "收款是應收減少、現金增加，營業現金流入。損益不再動。",
      apply: function (s) {
        s.cash += 30;
        s.ar -= 30;
        s.cfo += 30;
      }
    },
    {
      id: "machine",
      title: "借款買機台",
      story: "向銀行借 40 萬，同一天用這 40 萬買一台加工機。期末現金看起來沒變。",
      ask: "現金餘額沒變，現金流量表要記嗎？",
      choices: ["要。一筆籌資流入、一筆投資流出。", "不用。現金沒變就不用記。"],
      answer: 0,
      explain: "借到的錢是籌資流入，買機台是投資流出。兩筆都要出現，固定資產與借款同時增加。損益先不動，折舊以後才進費用。",
      apply: function (s) {
        s.loan += 40;
        s.fa += 40;
        s.cff += 40;
        s.cfi -= 40;
      }
    }
  ];

  var stepIndex = 0;
  var state = baseState();
  var prev = null;
  var scenarioNoted = {};

  function changed(keys) {
    if (!prev) return "";
    for (var i = 0; i < keys.length; i++) if (prev[keys[i]] !== state[keys[i]]) return " changed";
    return "";
  }

  function renderScenario() {
    var host = document.getElementById("scenario");
    var s = state;
    var assets = s.cash + s.ar + s.inv + s.fa;
    var right = s.loan + s.ap + s.capital + s.re;
    var balanced = assets === right && s.ni === s.rev - s.cogs - s.opex;
    var cashBridge = 80 + s.cfo + s.cfi + s.cff;
    var step = STEPS[stepIndex];
    var html = "";
    html += '<p class="kicker">小濟刀具 · 教學假設 · 單位：萬元 · 第 ' + (stepIndex + 1) + " / " + STEPS.length + " 步</p>";
    html += "<h3>" + SN.esc(step.title) + "</h3><p>" + SN.esc(step.story) + "</p>";
    html += "<p><strong>" + SN.esc(step.ask) + "</strong></p>";
    if (!step.locked) {
      html += step.choices
        .map(function (choice, i) {
          return '<button type="button" class="choice" data-choice="' + i + '">' + SN.esc(choice) + "</button>";
        })
        .join("");
    } else {
      html += '<p class="explain ' + (step.picked === step.answer ? "ok mark-right" : "bad mark-wrong") + '">' + SN.esc(step.explain) + "</p>";
      if (stepIndex < STEPS.length - 1) html += '<button type="button" class="primary" id="next-step">下一步</button>';
      else html += '<p class="okbox">六步走完。期初現金 80，加上營業 ' + s.cfo + "、投資 " + s.cfi + "、籌資 " + s.cff + "，期末現金 " + s.cash + "。</p>";
    }
    var gross = s.rev - s.cogs;
    var oper = gross - s.opex;
    html += '<div class="statements" data-balance="' + (balanced && cashBridge === s.cash ? "ok" : "bad") + '">';
    html += SNStereo.frame({
      profit:
        '<p class="' + changed(["rev"]) + '">銷 營收 ' + s.rev + '</p>' +
        '<p class="' + changed(["rev", "cogs"]) + '">毛 毛利 ' + gross + '</p>' +
        '<p class="' + changed(["rev", "cogs", "opex"]) + '">營 營業利益 ' + oper + '</p>' +
        '<p class="' + changed(["ni"]) + '">淨 淨利 ' + s.ni + "</p>",
      asset:
        '<p class="' + changed(["cash"]) + '">現金 ' + s.cash + '</p>' +
        '<p class="' + changed(["ar"]) + '">應收 ' + s.ar + '</p>' +
        '<p class="' + changed(["inv"]) + '">存貨 ' + s.inv + '</p>' +
        '<p class="' + changed(["fa"]) + '">固定資產 ' + s.fa + "</p>",
      liability:
        '<p class="' + changed(["loan"]) + '">借款 ' + s.loan + '</p>' +
        '<p class="' + changed(["ap"]) + '">應付 ' + s.ap + "</p>",
      equity:
        '<p class="' + changed(["capital"]) + '">股本 ' + s.capital + '</p>' +
        '<p class="' + changed(["re"]) + '">保留盈餘 ' + s.re + "</p>",
      ocf: '<p class="' + changed(["cfo"]) + '">營業 ' + s.cfo + "</p>",
      invest: '<p class="' + changed(["cfi"]) + '">投資 ' + s.cfi + "</p>",
      finance: '<p class="' + changed(["cff"]) + '">籌資 ' + s.cff + "</p>"
    });
    html += "</div>";
    html += "<p class=\"muted\">資產 " + assets + "，負債加權益 " + right + (balanced ? "，兩邊平衡。" : "，兩邊不平衡，請回報這個畫面。") + "</p>";
    host.innerHTML = html;
    host.querySelectorAll("[data-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var picked = Number(btn.getAttribute("data-choice"));
        step.picked = picked;
        step.locked = true;
        if (picked === step.answer) SNStore.resolveWrong("statements", "step-" + step.id);
        else if (!scenarioNoted[step.id]) {
          scenarioNoted[step.id] = true;
          SNStore.addWrong({
            module: "statements",
            moduleName: "三大報表組裝台",
            qid: "step-" + step.id,
            prompt: step.title + "：" + step.ask,
            yours: step.choices[picked],
            correct: step.choices[step.answer],
            explain: step.explain
          });
        }
        prev = Object.assign({}, state);
        step.apply(state);
        var done = STEPS.filter(function (item) {
          return item.locked;
        }).length;
        var mod = SNStore.getModule("statements");
        var practice = Object.assign({ assemblyCorrect: 0, assemblyTotal: CARDS.length }, mod.practice || {});
        practice.scenarioDone = done;
        practice.scenarioTotal = STEPS.length;
        practice.done = practice.assemblyCorrect === CARDS.length && done === STEPS.length;
        SNStore.setModule("statements", { practice: practice });
        renderScenario();
      });
    });
    var next = document.getElementById("next-step");
    if (next) {
      next.addEventListener("click", function () {
        stepIndex += 1;
        renderScenario();
      });
    }
  }

  var QUIZ = [
    {
      id: "q-order",
      prompt: "客戶下了訂單、貨還沒交。這時候三大報表通常怎麼處理？",
      choices: ["先不認列營收，訂單另行追蹤。", "先認列營收，等出貨再沖掉。", "先認列現金，因為訂單代表會收到錢。"],
      answer: 0,
      explain: "收入配合交付。接單是業務事實，還不是會計上的收入。"
    },
    {
      id: "q-buy",
      prompt: "用現金買進還沒賣出的原料，哪一張表先有費用？",
      choices: ["都還沒有。原料先當存貨。", "損益表立刻有銷貨成本。", "只有現金流量表的投資活動。"],
      answer: 0,
      explain: "買原料是資產互換，營業現金流出。變成費用要等它跟著銷貨走。"
    },
    {
      id: "q-profit",
      prompt: "賒銷做成了，淨利增加。哪一句話對？",
      choices: ["現金不一定同時增加。", "淨利增加代表銀行存款同步增加。", "應收帳款要放在損益表。"],
      answer: 0,
      explain: "淨利是交付的成果。錢還在應收帳款裡，要等收款才進現金。"
    },
    {
      id: "q-machine",
      prompt: "借款買機台，期末現金沒變。現金流量表？",
      choices: ["籌資流入與投資流出都要列。", "現金沒變，整張表可以空白。", "只列損益表的費用。"],
      answer: 0,
      explain: "現金流量表看的是現金怎麼進、怎麼出，不是只看期末餘額變不變。"
    },
    {
      id: "q-depr",
      prompt: "機台開始提列折舊。哪一句對？",
      choices: ["折舊進損益的費用，本期現金不會因為提列折舊再出去一次。", "折舊是投資現金流出。", "折舊讓借款增加。"],
      answer: 0,
      explain: "買機台的現金在購買當下已經出去。折舊是把那個成本分年到費用，不再付一次現金。"
    }
  ];

  document.addEventListener("DOMContentLoaded", function () {
    renderAssembly();
    renderScenario();
    document.getElementById("reset-assembly").addEventListener("click", function () {
      placed = {};
      selected = null;
      deck = shuffle(CARDS);
      var cleared = document.getElementById("assembly-feedback");
      cleared.className = "";
      cleared.textContent = "";
      savePractice();
      renderAssembly();
    });
    document.getElementById("reset-scenario").addEventListener("click", function () {
      STEPS.forEach(function (step) {
        step.locked = false;
        step.picked = null;
      });
      stepIndex = 0;
      state = baseState();
      prev = null;
      var mod = SNStore.getModule("statements");
      var practice = Object.assign({}, mod.practice || {});
      practice.scenarioDone = 0;
      practice.done = false;
      SNStore.setModule("statements", { practice: practice });
      renderScenario();
    });
    SNQuiz.mount(document.getElementById("quiz"), {
      moduleId: "statements",
      moduleName: "三大報表組裝台",
      questions: QUIZ
    });
  });
})();
