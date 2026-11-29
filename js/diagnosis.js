(function () {
  var FIELDS = [
    { key: "revenue", label: "營收" },
    { key: "gross", label: "毛利" },
    { key: "opex", label: "費用" },
    { key: "ni", label: "淨利" },
    { key: "cash", label: "現金" },
    { key: "ar", label: "應收" },
    { key: "inv", label: "存貨" },
    { key: "ap", label: "應付" },
    { key: "debt", label: "借款" },
    { key: "capex", label: "資本支出" }
  ];

  function blankYear(label) {
    var year = { label: label };
    FIELDS.forEach(function (field) {
      year[field.key] = "";
    });
    return year;
  }

  function fresh() {
    return { company: "", unit: "新台幣千元", years: [blankYear(String(new Date().getFullYear() - 1))] };
  }

  function num(value) {
    if (value == null || String(value).trim() === "") return null;
    var n = Number(String(value).replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }

  function load() {
    var saved = SNStore.loadDiagnosis();
    if (!saved || !Array.isArray(saved.years) || !saved.years.length) return fresh();
    saved.years.forEach(function (year) {
      FIELDS.forEach(function (field) {
        if (year[field.key] == null) year[field.key] = "";
      });
      if (!year.label) year.label = "";
    });
    if (!saved.unit) saved.unit = "新台幣千元";
    if (saved.company == null) saved.company = "";
    return saved;
  }

  var data = load();

  function analyze(year) {
    var out = { label: year.label };
    FIELDS.forEach(function (field) {
      out[field.key] = num(year[field.key]);
    });
    out.badGross = out.revenue != null && out.gross != null && out.gross > out.revenue;
    if (out.revenue) {
      if (out.gross != null && !out.badGross) out.gm = (out.gross / out.revenue) * 100;
      if (out.opex != null) out.opexRatio = (out.opex / out.revenue) * 100;
      if (out.ni != null) out.nm = (out.ni / out.revenue) * 100;
      if (out.ar != null) out.dso = (out.ar / out.revenue) * 365;
      if (out.capex != null) out.capexRatio = (out.capex / out.revenue) * 100;
      if (out.debt != null) out.debtToSales = (out.debt / out.revenue) * 100;
    }
    if (out.revenue != null && out.gross != null && !out.badGross) {
      var cogs = out.revenue - out.gross;
      out.cogs = cogs;
      if (cogs > 0 && out.inv != null) out.dio = (out.inv / cogs) * 365;
      if (cogs > 0 && out.ap != null) out.dpo = (out.ap / cogs) * 365;
    }
    if (out.dso != null && out.dio != null && out.dpo != null) out.ccc = out.dso + out.dio - out.dpo;
    if (out.gross != null && out.opex != null && out.ni != null) out.bridge = out.ni - (out.gross - out.opex);
    return out;
  }

  function fmt(n, digits) {
    if (n == null || !Number.isFinite(n)) return "—";
    return n.toLocaleString("zh-TW", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  function extraCash(row) {
    if (row.revenue == null || row.cogs == null || row.ar == null || row.inv == null || row.ap == null || row.revenue === 0) return null;
    var dso = (row.ar / row.revenue) * 365;
    var dio = row.cogs ? (row.inv / row.cogs) * 365 : 0;
    var dpo = row.cogs ? (row.ap / row.cogs) * 365 : 0;
    var newRev = row.revenue * 1.2;
    var newCogs = row.cogs * 1.2;
    var nwc0 = row.ar + row.inv - row.ap;
    var nwc1 = newRev * (dso / 365) + newCogs * (dio / 365) - newCogs * (dpo / 365);
    return nwc1 - nwc0;
  }

  function buildQuestions(rows) {
    var list = [];
    var last = null;
    for (var i = rows.length - 1; i >= 0; i--) {
      if (rows[i].revenue != null) {
        last = rows[i];
        break;
      }
    }
    list.push("拿去一對一之前，先跟對方確認：這是個體還是合併、有沒有簽證、單位是不是「" + (data.unit || "你填的單位") + "」。");
    if (!last) {
      list.push("至少填一個年度的營收、毛利、費用、淨利，以及現金、應收、存貨、應付。沒有數字，診斷問不出差異。");
      return list;
    }
    if (last.badGross) list.push("毛利大於營收。先檢查是不是打錯欄，或毛利填成毛利率。");
    if (last.gm != null) list.push("最近一年毛利率 " + fmt(last.gm, 1) + "%。刀具料號之間差多少？是售價、組合，還是料工費？");
    if (last.opexRatio != null) list.push("費用率 " + fmt(last.opexRatio, 1) + "%。哪些費用會跟著營收走，哪些是固定的（人、廠租、折舊）？");
    if (last.bridge != null && last.revenue && Math.abs(last.bridge) / last.revenue > 0.02) {
      list.push("淨利和「毛利減費用」差了 " + fmt(last.bridge, 1) + "（" + data.unit + "）。這段是稅、利息、業外，還是兩套帳的差異？");
    }
    if (last.ccc != null) {
      list.push("現金轉換週期 " + fmt(last.ccc, 1) + " 天（應收 " + fmt(last.dso, 1) + "、存貨 " + fmt(last.dio, 1) + "、應付 " + fmt(last.dpo, 1) + "）。最長的是哪一段，能不能先動它？");
      var extra = extraCash(last);
      if (extra != null) {
        list.push("若明年營收再增 20%、天數不變，營運資金大約還要 " + fmt(extra, 1) + "（" + data.unit + "）。這筆用現有現金、拉長應付，還是借款？");
      }
    }
    if (last.cash != null && last.debt != null) {
      list.push("現金 " + fmt(last.cash, 1) + "、借款 " + fmt(last.debt, 1) + "。一年內到期的有多少？利率固定還是浮動？");
    }
    if (last.capex != null) list.push("資本支出 " + fmt(last.capex, 1) + "。是替換舊機台，還是新制程？對應的訂單看得到嗎？");
    if (rows.length >= 2) {
      var prev = rows[rows.length - 2];
      var curr = rows[rows.length - 1];
      if (prev.revenue && curr.revenue) {
        var growth = (curr.revenue / prev.revenue - 1) * 100;
        var cashNote = prev.cash != null && curr.cash != null ? "現金從 " + fmt(prev.cash, 1) + " 到 " + fmt(curr.cash, 1) + "。" : "兩年的現金若都有填，可以對一下方向。";
        list.push("營收較前一年 " + fmt(growth, 1) + "%。" + cashNote + " 成長時現金有沒有一起走？");
      }
      if (prev.gm != null && curr.gm != null && curr.gm < prev.gm - 1) {
        list.push("毛利率從 " + fmt(prev.gm, 1) + "% 降到 " + fmt(curr.gm, 1) + "%。是殺價、產品變了，還是成本上來？");
      }
    }
    list.push("管理月報上的營收與毛利，和這份申報數字是不是同一套？若不是，差的那一塊一對一時要主動講。");
    list.push("前十大客戶與供應商：應收帳齡、逾期、票期會不會在淡季被縮短？");
    list.push("若只能改一個條件（天數、毛利、成長速度、資本支出），哪一個最能讓現金先穩住？");
    return list;
  }

  function reportText() {
    var rows = data.years.map(analyze);
    var title = (data.company || "我的公司") + " · 一對一診斷問題";
    var lines = [title, "單位：" + data.unit, "這些數字只存在這台裝置，本站不會上傳。", ""];
    rows.forEach(function (row) {
      lines.push("【" + (row.label || "未標年度") + "】");
      FIELDS.forEach(function (field) {
        lines.push(field.label + "：" + (row[field.key] == null ? "（未填）" : fmt(row[field.key], 1)));
      });
      lines.push("毛利率：" + fmt(row.gm, 1) + "%");
      lines.push("費用率：" + fmt(row.opexRatio, 1) + "%");
      lines.push("淨利率：" + fmt(row.nm, 1) + "%");
      lines.push("應收天數：" + fmt(row.dso, 1));
      lines.push("存貨天數：" + fmt(row.dio, 1));
      lines.push("應付天數：" + fmt(row.dpo, 1));
      lines.push("現金轉換週期：" + fmt(row.ccc, 1) + " 天");
      lines.push("");
    });
    lines.push("建議帶到課堂的問題");
    buildQuestions(rows).forEach(function (q, i) {
      lines.push(i + 1 + ". " + q);
    });
    return lines.join("\n");
  }

  function render() {
    var form = document.getElementById("years");
    form.innerHTML = data.years
      .map(function (year, index) {
        var inputs = FIELDS.map(function (field) {
          return (
            "<label>" +
            SN.esc(field.label) +
            '<input inputmode="decimal" autocomplete="off" data-year="' +
            index +
            '" data-key="' +
            field.key +
            '" value="' +
            SN.esc(year[field.key]) +
            '"></label>'
          );
        }).join("");
        return (
          '<section class="panel year-card"><label>年度<input data-year="' +
          index +
          '" data-key="label" value="' +
          SN.esc(year.label) +
          '" placeholder="例如 2024"></label><div class="fields">' +
          inputs +
          '</div><button type="button" class="ghost" data-remove="' +
          index +
          '"' +
          (data.years.length === 1 ? " disabled" : "") +
          ">刪除這一年</button></section>"
        );
      })
      .join("");
    var add = document.getElementById("add-year");
    if (add) add.disabled = data.years.length >= 4;
    document.getElementById("company").value = data.company;
    document.getElementById("unit").value = data.unit;
    form.querySelectorAll("input").forEach(function (input) {
      input.addEventListener("input", function () {
        var index = Number(input.getAttribute("data-year"));
        data.years[index][input.getAttribute("data-key")] = input.value;
        persist();
        renderReport();
      });
    });
    form.querySelectorAll("[data-remove]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (data.years.length === 1) return;
        data.years.splice(Number(btn.getAttribute("data-remove")), 1);
        persist();
        render();
      });
    });
    renderReport();
  }

  function renderReport() {
    var rows = data.years.map(analyze);
    var table = rows
      .map(function (row) {
        return (
          "<tr><td>" +
          SN.esc(row.label || "—") +
          "</td><td>" +
          fmt(row.gm, 1) +
          "%</td><td>" +
          fmt(row.nm, 1) +
          "%</td><td>" +
          fmt(row.dso, 1) +
          "</td><td>" +
          fmt(row.dio, 1) +
          "</td><td>" +
          fmt(row.dpo, 1) +
          "</td><td>" +
          fmt(row.ccc, 1) +
          "</td></tr>"
        );
      })
      .join("");
    var questions = buildQuestions(rows)
      .map(function (q, i) {
        return "<li>" + SN.esc(q) + "</li>";
      })
      .join("");
    var latest = null;
    for (var r = rows.length - 1; r >= 0; r--) {
      if (rows[r].revenue != null) latest = rows[r];
    }
    var diagram = "";
    if (latest) {
      var oper = latest.gross != null && latest.opex != null ? latest.gross - latest.opex : null;
      diagram = SNStereo.frame({
        profit:
          "<p>銷 營收 " + fmt(latest.revenue, 1) + "</p><p>毛 毛利 " + fmt(latest.gross, 1) + "</p><p>營 毛利減費用 " + fmt(oper, 1) + "</p><p>淨 淨利 " + fmt(latest.ni, 1) + "</p>",
        asset:
          "<p>現金 " + fmt(latest.cash, 1) + "</p><p>應收 " + fmt(latest.ar, 1) + "，" + fmt(latest.dso, 1) + " 天</p><p>存貨 " + fmt(latest.inv, 1) + "，" + fmt(latest.dio, 1) + " 天</p>",
        liability: "<p>應付 " + fmt(latest.ap, 1) + "，" + fmt(latest.dpo, 1) + " 天</p><p>借款 " + fmt(latest.debt, 1) + "</p>",
        equity: "<p>淨值這張表沒有要你填。</p>",
        ocf: "<p>現金流量沒有逐項填，現金轉換週期 " + fmt(latest.ccc, 1) + " 天。</p>",
        invest: "<p>資本支出 " + fmt(latest.capex, 1) + "</p>",
        finance: "<p>借款餘額看左邊的負債格。</p>"
      });
    }
    document.getElementById("report").innerHTML =
      "<h2>" +
      SN.esc(data.company || "我的公司") +
      "</h2><p>單位：" +
      SN.esc(data.unit) +
      "</p>" +
      (diagram ? "<p>最近一年照書上的財務立體模型擺。多年的比率仍在下面。</p>" + diagram : "") +
      '<div class="table-scroll"><table class="data"><tr><th>年度</th><th>毛利率</th><th>淨利率</th><th>應收天數</th><th>存貨天數</th><th>應付天數</th><th>現金轉換週期</th></tr>' +
      table +
      "</table></div><h3>帶到一對一的問題</h3><ol>" +
      questions +
      "</ol>";
    var filled = rows.some(function (row) {
      return row.revenue != null;
    });
    var practice = { done: filled, filled: filled };
    SNStore.setModule("diagnosis", { practice: practice });
  }

  function persist() {
    SNStore.saveDiagnosis(data);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!SNStore.storageWorks()) {
      document.getElementById("storage-warn").hidden = false;
    }
    render();
    document.getElementById("company").addEventListener("input", function (event) {
      data.company = event.target.value;
      persist();
      renderReport();
    });
    document.getElementById("unit").addEventListener("change", function (event) {
      data.unit = event.target.value;
      persist();
      renderReport();
    });
    document.getElementById("add-year").addEventListener("click", function () {
      if (data.years.length >= 4) return;
      data.years.push(blankYear(""));
      persist();
      render();
    });
    document.getElementById("copy-report").addEventListener("click", function () {
      var text = reportText();
      var status = document.getElementById("io-status");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () {
            status.textContent = "已複製。貼到備忘錄即可，沒有送到別處。";
          },
          function () {
            fallbackCopy(text, status);
          }
        );
      } else fallbackCopy(text, status);
    });
    document.getElementById("download-report").addEventListener("click", function () {
      var blob = new Blob([reportText()], { type: "text/plain;charset=utf-8" });
      var link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "diagnosis-local.txt";
      link.click();
      URL.revokeObjectURL(link.href);
      document.getElementById("io-status").textContent = "已下載到這台裝置，網站沒有收到這份檔案。";
    });
    document.getElementById("print-report").addEventListener("click", function () {
      window.print();
    });
    document.getElementById("clear-diagnosis").addEventListener("click", function () {
      if (!window.confirm("清除這台裝置上的診斷數字？清除後無法復原。")) return;
      SNStore.clearDiagnosis();
      data = fresh();
      document.getElementById("company").value = "";
      render();
      document.getElementById("io-status").textContent = "已清除這台裝置上的診斷數字。";
    });
  });

  function fallbackCopy(text, status) {
    var box = document.createElement("textarea");
    box.value = text;
    document.body.appendChild(box);
    box.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(box);
    status.textContent = ok ? "已複製。" : "這台瀏覽器沒有複製成功，請改用下載。";
  }
})();
