/* 海底尋寶與地心引力共用的公開財報數字。比率在頁面上用這些原值重算。 */
(function (root) {
  var companies = [
    {
      id: "costco",
      name: "Costco（好市多）",
      industry: "會員制倉儲量販",
      periodLabel: "會計年度截至 2026-08-30",
      currencyNote: "百萬美元。SEC 原值為美元，以下皆可整除 1,000,000。",
      sourceUnit: "百萬美元",
      divisor: 1,
      lines: {
        revenue: 303154,
        cogs: 264279,
        operatingIncome: 11685,
        netIncome: 9226,
        cash: 20207,
        receivables: 3959,
        inventory: 19324,
        payables: 22591,
        assets: 89045,
        liabilities: 53242,
        operatingCashFlow: 15817,
        capex: 6435
      },
      lineLabels: {
        revenue: "Revenue from contract with customer（此年度與總收入科目同額，含會員費）",
        cogs: "Cost of goods and services sold",
        operatingIncome: "Operating income",
        netIncome: "Net income",
        cash: "Cash and cash equivalents",
        receivables: "Receivables, net — current",
        inventory: "Inventory",
        payables: "Accounts payable",
        assets: "Assets",
        liabilities: "Liabilities",
        operatingCashFlow: "Net cash provided by operating activities",
        capex: "Payments to acquire property, plant and equipment"
      },
      cashLabel: "現金占總資產",
      clueKeys: ["gm", "om", "dio", "dso", "dpo", "cash"],
      choices: ["costco", "walmart", "pcsc", "apple"],
      source: {
        title: "Costco Wholesale Corporation Form 10-K",
        detail: "美國 SEC XBRL company facts，表單 10-K，申報日 2026-10-07。CIK 0000909832。",
        url: "https://www.sec.gov/edgar/browse/?CIK=909832&owner=exclude"
      },
      explain:
        "毛利率只有一成多，是薄利多銷的量販結構。應收短到幾乎可以忽略，存貨不到一個月，應付稍長，現金轉換接近打平。現金占資產兩成以上。好市多的收入含會員費，所以這裡的毛利率會比純商品毛利率高一點；本卡沒有另拆會員費金額。統一超的合併毛利率大約三成四，沃爾瑪大約兩成五，蘋果接近五成，都對不上這一成多。"
    },
    {
      id: "walmart",
      name: "Walmart（沃爾瑪）",
      industry: "大型綜合零售",
      periodLabel: "會計年度截至 2026-01-31",
      currencyNote: "百萬美元。SEC 原值為美元，以下皆可整除 1,000,000。",
      sourceUnit: "百萬美元",
      divisor: 1,
      lines: {
        revenue: 713163,
        cogs: 535395,
        operatingIncome: 29825,
        netIncome: 21893,
        cash: 10727,
        receivables: 11172,
        inventory: 58851,
        payables: 63061,
        assets: 284668,
        liabilities: 178781,
        equity: 105887,
        operatingCashFlow: 41565,
        capex: 26642
      },
      lineLabels: {
        revenue: "Revenues（總收入，不是淨銷售）",
        cogs: "Cost of revenue",
        operatingIncome: "Operating income",
        netIncome: "Net income",
        cash: "Cash and cash equivalents",
        receivables: "Receivables, net — current（含非純交易應收）",
        inventory: "Inventory",
        payables: "Accounts payable",
        assets: "Assets",
        equity: "Stockholders' equity including noncontrolling interest",
        operatingCashFlow: "Net cash provided by operating activities",
        capex: "Payments to acquire property, plant and equipment"
      },
      liabilitiesDerived:
        "負債總額以資產 284,668 減含非控制權益之權益 105,887 得到 178,781。另有可贖回非控制權益 293，不在上述權益裡；若再扣掉，負債比大約少 0.1 個百分點。",
      cashLabel: "現金占總資產",
      clueKeys: ["gm", "om", "dio", "dso", "dpo", "cash"],
      choices: ["walmart", "costco", "pcsc", "delta"],
      source: {
        title: "Walmart Inc. Form 10-K",
        detail: "美國 SEC XBRL company facts，表單 10-K，申報日 2026-03-13。CIK 0000104169。",
        url: "https://www.sec.gov/edgar/browse/?CIK=104169&owner=exclude"
      },
      explain:
        "毛利率約 25%，比倉儲會員店高，比統一超的合併毛利率低。存貨約 40 天，應付差不多蓋住存貨，應收很短。現金只占資產不到 4%，資產主要在門市與庫存。營業利益率約 4%，和便利商店一樣薄，可是毛利率對不上統一超。若改用淨銷售 706,413 當分母、成本仍用 535,395，毛利率約 24.2%，產業判斷不變。應收款不全是一般賒銷。"
    },
    {
      id: "pcsc",
      name: "統一超商",
      industry: "便利商店與相關零售、物流",
      periodLabel: "民國 113 年度（2024-01-01 至 2024-12-31）",
      currencyNote: "合併財報原值為新台幣千元。",
      sourceUnit: "新台幣千元",
      divisor: 1000,
      lines: {
        revenue: 337932397,
        cogs: 222504647,
        grossProfit: 115427750,
        operatingIncome: 13972735,
        cash: 51267712,
        receivables: 7577551,
        inventory: 23631957,
        payables: 35178654,
        assets: 269782277,
        liabilities: 217761619,
        interestBearing: 23481048
      },
      lineLabels: {
        revenue: "營業收入",
        cogs: "營業成本",
        grossProfit: "營業毛利",
        operatingIncome: "營業利益",
        cash: "現金及約當現金",
        receivables: "應收帳款淨額",
        inventory: "存貨",
        payables: "應付票據 1,047,100＋應付帳款 30,180,289＋應付帳款－關係人 3,951,265",
        assets: "資產總計",
        liabilities: "負債總計",
        interestBearing: "短期借款 6,492,532＋應付短期票券 2,098,141＋一年內到期長期負債 160,863＋長期借款 14,729,512"
      },
      ibNote: "上面四個有息科目合計／資產總計。租賃負債另外很大，沒有算進有息借款。",
      cashLabel: "現金占總資產",
      clueKeys: ["gm", "om", "dio", "dpo", "ccc", "debt", "ib"],
      choices: ["pcsc", "costco", "walmart", "tsmc"],
      source: {
        title: "統一超商股份有限公司及子公司合併財務報告",
        detail: "民國 114 年度及 113 年度合併財務報告中的 113 年度欄。應收、存貨、現金、資產、負債與損益取自該報告；應付為票據、帳款與關係人帳款三項合計。",
        url: "https://ir.7-11.com.tw/taiwan/2912/financial/17/CH/20260226173017-4.pdf"
      },
      explain:
        "合併毛利率約 34%，營業利益率只剩約 4%。便利商店、餐飲與物流疊在一起，毛利比量販高，費用也高。應收約 8 天、存貨約 39 天、應付約 58 天，現金轉換週期是負的。負債比約 81% 看起來很重，但有息借款只占資產約 8.7%。同一份報表的租賃負債（流動 15,340,071 千元、非流動 80,316,561 千元）約占資產三成五，是門市租約進表（IFRS 16），不是同一筆銀行借款。好市多毛利只有一成多，台積電的營業利益率是四成多。"
    },
    {
      id: "apple",
      name: "Apple（蘋果）",
      industry: "品牌消費電子與服務",
      periodLabel: "會計年度截至 2026-09-26",
      currencyNote: "百萬美元。SEC 原值為美元，以下皆可整除 1,000,000。",
      sourceUnit: "百萬美元",
      divisor: 1,
      lines: {
        revenue: 478834,
        cogs: 245232,
        grossProfit: 233602,
        operatingIncome: 158063,
        netIncome: 132175,
        cash: 36305,
        marketable: 100630,
        receivables: 43817,
        inventory: 14541,
        payables: 82252,
        assets: 404548,
        liabilities: 292455,
        operatingCashFlow: 145097,
        capex: 9041
      },
      prev: { periodLabel: "截至 2025-09-27", revenue: 416161, netIncome: 112010, operatingCashFlow: 111482 },
      lineLabels: {
        revenue: "Net sales（Revenue from contract with customer）",
        cogs: "Cost of sales",
        grossProfit: "Gross margin（財報科目，與收入減成本相符：478,834－245,232＝233,602）",
        operatingIncome: "Operating income",
        netIncome: "Net income",
        cash: "Cash and cash equivalents",
        marketable: "Marketable securities，流動 20,417＋非流動 80,213",
        receivables: "Accounts receivable, net",
        inventory: "Inventories",
        payables: "Accounts payable",
        assets: "Total assets",
        liabilities: "Total liabilities",
        operatingCashFlow: "Cash generated by operating activities",
        capex: "Payments for acquisition of property, plant and equipment"
      },
      cashLabel: "現金占總資產",
      clueKeys: ["gm", "om", "dio", "dpo", "cash", "cashsec"],
      choices: ["apple", "nvidia", "tsmc", "costco"],
      source: {
        title: "Apple Inc. Form 10-K",
        detail: "美國 SEC XBRL company facts，表單 10-K，申報日 2026-11-03。CIK 0000320193。資產 404,548＝負債 292,455＋權益 112,093。",
        url: "https://www.sec.gov/edgar/browse/?CIK=320193&owner=exclude"
      },
      explain:
        "毛利率接近五成，存貨卻只有約 22 天，應付超過 120 天。品牌與供應鏈地位讓貨轉得快，還能晚一點付錢。帳上現金本身只占資產約 9%，加上有價證券大約三分之一。負債比高，不能直接讀成周轉失靈，因為裡面有大筆應付，也有資本結構的影響。台積電毛利更高一些、存貨天數更長；輝達毛利更高、存貨天數也更長；好市多毛利只有一成多。"
    },
    {
      id: "nvidia",
      name: "NVIDIA（輝達）",
      industry: "繪圖與加速運算晶片",
      periodLabel: "會計年度截至 2026-01-25",
      currencyNote: "百萬美元。SEC 原值為美元，以下皆可整除 1,000,000。",
      sourceUnit: "百萬美元",
      divisor: 1,
      lines: {
        revenue: 215938,
        cogs: 62475,
        grossProfit: 153463,
        operatingIncome: 130387,
        netIncome: 120067,
        cash: 10605,
        receivables: 38466,
        inventory: 21403,
        payables: 9812,
        assets: 206803,
        liabilities: 49510,
        securities: 39520,
        operatingCashFlow: 102718
      },
      prev: { periodLabel: "截至 2025-01-26", revenue: 130497, netIncome: 72880, operatingCashFlow: 64089 },
      lineLabels: {
        revenue: "Revenue",
        cogs: "Cost of revenue",
        grossProfit: "Gross profit（215,938－62,475＝153,463）",
        operatingIncome: "Operating income",
        netIncome: "Net income",
        cash: "Cash and cash equivalents",
        receivables: "Accounts receivable, net",
        inventory: "Inventories",
        payables: "Accounts payable",
        assets: "Total assets",
        liabilities: "Total liabilities",
        securities: "Available-for-sale debt securities（不是現金科目）",
        operatingCashFlow: "Net cash provided by operating activities"
      },
      cashLabel: "現金占總資產",
      clueKeys: ["gm", "om", "dio", "dso", "debt", "cash"],
      choices: ["nvidia", "tsmc", "apple", "jpm"],
      source: {
        title: "NVIDIA Corporation Form 10-K",
        detail: "美國 SEC XBRL company facts，表單 10-K，申報日 2026-02-25。CIK 0001045810。資產 206,803＝負債 49,510＋權益 157,293。近期 10-K 的資本支出標籤沒有對到本年度，本卡不列資本支出。",
        url: "https://www.sec.gov/edgar/browse/?CIK=1045810&owner=exclude"
      },
      explain:
        "毛利率約七成、營業利益率約六成，是這組裡最陡的獲利。應收約 65 天、存貨約 125 天，成長時資金會卡在出貨與備料，不是零庫存。負債比約 24%。現金科目只占資產約 5%；另外有備供出售債務證券 39,520，不要把現金科目當成全部可動用的錢。台積電毛利約 56%、營業利益率約 46%，高，但還沒到七成毛利。銀行不會有這種存貨天數。"
    },
    {
      id: "tsmc",
      name: "台積電",
      industry: "晶圓代工",
      periodLabel: "民國 113 年度（2024-01-01 至 2024-12-31）",
      currencyNote: "合併財報原值為新台幣千元。",
      sourceUnit: "新台幣千元",
      divisor: 1000,
      lines: {
        revenue: 2894307699,
        cogs: 1269954135,
        grossProfit: 1624353564,
        operatingIncome: 1322053050,
        netIncome: 1172431759,
        cash: 2127627043,
        receivables: 272087708,
        inventory: 287868810,
        payables: 74226559,
        assets: 6691938000,
        liabilities: 2368362135,
        operatingCashFlow: 1826177000,
        capex: 956007000
      },
      prev: { periodLabel: "2023 年度", revenue: 2161735841, netIncome: 837767517, operatingCashFlow: 1241967000 },
      lineLabels: {
        revenue: "Net revenue 營業收入",
        cogs: "Cost of revenue",
        grossProfit: "Gross profit",
        operatingIncome: "Income from operations",
        netIncome: "Net income",
        cash: "Cash and cash equivalents",
        receivables: "Notes and accounts receivable, net 270,683,235＋應收關係人 1,404,473",
        inventory: "Inventories",
        payables: "Accounts payable 72,800,558＋應付關係人 1,426,001。不含應付工程設備款 192,635,173",
        assets: "Total assets",
        liabilities: "Total liabilities",
        operatingCashFlow: "Net cash generated by operating activities（年報摘要，百萬元 1,826,177，換算為千元）",
        capex: "Acquisitions of property, plant and equipment（年報摘要，百萬元 956,007，換算為千元）"
      },
      cashLabel: "現金占總資產",
      clueKeys: ["gm", "om", "dio", "dso", "debt", "cash"],
      choices: ["tsmc", "nvidia", "apple", "pcsc"],
      source: {
        title: "台積電 2024 年度合併財務報表與年報營業概況",
        detail: "資產負債與損益取自 2024 年 12 月 31 日合併財務報表（英文，經會計師查核）。營業現金流與購置不動產廠房設備取自 2024 年報 Business Overview 的合併現金流量摘要，並與財報的稅前淨利 1,405,839 百萬元對得起來。",
        url: "https://investor.tsmc.com/sites/ir/financial-report/2024/TSMC%202024Q4%20Consolidated%20Financial%20Statements_E.pdf"
      },
      sourceExtra: {
        title: "2024 Business Overview 現金流量摘要",
        url: "https://investor.cld.tsmc.com/sites/ir/annual-report/2024/2024-Business%20Overview.pdf"
      },
      explain:
        "毛利率約 56%、營業利益率約 46%。這是重資本的製造業，卻有很強的定價權。存貨約 83 天，比組裝品牌長，因為有在製品與原物料。進貨應付大約 21 天；應付工程設備款是資本支出，若算進應付天數會失真，本卡沒有算進去。現金占資產約 32%，負債比約 35%。輝達的毛利更高、存貨天數更長；蘋果存貨只有二十天上下；統一超的營業利益率只剩約 4%。"
    },
    {
      id: "delta",
      name: "達美航空（Delta Air Lines）",
      industry: "航空客運",
      periodLabel: "2025-01-01 至 2025-12-31",
      currencyNote: "百萬美元。SEC 原值為美元，以下皆可整除 1,000,000。",
      sourceUnit: "百萬美元",
      divisor: 1,
      showGross: false,
      lines: {
        revenue: 63364,
        operatingIncome: 5822,
        netIncome: 5005,
        cash: 4310,
        receivables: 2850,
        inventory: 1601,
        assets: 81317,
        liabilities: 60464,
        equity: 20853,
        ppe: 39743,
        operatingCashFlow: 8342
      },
      lineLabels: {
        revenue: "Revenue",
        operatingIncome: "Operating income",
        netIncome: "Net income",
        cash: "Cash and cash equivalents",
        receivables: "Receivables, net — current",
        inventory: "Airline related inventory, net（本卡不拿它算存貨天數，因為沒有對得起來的營業成本科目）",
        assets: "Assets",
        equity: "Stockholders' equity",
        ppe: "Property, plant and equipment and finance lease right-of-use asset, net",
        operatingCashFlow: "Net cash provided by operating activities"
      },
      liabilitiesDerived:
        "負債總額以資產 81,317 減股東權益 20,853 得到 60,464。Liabilities and stockholders' equity 等於資產總額。這份近期 XBRL 沒有單獨的負債總額標籤，也沒有需要另扣的非控制權益餘額。",
      ppeNote: "不動產、廠房、設備與融資租賃使用權資產淨額／資產總額。",
      cashLabel: "現金占總資產",
      clueKeys: ["om", "nm", "ppe", "debt", "cash", "dso"],
      choices: ["delta", "jpm", "walmart", "tsmc"],
      source: {
        title: "Delta Air Lines, Inc. Form 10-K",
        detail: "美國 SEC XBRL company facts，表單 10-K，申報日 2026-02-11。CIK 0000027904。沒有抓到與收入同一套、可核對的營業成本總額，所以不列毛利率與存貨天數。",
        url: "https://www.sec.gov/edgar/browse/?CIK=27904&owner=exclude"
      },
      explain:
        "這張卡沒有商品毛利率。營業利益率約 9%、淨利率約 8%。顯眼的是設備與融資租賃使用權資產將近資產的一半，負債比約 74%，現金只占約 5%。應收約 16 天，機票多半先收款。航機相關存貨 1,601 只占資產約 2%，不是零售庫存，所以沒有拿來算存貨天數。銀行的負債比更高，但資產不是飛機；沃爾瑪看得到清楚的存貨天數；台積電的營業利益率高很多。"
    },
    {
      id: "jpm",
      name: "摩根大通（JPMorgan Chase）",
      industry: "商業銀行與綜合金融",
      periodLabel: "2025-01-01 至 2025-12-31",
      currencyNote: "百萬美元。SEC 原值為美元，以下皆可整除 1,000,000。",
      sourceUnit: "百萬美元",
      divisor: 1,
      showGross: false,
      lines: {
        revenue: 182447,
        netIncome: 57048,
        netInterest: 95443,
        cash: 21742,
        deposits: 2559320,
        assets: 4424900,
        liabilities: 4062462,
        equity: 362438
      },
      lineLabels: {
        revenue: "Total net revenue",
        netIncome: "Net income",
        netInterest: "Net interest income",
        cash: "Cash and due from banks",
        deposits: "Deposits",
        assets: "Total assets",
        liabilities: "Total liabilities",
        equity: "Total stockholders' equity"
      },
      cashLabel: "現金及存放同業占資產",
      cashNote: "Cash and due from banks／資產總額。銀行的現金科目不能跟製造業的保險庫存現金直接比。",
      clueKeys: ["nm", "nii", "debt", "deposits", "equity", "cash"],
      choices: ["jpm", "delta", "apple", "costco"],
      source: {
        title: "JPMorgan Chase & Co. Form 10-K",
        detail: "美國 SEC XBRL company facts，表單 10-K，申報日 2026-02-13。CIK 0000019617。資產 4,424,900＝負債 4,062,462＋權益 362,438。銀行的營業現金流分類與一般產業不同，本站不用它判斷「現金流是否跟上淨利」。",
        url: "https://www.sec.gov/edgar/browse/?CIK=19617&owner=exclude"
      },
      explain:
        "沒有存貨天數，因為銀行的資產是放款與證券，不是貨架。負債比約 92%，權益只占約 8%，存款就占了資產約 58%。別人的存款記在負債，再拿去運用，這是銀行的資金結構，不是製造廠快倒的那種高負債。稅後淨利除以總收入約 31%，看起來像高毛利，不能跟商品毛利率比。現金及存放同業只占資產約 0.5%。航空公司的重資產是飛機；蘋果與好市多都看得到存貨或應付的營運節奏。"
    }
  ];

  function pct(ratio) {
    return (Math.round(ratio * 1000) / 10).toFixed(1) + "%";
  }
  function days(n) {
    return (Math.round(n * 10) / 10).toFixed(1) + " 天";
  }

  function ratioMap(c) {
    var L = c.lines;
    var map = {};
    if (L.revenue && L.cogs != null && c.showGross !== false) {
      map.gm = {
        label: "毛利率",
        text: pct((L.revenue - L.cogs) / L.revenue),
        note: "（收入－營業成本）／收入"
      };
      map.dio = {
        label: "存貨天數",
        text: days((L.inventory / L.cogs) * 365),
        note: "存貨／營業成本 × 365"
      };
      map.dpo = {
        label: "應付天數",
        text: days((L.payables / L.cogs) * 365),
        note: "進貨相關應付／營業成本 × 365"
      };
    }
    if (L.revenue && L.operatingIncome != null) {
      map.om = { label: "營業利益率", text: pct(L.operatingIncome / L.revenue), note: "營業利益／收入" };
    }
    if (L.revenue && L.netIncome != null) {
      map.nm = {
        label: "稅後淨利／收入",
        text: pct(L.netIncome / L.revenue),
        note: "不是商品毛利率。金融業尤其不能直接比。"
      };
    }
    if (L.revenue && L.receivables != null) {
      map.dso = {
        label: "應收天數",
        text: days((L.receivables / L.revenue) * 365),
        note: "應收款／收入 × 365"
      };
    }
    if (L.assets && L.cash != null) {
      map.cash = {
        label: c.cashLabel || "現金占總資產",
        text: pct(L.cash / L.assets),
        note: c.cashNote || "現金及約當現金／資產總額"
      };
    }
    if (L.assets && L.liabilities != null) {
      map.debt = {
        label: "負債比",
        text: pct(L.liabilities / L.assets),
        note: c.liabilitiesDerived || "負債總額／資產總額"
      };
    }
    if (map.dso && map.dio && map.dpo) {
      var ccc = (L.receivables / L.revenue) * 365 + (L.inventory / L.cogs) * 365 - (L.payables / L.cogs) * 365;
      map.ccc = { label: "現金轉換週期", text: days(ccc), note: "應收天數＋存貨天數－應付天數" };
    }
    if (L.assets && L.marketable != null && L.cash != null) {
      map.cashsec = {
        label: "現金加有價證券占資產",
        text: pct((L.cash + L.marketable) / L.assets),
        note: "現金及約當現金＋流動與非流動有價證券"
      };
    }
    if (L.assets && L.ppe != null) {
      map.ppe = {
        label: "設備與使用權資產占資產",
        text: pct(L.ppe / L.assets),
        note: c.ppeNote || ""
      };
    }
    if (L.assets && L.deposits != null) {
      map.deposits = { label: "存款占資產", text: pct(L.deposits / L.assets), note: "存款／資產總額" };
    }
    if (L.assets && L.equity != null) {
      map.equity = { label: "權益占資產", text: pct(L.equity / L.assets), note: "權益／資產總額" };
    }
    if (L.revenue && L.netInterest != null) {
      map.nii = { label: "淨利息收入／總收入", text: pct(L.netInterest / L.revenue), note: "淨利息收入／總收入" };
    }
    if (L.assets && L.interestBearing != null) {
      map.ib = {
        label: "有息借款占資產",
        text: pct(L.interestBearing / L.assets),
        note: c.ibNote || "有息借款／資產總額"
      };
    }
    return map;
  }

  function cluesFor(c) {
    var map = ratioMap(c);
    return c.clueKeys.map(function (key) {
      var row = map[key];
      return { key: key, label: row.label, text: row.text, note: row.note };
    });
  }

  function byId(id) {
    for (var i = 0; i < companies.length; i++) if (companies[i].id === id) return companies[i];
    return null;
  }

  root.SNCompanies = {
    list: companies,
    byId: byId,
    cluesFor: cluesFor,
    ratioMap: ratioMap,
    pct: pct
  };
})(window);
