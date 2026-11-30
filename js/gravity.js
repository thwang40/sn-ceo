(function () {
  function fmt(company, value) {
    var shown = value / company.divisor;
    return shown.toLocaleString("zh-TW", { maximumFractionDigits: 0 }) + " " + company.sourceUnit;
  }

  function line(company, label, value) {
    return "<li><span class=\"k\">" + SN.esc(label) + "</span><span class=\"v\">" + SN.esc(value) + "</span></li>";
  }

  var cases = [
    {
      id: "nvda",
      company: "nvidia",
      title: "高成長時，現金流有沒有跟上？",
      ask: "以這組公開數字，營業現金流相對淨利的位置比較接近哪一句？",
      choices: ["跟上大部分，但仍少一截。要接著看應收與存貨為什麼變厚。", "完全沒有營業現金，成長全靠借款。", "營業現金遠高於淨利，所以不用再問營運資金。"],
      answer: 0,
      explain: function (c) {
        var ratio = (c.lines.operatingCashFlow / c.lines.netIncome) * 100;
        return "營業現金流約為淨利的 " + ratio.toFixed(1) + "%。不是失血，但也還沒完全跟上帳面獲利。同一期存貨天數約 125 天、應收約 65 天，成長會把現金卡在這兩個科目。這是一般判讀，不是財報地心引力的公式。";
      }
    },
    {
      id: "aapl",
      company: "apple",
      title: "負債比高，資金來源就不健康？",
      ask: "蘋果這期負債比約七成。只看這個比率，可以下什麼結論？",
      choices: ["還不能下。要看負債裡有多少是營運應付，以及營業現金流有沒有高於淨利。", "負債比超過五成就代表資金來源不合理。", "現金流一定跟不上，因為負債比高。"],
      answer: 0,
      explain: function (c) {
        var ratio = (c.lines.operatingCashFlow / c.lines.netIncome) * 100;
        var debt = (c.lines.liabilities / c.lines.assets) * 100;
        return "負債比約 " + debt.toFixed(1) + "%，營業現金流約為淨利的 " + ratio.toFixed(1) + "%，高於淨利。高負債比可能來自應付、遞延與資本結構，不一定是借錢補虧損。沒有把每一項負債拆開之前，不要用一個比率判生死。";
      }
    },
    {
      id: "tsmc",
      company: "tsmc",
      title: "營業現金很多，是不是都是閒錢？",
      ask: "台積電 2024 年營業現金流高於淨利。下一步最該一起看的是？",
      choices: ["購置廠房設備的現金。代工賺到的現金，有一大段要再投回去。", "只看淨利就好，現金流高代表沒有資本支出。", "把營業現金全部當成可發的閒錢。"],
      answer: 0,
      explain: function (c) {
        var ratio = (c.lines.operatingCashFlow / c.lines.netIncome) * 100;
        var capexShare = (c.lines.capex / c.lines.operatingCashFlow) * 100;
        return "營業現金流約為淨利的 " + ratio.toFixed(1) + "%，購置不動產、廠房及設備約占營業現金流的 " + capexShare.toFixed(1) + "%。現金流高於淨利，常常是折舊加回；重資本產業要把資本支出扣掉再談還剩多少。";
      }
    },
    {
      id: "delta",
      company: "delta",
      title: "現金流高於淨利，就可以加飛機？",
      ask: "達美航空這期營業現金流高於淨利。哪一句比較站得住？",
      choices: ["還要看設備占比與負債。現金流高於淨利，常常只是折舊加回，飛機仍要再投資。", "現金流高於淨利，代表沒有負債壓力。", "航空業的資產主要是存貨，所以看存貨天數就夠。"],
      answer: 0,
      explain: function (c) {
        var ratio = (c.lines.operatingCashFlow / c.lines.netIncome) * 100;
        var ppe = (c.lines.ppe / c.lines.assets) * 100;
        var debt = (c.lines.liabilities / c.lines.assets) * 100;
        return "營業現金流約為淨利的 " + ratio.toFixed(1) + "%。設備與使用權資產約占資產 " + ppe.toFixed(1) + "%，負債比約 " + debt.toFixed(1) + "%。這頁沒有核對完整資本支出，所以不下「該不該買飛機」的結論，只練「獲利、現金、資產結構要一起看」。";
      }
    },
    {
      id: "jpm",
      company: "jpm",
      title: "資金來源合不合理，先問產業",
      ask: "摩根大通負債比約九成。這比較像哪一種閱讀？",
      choices: ["像銀行：存款是主要資金來源，不能拿製造業的標準直接判失敗。", "像製造廠現金斷裂。", "可以用銀行的營業現金流，直接比較它的淨利有沒有收回來。"],
      answer: 0,
      explain: function (c) {
        var debt = (c.lines.liabilities / c.lines.assets) * 100;
        var dep = (c.lines.deposits / c.lines.assets) * 100;
        return "負債比約 " + debt.toFixed(1) + "%，存款約占資產 " + dep.toFixed(1) + "%。銀行的商業模式就是運用存款。它的現金流量表分類也和一般產業不同，本站不用那張表判斷「現金流是否跟上淨利」。";
      }
    }
  ];

  function renderCase(item) {
    var company = SNCompanies.byId(item.company);
    var L = company.lines;
    var bits = [];
    if (company.prev && company.prev.revenue) {
      var growth = (L.revenue / company.prev.revenue - 1) * 100;
      bits.push(line(company, "營收變動", growth.toFixed(1) + "%（" + company.prev.periodLabel + " → 本期）"));
    }
    if (L.netIncome != null) bits.push(line(company, "稅後淨利", fmt(company, L.netIncome)));
    if (L.operatingCashFlow != null) bits.push(line(company, "營業現金流", fmt(company, L.operatingCashFlow)));
    if (L.capex != null) bits.push(line(company, "購置設備現金支出", fmt(company, L.capex)));
    if (L.liabilities != null) bits.push(line(company, "負債比", ((L.liabilities / L.assets) * 100).toFixed(1) + "%"));
    return (
      '<article class="panel" id="case-' +
      item.id +
      '"><p class="kicker">一般財報判讀 · ' +
      SN.esc(company.name) +
      " · " +
      SN.esc(company.periodLabel) +
      "</p><h3>" +
      SN.esc(item.title) +
      '</h3><ul class="ratio-list">' +
      bits.join("") +
      "</ul><p><strong>" +
      SN.esc(item.ask) +
      "</strong></p>" +
      item.choices
        .map(function (choice, i) {
          return '<button type="button" class="choice" data-case="' + item.id + '" data-i="' + i + '">' + SN.esc(choice) + "</button>";
        })
        .join("") +
      '<p class="explain" hidden></p><p class="muted">出處：<a href="' +
      SN.esc(company.source.url) +
      '" rel="noopener noreferrer">' +
      SN.esc(company.source.title) +
      "</a></p></article>"
    );
  }

  document.addEventListener("DOMContentLoaded", function () {
    var host = document.getElementById("cases");
    host.innerHTML = cases.map(renderCase).join("");
    var answered = {};
    host.querySelectorAll("[data-case]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-case");
        if (answered[id]) return;
        answered[id] = true;
        var item = null;
        cases.forEach(function (row) {
          if (row.id === id) item = row;
        });
        var company = SNCompanies.byId(item.company);
        var picked = Number(btn.getAttribute("data-i"));
        var box = btn.parentNode;
        box.querySelectorAll(".choice").forEach(function (choice) {
          choice.disabled = true;
          var i = Number(choice.getAttribute("data-i"));
          if (i === item.answer) choice.classList.add("is-correct", "mark-right");
          else if (i === picked) choice.classList.add("is-wrong", "mark-wrong");
        });
        var explain = box.querySelector(".explain");
        explain.hidden = false;
        explain.classList.add(picked === item.answer ? "ok" : "bad", picked === item.answer ? "mark-right" : "mark-wrong");
        explain.textContent = item.explain(company);
        if (picked === item.answer) SNStore.resolveWrong("gravity", "case-" + id);
        else {
          SNStore.addWrong({
            module: "gravity",
            moduleName: "財報地心引力",
            qid: "case-" + id,
            prompt: item.title + "：" + item.ask,
            yours: item.choices[picked],
            correct: item.choices[item.answer],
            explain: explain.textContent
          });
        }
        var prev = SNStore.getModule("gravity").practice || {};
        var ids = (prev.ids || []).slice();
        if (ids.indexOf(id) < 0) ids.push(id);
        SNStore.setModule("gravity", {
          practice: { ids: ids, answered: ids.length, total: cases.length, done: ids.length === cases.length }
        });
      });
    });

    SNQuiz.mount(document.getElementById("quiz"), {
      moduleId: "gravity",
      moduleName: "財報地心引力",
      questions: [
        {
          id: "q-order",
          prompt: "判斷成長健不健康，下面哪一個順序比較不容易看錯？",
          choices: ["先看獲利是不是本業來的，再看營業現金流跟不跟得上，然後看增加的營運資金與資本支出靠什麼資金，最後才決定要不要調方向。", "只看營收成長率。", "只看負債比，超過五成就調整方向。"],
          answer: 0,
          explain: "這是一般判讀的順序，用來上課前熱身。李彥德教授的財報地心引力若有自己的臨界值與圖，請以上課筆記為準，本站沒有把它編成公式。"
        },
        {
          id: "q-ocf",
          prompt: "營業現金流低於淨利，第一個該追問的是？",
          choices: ["應收、存貨是不是變厚，或是有其他還沒收回的獲利。", "直接認定財報作假。", "代表資本支出一定為 0。"],
          answer: 0,
          explain: "獲利與現金的缺口常常在營運資金。先把科目打開，不要跳到結論。"
        },
        {
          id: "q-capex",
          prompt: "營業現金流高於淨利，為什麼還不能直接說現金很寬？",
          choices: ["折舊會加回營業現金流，重資本公司接著還有資本支出。", "高於淨利就代表沒有負債。", "這種情況只會出現在銀行。"],
          answer: 0,
          explain: "台積電與航空業的公開數字都是這個形狀：營業現金流看起來比淨利寬，設備投資仍吃掉一大段。"
        },
        {
          id: "q-ai",
          prompt: "用這套財務模型把 AI 公司分成恆星、流星或黑洞，本站現在做得到嗎？",
          choices: ["做不到。課程可能會談，公開資料沒有這套分類的定義，本站不替任何公司貼標籤。", "做得到，毛利率高就是恆星。", "做得到，負債比高就是黑洞。"],
          answer: 0,
          explain: "恆星、流星、黑洞是課程加碼題的語言。沒有公開、可核對的分類標準之前，標成待上課補充，不臆測個股。"
        }
      ]
    });
  });
})();
