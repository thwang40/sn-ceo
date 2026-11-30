(function () {
  var order = SNCompanies.list.map(function (c) {
    return c.id;
  });
  var index = 0;
  var locked = false;
  var correctCount = 0;

  function stereoFromClues(clues) {
    var box = { profit: [], asset: [], liability: [], equity: [], ocf: [] };
    clues.forEach(function (clue) {
      var key = clue.key;
      var line = "<p>" + SN.esc(clue.label + " " + clue.text) + "</p>";
      if (key === "gm" || key === "om" || key === "nm" || key === "nii") box.profit.push(line);
      else if (key === "debt" || key === "dpo" || key === "deposits" || key === "ib") box.liability.push(line);
      else if (key === "equity") box.equity.push(line);
      else if (key === "ccc") box.asset.push(line);
      else box.asset.push(line);
    });
    function join(list) {
      return list.join("");
    }
    return SNStereo.frame({
      profit: join(box.profit),
      asset: join(box.asset),
      liability: join(box.liability),
      equity: join(box.equity),
      ocf: box.ocf.length ? join(box.ocf) : "<p>這張卡沒有單獨列營業現金流。</p>",
      invest: "",
      finance: ""
    });
  }

  function render() {
    var host = document.getElementById("hunt");
    var company = SNCompanies.byId(order[index]);
    var clues = SNCompanies.cluesFor(company);
    var html = '<p class="kicker">第 ' + (index + 1) + " / " + order.length + " 張 · 目前答對 " + correctCount + "</p>";
    html += "<h3>這組結構比較像誰？</h3>";
    html += "<p>數字照書上的財務立體模型擺：獲利在上，家底在下，現金流在右。</p>";
    html += stereoFromClues(clues);
    html += company.choices
      .map(function (id) {
        return '<button type="button" class="choice" data-pick="' + id + '">' + SN.esc(SNCompanies.byId(id).name) + "</button>";
      })
      .join("");
    html += '<div id="reveal"></div>';
    host.innerHTML = html;
    host.querySelectorAll("[data-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (locked) return;
        locked = true;
        choose(btn.getAttribute("data-pick"));
      });
    });
  }

  function sourceBlock(company) {
    var lines = Object.keys(company.lineLabels)
      .map(function (key) {
        var value = company.lines[key];
        if (value == null) return "";
        return "<li><strong>" + value.toLocaleString("zh-TW") + " " + SN.esc(company.sourceUnit) + "</strong> · " + SN.esc(company.lineLabels[key]) + "</li>";
      })
      .join("");
    var extra = "";
    if (company.sourceExtra) {
      extra = '<p><a href="' + SN.esc(company.sourceExtra.url) + '" rel="noopener noreferrer">' + SN.esc(company.sourceExtra.title) + "</a></p>";
    }
    return (
      "<p>" +
      SN.esc(company.periodLabel) +
      "。 " +
      SN.esc(company.currencyNote) +
      "</p>" +
      (company.liabilitiesDerived ? "<p>" + SN.esc(company.liabilitiesDerived) + "</p>" : "") +
      "<ul>" +
      lines +
      "</ul>" +
      "<p><a href=\"" +
      SN.esc(company.source.url) +
      '" rel="noopener noreferrer">' +
      SN.esc(company.source.title) +
      "</a><br>" +
      SN.esc(company.source.detail) +
      "</p>" +
      extra +
      "<p class=\"muted\">天數用 365 天。百分比與天數四捨五入到小數一位。公式寫在每一列的說明裡，頁面重新用原值計算，不另抄別人算好的比率。</p>"
    );
  }

  function choose(pick) {
    var company = SNCompanies.byId(order[index]);
    var ok = pick === company.id;
    if (ok) {
      correctCount += 1;
      SNStore.resolveWrong("treasure", "card-" + company.id);
    } else {
      SNStore.addWrong({
        module: "treasure",
        moduleName: "海底尋寶",
        qid: "card-" + company.id,
        prompt: company.periodLabel + " 這組結構是誰？（" + company.industry + "）",
        yours: SNCompanies.byId(pick).name,
        correct: company.name,
        explain: company.explain
      });
    }
    var buttons = document.querySelectorAll("#hunt [data-pick]");
    buttons.forEach(function (btn) {
      var id = btn.getAttribute("data-pick");
      btn.disabled = true;
      if (id === company.id) btn.classList.add("is-correct", "mark-right");
      else if (id === pick) btn.classList.add("is-wrong", "mark-wrong");
    });
    var reveal = document.getElementById("reveal");
    reveal.innerHTML =
      '<div class="explain ' +
      (ok ? "ok mark-right" : "bad mark-wrong") +
      '"><p>' +
      (ok ? "答對。" : "先看原因。") +
      "是 <strong>" +
      SN.esc(company.name) +
      "</strong>，" +
      SN.esc(company.industry) +
      "。</p><p>" +
      SN.esc(company.explain) +
      "</p></div>" +
      "<details><summary>數字從哪裡來</summary><div class=\"no-speak\">" +
      sourceBlock(company) +
      "</div></details>" +
      (index < order.length - 1
        ? '<button type="button" class="primary" id="next-card">下一張</button>'
        : '<p class="scoreline">八張走完，答對 ' + correctCount + " / " + order.length + "。</p>");
    var next = document.getElementById("next-card");
    if (next) {
      next.addEventListener("click", function () {
        index += 1;
        locked = false;
        render();
      });
    }
    SNStore.setModule("treasure", {
      practice: {
        done: index === order.length - 1,
        answered: index + 1,
        correct: correctCount,
        total: order.length
      }
    });
  }

  function sourcesIndex() {
    var host = document.getElementById("source-index");
    host.innerHTML = SNCompanies.list
      .map(function (company) {
        return "<li><strong>" + SN.esc(company.name) + "</strong> · " + SN.esc(company.periodLabel) + " · <a href=\"" + SN.esc(company.source.url) + '" rel="noopener noreferrer">' + SN.esc(company.source.title) + "</a></li>";
      })
      .join("");
  }

  var QUIZ = [
    {
      id: "q-thin",
      prompt: "毛利率只有大約 13%，公司還能長期經營。這比較像哪一種模式？",
      choices: ["薄利多銷，靠周轉與規模。", "晶圓代工，靠很高的定價權。", "銀行，靠存款當資金。"],
      answer: 0,
      explain: "一成多的毛利率是量販、倉儲會員這類結構。晶圓代工的毛利率高很多。銀行通常不看商品毛利率。"
    },
    {
      id: "q-ccc",
      prompt: "應收很短、存貨不長、應付蓋得住，現金轉換週期接近 0 或是負的。代表什麼？",
      choices: ["成長時比較少先墊營運資金，甚至供應鏈先幫你墊。", "公司沒有銷貨成本。", "負債比一定很低。"],
      answer: 0,
      explain: "現金轉換週期短，代表本業成長不太吃現金。負債比是另一件事，便利商店合併報表可以週期為負、負債比仍高，因為有租賃。"
    },
    {
      id: "q-bank",
      prompt: "看到負債比超過九成，第一件該問的事是？",
      choices: ["這是不是金融業，負債裡是不是存款。", "直接判定快周轉失靈。", "代表存貨一定很多。"],
      answer: 0,
      explain: "銀行的存款就是負債。高負債比要先看產業與負債內容，再決定緊不緊張。"
    },
    {
      id: "q-cash",
      prompt: "現金占資產不高，但帳上另有大筆有價證券。閱讀時要注意什麼？",
      choices: ["現金科目不是全部可動用的錢，兩筆分開看。", "有價證券可以忽略，只看現金。", "有價證券就是銷貨成本。"],
      answer: 0,
      explain: "蘋果的現金加有價證券、輝達的備供出售債務證券，都不能直接併進一個沒有定義的「現金」裡。本站把科目分開。"
    }
  ];

  document.addEventListener("DOMContentLoaded", function () {
    render();
    sourcesIndex();
    document.getElementById("reshuffle").addEventListener("click", function () {
      order = SNCompanies.list
        .map(function (c) {
          return c.id;
        })
        .sort(function () {
          return Math.random() - 0.5;
        });
      index = 0;
      locked = false;
      correctCount = 0;
      render();
    });
    SNQuiz.mount(document.getElementById("quiz"), {
      moduleId: "treasure",
      moduleName: "海底尋寶",
      questions: QUIZ
    });
  });
})();
