/* 每一句旁邊的播放鈕。語音是預錄的 MP3，不用瀏覽器語音合成。 */
(function () {
  var LEAF = "p, li, h1, h2, h3, h4, summary, .explain, .okbox, .warn, .kicker, .scoreline, button.choice";
  var RATE_KEY = "snceo-audio-rate";
  var manifest = {};
  var manifestReady = false;
  var currentRate = 1;
  var currentBtn = null;
  var queue = [];
  var enhancing = false;
  var hashCache = {};
  var player = new Audio();
  player.preload = "none";
  player.setAttribute("playsinline", "");
  player.preservesPitch = true;
  try {
    player.webkitPreservesPitch = true;
  } catch (e) {
    /* 舊版瀏覽器沒有這個屬性 */
  }

  function splitSentences(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    var parts = clean.split(/(?<=[。！？])/);
    var out = [];
    parts.forEach(function (part) {
      var sentence = part.trim();
      if (sentence && /[\u4e00-\u9fff]/.test(sentence)) out.push(sentence);
    });
    return out;
  }

  function hashOf(text) {
    if (hashCache[text]) return Promise.resolve(hashCache[text]);
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest("SHA-256", data).then(function (buf) {
      var hex = Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return b.toString(16).padStart(2, "0");
      }).join("").slice(0, 20);
      hashCache[text] = hex;
      return hex;
    });
  }

  function applyRate() {
    player.playbackRate = currentRate;
    player.preservesPitch = true;
    try {
      player.webkitPreservesPitch = true;
    } catch (e) {
      /* ignore */
    }
    document.querySelectorAll("#audio-bar [data-rate]").forEach(function (btn) {
      btn.classList.toggle("is-on", Number(btn.getAttribute("data-rate")) === currentRate);
    });
  }

  function setRate(rate, persist) {
    var n = Number(rate);
    if (!isFinite(n) || n <= 0) n = 1;
    currentRate = n;
    applyRate();
    if (persist) {
      try {
        localStorage.setItem(RATE_KEY, String(n));
      } catch (e) {
        /* 私密瀏覽可能不能存 */
      }
    }
  }

  function clearPlaying() {
    if (currentBtn) currentBtn.classList.remove("is-playing");
    currentBtn = null;
  }

  function stop() {
    queue = [];
    player.pause();
    try {
      player.currentTime = 0;
    } catch (e) {
      /* 還沒載入時不能歸零 */
    }
    clearPlaying();
    document.querySelectorAll(".play-all.is-on").forEach(function (btn) {
      btn.classList.remove("is-on");
    });
  }

  function playSentence(sentence, btn, keepQueue) {
    if (!keepQueue) {
      queue = [];
      document.querySelectorAll(".play-all.is-on").forEach(function (item) {
        item.classList.remove("is-on");
      });
    }
    hashOf(sentence).then(function (id) {
      if (manifestReady && !manifest[id]) return;
      clearPlaying();
      currentBtn = btn;
      btn.classList.add("is-playing");
      player.src = "audio/clips/" + id + ".mp3";
      applyRate();
      var started = player.play();
      if (started && started.catch) {
        started.catch(function () {
          btn.classList.remove("is-playing");
          if (currentBtn === btn) currentBtn = null;
        });
      }
    });
  }

  player.addEventListener("play", applyRate);
  player.addEventListener("ended", function () {
    clearPlaying();
    if (!queue.length) {
      document.querySelectorAll(".play-all.is-on").forEach(function (btn) {
        btn.classList.remove("is-on");
      });
      return;
    }
    var next = queue.shift();
    playSentence(next.sentence, next.btn, true);
  });

  function makeButton(sentence) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "speak-btn";
    btn.setAttribute("aria-label", "播放這一句");
    btn.innerHTML = '<span aria-hidden="true">🔊</span>';
    btn._sentence = sentence;
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (currentBtn === btn && !player.paused) {
        stop();
        return;
      }
      playSentence(sentence, btn, false);
    });
    hashOf(sentence).then(function (id) {
      btn.dataset.hash = id;
      if (manifestReady && !manifest[id]) btn.hidden = true;
    });
    return btn;
  }

  function teachingText(el) {
    var clone = el.cloneNode(true);
    clone.querySelectorAll(".speak-btn, .play-all, .no-speak").forEach(function (node) {
      node.remove();
    });
    return (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim();
  }

  function textNodesIn(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (node.parentElement && node.parentElement.closest(".speak-btn, .play-all, .no-speak")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    var node = walker.nextNode();
    while (node) {
      nodes.push(node);
      node = walker.nextNode();
    }
    return nodes;
  }

  function enhanceChoice(el, clean) {
    if (el.getAttribute("data-spoken-text") === clean && el.closest(".choice-row")) return;
    var sentences = splitSentences(clean);
    var row = el.parentElement && el.parentElement.classList.contains("choice-row") ? el.parentElement : null;
    if (!row) {
      row = document.createElement("div");
      row.className = "choice-row";
      el.parentNode.insertBefore(row, el);
      row.appendChild(el);
    }
    row.querySelectorAll(".speak-btn").forEach(function (btn) {
      btn.remove();
    });
    sentences.forEach(function (sentence) {
      row.appendChild(makeButton(sentence));
    });
    el.setAttribute("data-spoken-text", clean);
  }

  function enhanceBlock(el) {
    if (el.closest(".no-speak")) return;
    if (el.closest("table")) return;
    if (el.querySelector(LEAF)) return;
    var clean = teachingText(el);
    if (!clean || !/[\u4e00-\u9fff]/.test(clean)) return;
    if (el.matches("button.choice")) {
      enhanceChoice(el, clean);
      return;
    }
    if (el.getAttribute("data-spoken-text") === clean) return;
    el.querySelectorAll(".speak-btn").forEach(function (btn) {
      btn.remove();
    });
    el.querySelectorAll(".sentence").forEach(function (span) {
      span.replaceWith(document.createTextNode(span.textContent));
    });
    var sentences = splitSentences(clean);
    if (!sentences.length) return;
    var pending = "";
    var index = 0;
    var nodes = textNodesIn(el);
    var guard = 0;
    while (index < nodes.length && guard < 500) {
      guard += 1;
      var textNode = nodes[index];
      if (!textNode.parentNode) {
        index += 1;
        continue;
      }
      var text = textNode.nodeValue;
      var cut = -1;
      for (var c = 0; c < text.length; c++) {
        pending += text.charAt(c);
        var ch = text.charAt(c);
        if (ch === "。" || ch === "！" || ch === "？") {
          cut = c;
          break;
        }
      }
      if (cut === -1) {
        index += 1;
        continue;
      }
      var sentence = pending.replace(/\s+/g, " ").trim();
      pending = "";
      var before = text.slice(0, cut + 1);
      var after = text.slice(cut + 1);
      textNode.nodeValue = before;
      var btn = sentence && /[\u4e00-\u9fff]/.test(sentence) ? makeButton(sentence) : null;
      if (after) {
        var rest = document.createTextNode(after);
        textNode.parentNode.insertBefore(rest, textNode.nextSibling);
        if (btn) textNode.parentNode.insertBefore(btn, rest);
        nodes.splice(index + 1, 0, rest);
        index += 1;
      } else if (btn) {
        textNode.parentNode.insertBefore(btn, textNode.nextSibling);
        index += 1;
      } else {
        index += 1;
      }
    }
    var tail = pending.replace(/\s+/g, " ").trim();
    if (tail && /[\u4e00-\u9fff]/.test(tail)) {
      var host = nodes.length ? nodes[nodes.length - 1] : null;
      var anchor = host && host.parentNode ? host : el.lastChild;
      var tailBtn = makeButton(tail);
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(tailBtn, anchor.nextSibling);
      else el.appendChild(tailBtn);
    }
    el.setAttribute("data-spoken-text", clean);
  }

  function sectionButtons(section) {
    return Array.prototype.filter.call(section.querySelectorAll(".speak-btn"), function (btn) {
      return !btn.hidden && btn._sentence && !btn.closest(".no-speak");
    });
  }

  function ensurePlayAll(section) {
    if (!section || section.classList.contains("no-speak")) return;
    if (section.closest && section.closest(".no-speak")) return;
    if (!sectionButtons(section).length) return;
    if (section.querySelector(":scope > .play-all")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ghost play-all";
    btn.textContent = "連續播放";
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (btn.classList.contains("is-on")) {
        stop();
        return;
      }
      var buttons = sectionButtons(section);
      if (!buttons.length) return;
      stop();
      btn.classList.add("is-on");
      queue = buttons.slice(1).map(function (item) {
        return { sentence: item._sentence, btn: item };
      });
      playSentence(buttons[0]._sentence, buttons[0], true);
    });
    section.insertBefore(btn, section.firstChild);
  }

  function enhance(root) {
    if (enhancing) return;
    enhancing = true;
    try {
      var scope = root && root.querySelectorAll ? root : document.body;
      scope.querySelectorAll(LEAF).forEach(enhanceBlock);
      scope.querySelectorAll(".panel, a.mod, article").forEach(ensurePlayAll);
    } finally {
      enhancing = false;
    }
  }

  function collect(root) {
    var scope = root && root.querySelectorAll ? root : document.body;
    var seen = {};
    var list = [];
    scope.querySelectorAll(LEAF).forEach(function (el) {
      if (el.closest(".no-speak") || el.closest("table") || el.querySelector(LEAF)) return;
      splitSentences(teachingText(el)).forEach(function (sentence) {
        if (!seen[sentence]) {
          seen[sentence] = true;
          list.push(sentence);
        }
      });
    });
    return list;
  }

  function mountBar() {
    if (document.getElementById("audio-bar")) return;
    var bar = document.createElement("div");
    bar.id = "audio-bar";
    bar.className = "audio-bar no-speak";
    bar.innerHTML =
      "<span>語速</span>" +
      '<button type="button" data-rate="0.7">0.7</button>' +
      '<button type="button" data-rate="0.85">0.85</button>' +
      '<button type="button" data-rate="1">1X</button>';
    var top = document.getElementById("topbar");
    if (top && top.parentNode) top.parentNode.insertBefore(bar, top.nextSibling);
    else document.body.insertBefore(bar, document.body.firstChild);
    var saved = "1";
    try {
      saved = localStorage.getItem(RATE_KEY) || "1";
    } catch (e) {
      saved = "1";
    }
    setRate(saved, false);
    bar.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-rate]");
      if (!btn) return;
      setRate(btn.getAttribute("data-rate"), true);
    });
  }

  function hideMissing() {
    document.querySelectorAll(".speak-btn").forEach(function (btn) {
      if (btn.dataset.hash && !manifest[btn.dataset.hash]) btn.hidden = true;
    });
  }

  function boot() {
    player.setAttribute("hidden", "");
    document.body.appendChild(player);
    mountBar();
    enhance(document.body);
    var observer = new MutationObserver(function () {
      if (enhancing) return;
      enhance(document.body);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    fetch("audio/manifest.json", { cache: "no-store" })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        manifestReady = true;
        (data && data.files ? data.files : []).forEach(function (name) {
          manifest[name.replace(/\.mp3$/, "")] = true;
        });
        hideMissing();
      })
      .catch(function () {
        manifestReady = true;
      });
  }

  document.addEventListener("DOMContentLoaded", boot);
  window.SNAudio = { split: splitSentences, collect: collect, enhance: enhance, stop: stop };
})();
