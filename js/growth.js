(function () {
  var fields = [
    { id: "growth", label: "營收成長率", min: -10, max: 50, step: 1, value: 12, suffix: "%", scale: 0.01 },
    { id: "grossMargin", label: "毛利率", min: 5, max: 80, step: 1, value: 32, suffix: "%", scale: 0.01 },
    { id: "opexRatio", label: "費用率（不含銷貨成本、不含利息）", min: 0, max: 60, step: 1, value: 20, suffix: "%", scale: 0.01 },
    { id: "arDays", label: "應收天數", min: 0, max: 180, step: 1, value: 75, suffix: " 天", scale: 1 },
    { id: "invDays", label: "存貨天數", min: 0, max: 240, step: 1, value: 90, suffix: " 天", scale: 1 },
    { id: "apDays", label: "應付天數", min: 0, max: 180, step: 1, value: 45, suffix: " 天", scale: 1 },
    { id: "capexRatio", label: "資本支出占當期營收", min: 0, max: 30, step: 1, value: 8, suffix: "%", scale: 0.01 },
    { id: "interestRate", label: "借款利率", min: 0, max: 15, step: 0.5, value: 4, suffix: "%", scale: 0.01 }
  ];
  var presets = {
    steady: { growth: 12, grossMargin: 32, opexRatio: 20, arDays: 75, invDays: 90, apDays: 45, capexRatio: 8 },
    fast: { growth: 35, grossMargin: 32, opexRatio: 20, arDays: 75, invDays: 90, apDays: 45, capexRatio: 8 },
    stock: { growth: 12, grossMargin: 32, opexRatio: 20, arDays: 75, invDays: 160, apDays: 45, capexRatio: 8 },
    margin: { growth: 12, grossMargin: 22, opexRatio: 20, arDays: 75, invDays: 90, apDays: 45, capexRatio: 8 }
  };

  function read() {
    var input = {
      revenue: document.getElementById("revenue").value,
      cash: document.getElementById("cash").value,
      minCash: document.getElementById("minCash").value,
      debt: document.getElementById("debt").value,
      equity: document.getElementById("equity").value,
      taxRate: Number(document.getElementById("taxRate").value) / 100,
      payout: Number(document.getElementById("payout").value) / 100
    };
    fields.forEach(function (field) {
      input[field.id] = Number(document.getElementById(field.id).value) * field.scale;
    });
    return input;
  }

  function money(n) {
    return Number(n).toLocaleString("zh-TW", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  function render() {
    fields.forEach(function (field) {
      var el = document.getElementById(field.id);
      document.querySelector('[data-out="' + field.id + '"]').textContent = el.value + field.suffix;
    });
    document.querySelector('[data-out="taxRate"]').textContent = document.getElementById("taxRate").value + "%";
    document.querySelector('[data-out="payout"]').textContent = document.getElementById("payout").value + "%";
    var result = SNGrowth.project(read());
    var flags = [];
    if (result.lossMaking) flags.push("費用率不低於毛利率，本業在這個模型裡會虧。先問價格與成本，借錢補虧損通常越補越大。");
    if (result.openingCashBelowMin) flags.push("起始現金已經低於你設的安全水位。第零年先不自動借款，從第一年起若還低於水位才補。");
    var shortYears = result.years.filter(function (row) {
      return row.t > 0 && row.borrow > 0.05;
    });
    if (shortYears.length) {
      flags.push("有年份的現金會低於安全水位，模型會補上借款。哪一年、新借多少，看下面的表。");
    } else {
      flags.push("這組條件下，五年都沒有跌破安全現金，模型沒有新增借款。");
    }
    if (result.sgr != null && Number(document.getElementById("growth").value) / 100 > result.sgr + 0.005 && shortYears.length) {
      flags.push("成長率高過粗算的自有資金上線，而且現金要靠借款補。這不是不能做，是要先寫得出還款從哪來。上線的百分比寫在表的下方。");
    }
    document.getElementById("flags").innerHTML = flags
      .map(function (text) {
        return "<p>" + SN.esc(text) + "</p>";
      })
      .join("");
    drawChart(result.years);
    drawTable(result);
    if (window.__growthTouched) {
      var mod = SNStore.getModule("growth");
      var practice = Object.assign({}, mod.practice || {});
      practice.seen = true;
      practice.done = true;
      SNStore.setModule("growth", { practice: practice });
    }
  }

  function drawChart(years) {
    var series = [
      { key: "revenue", color: "#14324f", label: "營收" },
      { key: "ni", color: "#1f7a6b", label: "淨利" },
      { key: "cash", color: "#9a7432", label: "期末現金" },
      { key: "debt", color: "#8d2f2f", label: "期末借款" }
    ];
    var width = 360;
    var height = 200;
    var pad = 16;
    var max = 1;
    years.forEach(function (row) {
      series.forEach(function (item) {
        max = Math.max(max, row[item.key]);
      });
    });
    function x(i) {
      return pad + (i * (width - pad * 2)) / 5;
    }
    function y(v) {
      return height - pad - (v / max) * (height - pad * 2);
    }
    var polylines = series
      .map(function (item) {
        var points = years
          .map(function (row, i) {
            return x(i).toFixed(1) + "," + y(row[item.key]).toFixed(1);
          })
          .join(" ");
        return '<polyline fill="none" stroke="' + item.color + '" stroke-width="2.5" points="' + points + '" />';
      })
      .join("");
    document.getElementById("chart").innerHTML =
      '<svg viewBox="0 0 ' +
      width +
      " " +
      height +
      '" role="img" aria-label="五年營收、淨利、現金與借款">' +
      polylines +
      "</svg>";
    document.getElementById("legend").innerHTML = series
      .map(function (item) {
        return '<span><i class="swatch" style="background:' + item.color + '"></i>' + item.label + "</span>";
      })
      .join("");
  }

  function drawTable(result) {
    var head = "<tr><th>年</th><th>營收</th><th>淨利</th><th>營運資金</th><th>資金增加</th><th>資本支出</th><th>自由現金</th><th>新借</th><th>期末現金</th><th>期末借款</th></tr>";
    var body = result.years
      .map(function (row) {
        return (
          "<tr><td>第 " +
          row.t +
          " 年</td><td>" +
          money(row.revenue) +
          "</td><td>" +
          money(row.ni) +
          "</td><td>" +
          money(row.nwc) +
          "</td><td>" +
          (row.dNwc == null ? "—" : money(row.dNwc)) +
          "</td><td>" +
          (row.capex == null ? "—" : money(row.capex)) +
          "</td><td>" +
          (row.fcf == null ? "—" : money(row.fcf)) +
          "</td><td class=\"" +
          (row.borrow > 0.05 ? "flag" : "") +
          "\">" +
          money(row.borrow) +
          "</td><td>" +
          money(row.cash) +
          "</td><td>" +
          money(row.debt) +
          "</td></tr>"
        );
      })
      .join("");
    var sgrNow = result.sgr == null ? "起始淨值沒有大於零，這條參考線先不算。" : "目前約 " + (result.sgr * 100).toFixed(1) + "%。";
    var last = result.years[5];
    var gmRate = Number(document.getElementById("grossMargin").value) / 100;
    var opexRate = Number(document.getElementById("opexRatio").value) / 100;
    var gross = last.revenue * gmRate;
    var oper = last.revenue * (gmRate - opexRate);
    var ocf = last.dNwc == null ? null : last.ni - last.dNwc;
    var diagram = SNStereo.frame({
      profit:
        "<p>銷 營收 " + money(last.revenue) + "</p><p>毛 毛利 " + money(gross) + "</p><p>營 未扣利息 " + money(oper) + "</p><p>淨 淨利 " + money(last.ni) + "</p>",
      asset: "<p>期末現金 " + money(last.cash) + "</p><p>營運資金 " + money(last.nwc) + "</p>",
      liability: "<p>期末借款 " + money(last.debt) + "</p>",
      equity: "<p>權益沒有逐年滾，粗算在表下。</p>",
      ocf: "<p>" + (ocf == null ? "第零年先不滾現金流。" : "營業約當 " + money(ocf)) + "</p>",
      invest: "<p>" + (last.capex == null ? "第零年不列資本支出。" : "資本支出 " + money(last.capex)) + "</p>",
      finance: "<p>本年新借 " + money(last.borrow) + "</p>"
    });
    document.getElementById("table").innerHTML =
      "<p>第 5 年的結果，擺進書上的財務立體模型。五年的明細仍在下面的表。</p>" +
      diagram +
      "<table class=\"data\">" +
      head +
      body +
      "</table><p>自有資金大約撐得住的成長率，是第零年淨利除以起始淨值，再乘上留下來的盈餘比例。這是教科書的粗算，不是課堂那兩條公式。</p><p class=\"no-speak muted\">" +
      SN.esc(sgrNow) +
      "單位與營收相同，預設是百萬元。數字會跟著拉桿變，所以這一行不配語音。</p>";
  }

  var QUIZ = [
    {
      id: "q-fast",
      prompt: "成長率拉高，毛利率與天數都不變，現金卻先緊。主要原因是？",
      choices: ["營收變大時，應收與存貨的餘額一起變大，增加的部分要先墊出去。", "會計把營收重複認列了兩次。", "應付天數變長一定會把現金吃掉。"],
      answer: 0,
      explain: "天數不變，餘額仍會跟著營業額變大。變大的營運資金就是現金流出。應付變長通常是釋放現金，不是吃掉現金。"
    },
    {
      id: "q-borrow",
      prompt: "模擬器跳出借款。什麼情況下比較說得通？",
      choices: ["缺口對得上賺得回來的訂單或設備，而且還款來源看得到。", "只要有銀行願意借，就代表成長健康。", "虧損用借款補，越補越安全。"],
      answer: 0,
      explain: "借錢是資金來源的一種，不是成績單。結構性失血靠借款只是把問題延後。本模型連利息都已簡化，真的要借還得看合約。"
    },
    {
      id: "q-ap",
      prompt: "把應付天數拉長，現金通常會鬆一點。要同時問的風險是？",
      choices: ["供應商還能不能穩定交貨，景氣一轉條件會不會被收回。", "應付變長會讓毛利率自動上升。", "應付變長代表客戶更快付款。"],
      answer: 0,
      explain: "占用供應商的錢有限度。斷料、品質與臨時縮短票期，都可能讓看起來的現金突然消失。"
    },
    {
      id: "q-model",
      prompt: "這個模擬器的淨利與現金，和上課的基業長青方程式是什麼關係？",
      choices: ["它是練習現金與成長的簡化模型，課堂公式要等老師的式子，不能把它當成那兩條公式。", "它就是基業長青方程式的正式版。", "淨利等於現金，所以不用分開看。"],
      answer: 0,
      explain: "頁面上的算法只含成長、邊際、天數、資本支出、稅與簡單利息。策略規劃與公司治理那兩條公式、基業長青方程式，公開頁面沒有完整式子，請以上課為準。"
    }
  ];

  document.addEventListener("DOMContentLoaded", function () {
    var sliders = document.getElementById("sliders");
    sliders.innerHTML = fields
      .map(function (field) {
        return (
          '<label class="slider">' +
          SN.esc(field.label) +
          ' <strong data-out="' +
          field.id +
          '"></strong><input id="' +
          field.id +
          '" type="range" min="' +
          field.min +
          '" max="' +
          field.max +
          '" step="' +
          field.step +
          '" value="' +
          field.value +
          '" data-testid="slider-' +
          field.id +
          '"></label>'
        );
      })
      .join("");
    document.querySelectorAll("input").forEach(function (input) {
      input.addEventListener("input", function () {
        window.__growthTouched = true;
        render();
      });
    });
    document.querySelectorAll("[data-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var preset = presets[btn.getAttribute("data-preset")];
        Object.keys(preset).forEach(function (key) {
          var el = document.getElementById(key);
          if (el) el.value = preset[key];
        });
        window.__growthTouched = true;
        render();
      });
    });
    render();
    SNQuiz.mount(document.getElementById("quiz"), {
      moduleId: "growth",
      moduleName: "增長與資金模擬器",
      questions: QUIZ
    });
  });
})();
