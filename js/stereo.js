/* 書上財務立體模型的相對位置。各模組把內容填進同一張圖。 */
(function () {
  function zone(html) {
    return html || '<p class="st-empty">—</p>';
  }

  function frame(parts) {
    return (
      '<div class="stereo-scroll"><div class="stereo">' +
      '<aside class="st-mode"><p class="st-h">商業模式</p><p class="st-sub">如何賺錢的邏輯</p>' +
      "<p>低價，轉得快。高價要守得住，才變成非你不可。多角化是到處投資。專注本業、小池大魚，靠的是穩定持續的需求。</p>" +
      '<p class="st-arrow">↓ 轉，接到下面的資產翻桌率</p></aside>' +
      '<section class="st-profit"><p class="st-h">長期穩定獲利能力</p><p class="st-sub">損益表</p>' +
      '<ol class="st-pl"><li><i>銷</i><span>營收</span></li><li><i>毛</i><span>毛利</span></li><li><i>營</i><span>營業利益</span></li><li><i>淨</i><span>淨利</span><em>預估觀念</em></li></ol>' +
      zone(parts.profit) +
      '<p class="st-arrow">淨，同時流向左邊的現，和右邊的財務結構。</p></section>' +
      '<aside class="st-cf"><p class="st-h">真假立判 生死存亡</p><p class="st-sub">現金流量表</p>' +
      '<div class="st-oval">OCF</div>' +
      zone(parts.ocf) +
      '<p class="st-mini">投資</p>' +
      zone(parts.invest) +
      '<p class="st-mini">籌資</p>' +
      zone(parts.finance) +
      "</aside>" +
      '<section class="st-bs"><div class="st-asset"><p class="st-h"><i class="st-now">現</i>資產</p>' +
      zone(parts.asset) +
      '<div class="st-oval">資產翻桌率</div><p class="st-cap">現金為王</p></div>' +
      '<div class="st-struct"><div class="st-liab"><p class="st-h">負債</p>' +
      zone(parts.liability) +
      '</div><div class="st-bridge"><span class="st-oval">結構會回頭影響毛、營</span></div><div class="st-eq"><p class="st-h">權益</p>' +
      zone(parts.equity) +
      '</div><div class="st-oval">股東報酬（RoE）</div><p class="st-cap">財務結構</p></div></section>' +
      "</div></div>"
    );
  }

  window.SNStereo = { frame: frame };
})();
