/* 教學用五年資金模型。不是課堂上的基業長青方程式。 */
(function (root) {
  function num(v, fallback) {
    var n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function project(input) {
    var rev0 = Math.max(0, num(input.revenue, 100));
    var g = num(input.growth, 0.12);
    var gm = num(input.grossMargin, 0.32);
    var opex = num(input.opexRatio, 0.2);
    var tax = num(input.taxRate, 0.2);
    var arDays = Math.max(0, num(input.arDays, 60));
    var invDays = Math.max(0, num(input.invDays, 80));
    var apDays = Math.max(0, num(input.apDays, 50));
    var capexRatio = Math.max(0, num(input.capexRatio, 0.05));
    var cash = num(input.cash, 15);
    var minCash = num(input.minCash, 8);
    var debt = Math.max(0, num(input.debt, 20));
    var rate = Math.max(0, num(input.interestRate, 0.04));
    var equity = num(input.equity, 80);
    var payout = Math.min(1, Math.max(0, num(input.payout, 0)));

    function yearShape(rev, interest) {
      var cogs = rev * (1 - gm);
      var ebt = rev * (gm - opex) - interest;
      var taxAmt = ebt > 0 ? ebt * tax : 0;
      var ni = ebt - taxAmt;
      var ar = rev * (arDays / 365);
      var inv = cogs * (invDays / 365);
      var ap = cogs * (apDays / 365);
      return { revenue: rev, cogs: cogs, interest: interest, ebt: ebt, ni: ni, ar: ar, inv: inv, ap: ap, nwc: ar + inv - ap };
    }

    var y0 = yearShape(rev0, debt * rate);
    y0.t = 0;
    y0.capex = null;
    y0.dNwc = null;
    y0.fcf = null;
    y0.borrow = 0;
    y0.cash = cash;
    y0.debt = debt;
    var years = [y0];
    var prevNwc = y0.nwc;
    var totalBorrow = 0;
    for (var t = 1; t <= 5; t++) {
      var rev = rev0 * Math.pow(1 + g, t);
      var interest = debt * rate;
      var row = yearShape(rev, interest);
      var dNwc = row.nwc - prevNwc;
      var capex = rev * capexRatio;
      var fcf = row.ni - dNwc - capex;
      var cashEnd = cash + fcf;
      var borrow = 0;
      if (cashEnd < minCash) {
        borrow = minCash - cashEnd;
        cashEnd = minCash;
      }
      debt += borrow;
      cash = cashEnd;
      totalBorrow += borrow;
      prevNwc = row.nwc;
      row.t = t;
      row.capex = capex;
      row.dNwc = dNwc;
      row.fcf = fcf;
      row.borrow = borrow;
      row.cash = cash;
      row.debt = debt;
      years.push(row);
    }

    var sgr = null;
    if (equity > 0) sgr = (y0.ni / equity) * (1 - payout);

    return {
      years: years,
      totalBorrow: totalBorrow,
      sgr: sgr,
      openingCashBelowMin: y0.cash < minCash,
      lossMaking: gm <= opex
    };
  }

  root.SNGrowth = { project: project };
})(typeof window !== "undefined" ? window : globalThis);
