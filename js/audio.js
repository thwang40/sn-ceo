/* 點句子就播放。語音是預錄的 MP3，不用瀏覽器語音合成。 */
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
    document.querySelectorAll(".sentence.is-playing, .speak-title.is-playing").forEach(function (el) {
      el.classList.remove("is-playing");
    });
    currentBtn = null;
  }

  function markPlaying(el, sentence) {
    clearPlaying();
    currentBtn = el;
    if (!el) return;
    el.classList.add("is-playing");
    if (!sentence) return;
    document.querySelectorAll(".sentence").forEach(function (span) {
      if (span._sentence === sentence) span.classList.add("is-playing");
    });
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
      markPlaying(btn, sentence);
      player.muted = false;
      player.src = "audio/clips/" + id + ".mp3";
      applyRate();
      var started = player.play();
      if (started && started.catch) {
        started.catch(function () {
          if (currentBtn === btn) clearPlaying();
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

  var arm = null;

  function selectionText() {
    var sel = window.getSelection ? window.getSelection() : null;
    return sel ? String(sel).replace(/\s+/g, " ").trim() : "";
  }

  function cancelArm() {
    if (!arm) return;
    clearTimeout(arm.timer);
    arm = null;
  }

  function togglePlay(el) {
    if (!el || el.classList.contains("is-silent") || !el._sentence) return;
    if (document.body.classList.contains("is-card-dragging")) return;
    if (currentBtn === el && !player.paused) {
      stop();
      return;
    }
    playSentence(el._sentence, el, false);
  }

  function prime(sentence, token) {
    return hashOf(sentence).then(function (id) {
      if (!arm || arm.token !== token) return false;
      if (manifestReady && !manifest[id]) return false;
      if (player.src.indexOf(id + ".mp3") === -1) player.src = "audio/clips/" + id + ".mp3";
      applyRate();
      player.muted = true;
      var started = player.play();
      if (started && started.then) {
        return started.then(function () {
          if (!arm || arm.token !== token) {
            player.muted = false;
            return true;
          }
          player.pause();
          player.muted = false;
          try {
            player.currentTime = 0;
          } catch (e) {
            /* 還沒能歸零 */
          }
          return true;
        }, function () {
          player.muted = false;
          return false;
        });
      }
      return false;
    });
  }

  function schedulePlay(el) {
    cancelArm();
    var token = {};
    arm = {
      el: el,
      token: token,
      timer: setTimeout(function () {
        if (!arm || arm.token !== token) return;
        arm = null;
        if (selectionText()) return;
        togglePlay(el);
      }, 280)
    };
    prime(el._sentence, token);
  }

  function silence(el) {
    el.classList.add("is-silent");
    el.removeAttribute("role");
    el.removeAttribute("tabindex");
    el.removeAttribute("aria-label");
  }

  function bindSentence(span) {
    var press = null;
    span.addEventListener("pointerdown", function (event) {
      if (event.button != null && event.button !== 0) return;
      if (span.classList.contains("is-silent")) return;
      press = {
        x: event.clientX,
        y: event.clientY,
        t: Date.now(),
        id: event.pointerId,
        selected: !!selectionText()
      };
    });
    span.addEventListener("pointerup", function (event) {
      if (!press || event.pointerId !== press.id) return;
      var dx = event.clientX - press.x;
      var dy = event.clientY - press.y;
      var moved = dx * dx + dy * dy > 64;
      var long = Date.now() - press.t > 350;
      var hadSelection = press.selected;
      press = null;
      if (moved || long || hadSelection || selectionText()) span._skipClick = true;
      else span._armClick = true;
    });
    span.addEventListener("pointercancel", function () {
      press = null;
      span._skipClick = true;
    });
    span.addEventListener("click", function (event) {
      var selected = selectionText();
      var skip = span._skipClick || !!selected || !span._armClick;
      var blocked = span._skipClick || !!selected;
      span._skipClick = false;
      span._armClick = false;
      if (skip) {
        if (blocked) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }
      if (span.classList.contains("is-silent") || span.closest("a")) return;
      schedulePlay(span);
    });
    span.addEventListener("dblclick", function () {
      cancelArm();
      span._skipClick = true;
    });
    span.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (span.closest("a, button, summary")) return;
      event.preventDefault();
      togglePlay(span);
    });
  }

  function makeSentence(text, sentence, part, passive) {
    var span = document.createElement("span");
    span.className = "sentence";
    span.textContent = text;
    span._sentence = sentence;
    span.dataset.part = String(part);
    if (!passive) {
      span.setAttribute("role", "button");
      span.tabIndex = 0;
      span.setAttribute("aria-label", "播放：" + sentence);
      bindSentence(span);
    }
    hashOf(sentence).then(function (id) {
      span.dataset.hash = id;
      if (manifestReady && !manifest[id]) silence(span);
    });
    return span;
  }

  function makeTitleButton(sentences) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "speak-title";
    btn._sentence = sentences[0];
    btn.setAttribute("aria-label", "播放：" + sentences.join(""));
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9H3zm11.5 3a3.5 3.5 0 0 0-1.8-3.06v6.12A3.5 3.5 0 0 0 14.5 12z"/></svg>';
    btn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (btn.classList.contains("is-silent")) return;
      if (currentBtn === btn && !player.paused) {
        stop();
        return;
      }
      stop();
      queue = sentences.slice(1).map(function (sentence) {
        return { sentence: sentence, btn: btn };
      });
      playSentence(sentences[0], btn, true);
    });
    hashOf(sentences[0]).then(function (id) {
      btn.dataset.hash = id;
      if (manifestReady && !manifest[id]) silence(btn);
    });
    return btn;
  }

  function teachingText(el) {
    var clone = el.cloneNode(true);
    clone.querySelectorAll(".speak-btn, .speak-title, .play-all, .no-speak").forEach(function (node) {
      node.remove();
    });
    return (clone.innerText || clone.textContent || "").replace(/\s+/g, " ").trim();
  }

  function textNodesIn(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (node.parentElement && node.parentElement.closest(".speak-btn, .speak-title, .play-all, .no-speak")) {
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

  function unwrapSentences(el) {
    el.querySelectorAll(".sentence").forEach(function (span) {
      var parent = span.parentNode;
      while (span.firstChild) parent.insertBefore(span.firstChild, span);
      parent.removeChild(span);
    });
    el.querySelectorAll(".speak-btn, .speak-title").forEach(function (node) {
      node.remove();
    });
  }

  function wrapSentences(el, passive) {
    var nodes = textNodesIn(el);
    var commits = [];
    var fragments = [];
    var acc = "";
    nodes.forEach(function (node) {
      var value = node.nodeValue;
      for (var i = 0; i < value.length; i++) {
        var last = fragments.length ? fragments[fragments.length - 1] : null;
        if (!last || last.node !== node) {
          fragments.push({ node: node, start: i, end: i });
          last = fragments[fragments.length - 1];
        }
        last.end = i + 1;
        acc += value.charAt(i);
        var ch = value.charAt(i);
        if (ch === "。" || ch === "！" || ch === "？") {
          pushCommit(acc, fragments);
          acc = "";
          fragments = [];
        }
      }
    });
    pushCommit(acc, fragments);

    function pushCommit(raw, frags) {
      var sentence = raw.replace(/\s+/g, " ").trim();
      if (!sentence || !/[\u4e00-\u9fff]/.test(sentence)) return;
      var copy = [];
      var part = 0;
      frags.forEach(function (frag) {
        var mid = frag.node.nodeValue.slice(frag.start, frag.end);
        if (!mid.trim()) return;
        if (frag.node.parentElement && frag.node.parentElement.closest("a")) return;
        copy.push({ node: frag.node, start: frag.start, end: frag.end, part: part });
        part += 1;
      });
      if (copy.length) commits.push({ sentence: sentence, fragments: copy });
    }

    for (var c = commits.length - 1; c >= 0; c--) {
      var commit = commits[c];
      for (var f = commit.fragments.length - 1; f >= 0; f--) {
        var frag = commit.fragments[f];
        if (!frag.node.parentNode) continue;
        var text = frag.node.nodeValue;
        var before = text.slice(0, frag.start);
        var mid = text.slice(frag.start, frag.end);
        var after = text.slice(frag.end);
        var span = makeSentence(mid, commit.sentence, frag.part, passive);
        var parent = frag.node.parentNode;
        frag.node.nodeValue = before;
        if (after) parent.insertBefore(document.createTextNode(after), frag.node.nextSibling);
        parent.insertBefore(span, frag.node.nextSibling);
        if (span.closest("button, summary, a")) {
          span.removeAttribute("role");
          span.removeAttribute("tabindex");
          span.removeAttribute("aria-label");
        }
        if (!before) parent.removeChild(frag.node);
      }
    }
    return commits.length;
  }

  function enhanceBlock(el) {
    if (el.closest(".no-speak")) return;
    if (el.closest("table")) return;
    if (el.closest(".card-tap, .slot, button.shot, .drag-ghost")) return;
    if (el.querySelector(LEAF)) return;
    var clean = teachingText(el);
    if (!clean || !/[\u4e00-\u9fff]/.test(clean)) return;
    if (el.getAttribute("data-spoken-text") === clean) return;
    unwrapSentences(el);
    if (el.matches("h1")) {
      var titleSentences = splitSentences(clean);
      if (!titleSentences.length) return;
      el.appendChild(makeTitleButton(titleSentences));
      el.setAttribute("data-spoken-text", clean);
      return;
    }
    var passive = !!el.closest("a.mod");
    if (!wrapSentences(el, passive)) return;
    el.setAttribute("data-spoken-text", clean);
  }

  function sectionButtons(section) {
    return Array.prototype.filter.call(section.querySelectorAll(".sentence"), function (span) {
      return span.dataset.part === "0" && !span.classList.contains("is-silent") && span._sentence && !span.closest(".no-speak");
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
    document.querySelectorAll(".sentence, .speak-title").forEach(function (el) {
      if (el.dataset.hash && !manifest[el.dataset.hash]) silence(el);
    });
  }

  document.addEventListener("pointerdown", function () {
    cancelArm();
  }, true);
  document.addEventListener("selectionchange", function () {
    if (selectionText()) cancelArm();
  });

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
