/* 進度與錯題。公司診斷數字用另一個鍵，清進度不會清掉診斷。 */
(function (root) {
  var PROGRESS_KEY = "snceo-progress-v1";
  var DIAG_KEY = "snceo-diagnosis-v1";
  var memory = { progress: null, diagnosis: null };
  var storageOk = true;

  function storage() {
    try {
      var k = "__snceo_probe__";
      localStorage.setItem(k, "1");
      localStorage.removeItem(k);
      return localStorage;
    } catch (e) {
      storageOk = false;
      return null;
    }
  }

  function blankProgress() {
    return { modules: {}, wrongs: [] };
  }

  function read(key, memSlot, fallback) {
    var box = storage();
    if (!box) {
      if (!memory[memSlot]) memory[memSlot] = fallback();
      return memory[memSlot];
    }
    try {
      var raw = box.getItem(key);
      if (!raw) return fallback();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fallback();
      return parsed;
    } catch (e) {
      return fallback();
    }
  }

  function write(key, memSlot, value) {
    var box = storage();
    if (!box) {
      memory[memSlot] = value;
    } else {
      try {
        box.setItem(key, JSON.stringify(value));
      } catch (e) {
        storageOk = false;
        memory[memSlot] = value;
      }
    }
    try {
      document.dispatchEvent(new CustomEvent("sn-store"));
    } catch (err) {
      /* 頁面還沒好 */
    }
  }

  function loadProgress() {
    var data = read(PROGRESS_KEY, "progress", blankProgress);
    if (!data.modules) data.modules = {};
    if (!Array.isArray(data.wrongs)) data.wrongs = [];
    return data;
  }

  function saveProgress(data) {
    write(PROGRESS_KEY, "progress", data);
  }

  var api = {
    storageWorks: function () {
      storage();
      return storageOk;
    },
    getModule: function (id) {
      return loadProgress().modules[id] || {};
    },
    setModule: function (id, patch) {
      var data = loadProgress();
      var prev = data.modules[id] || {};
      data.modules[id] = Object.assign({}, prev, patch);
      saveProgress(data);
      return data.modules[id];
    },
    addWrong: function (entry) {
      var data = loadProgress();
      var idx = -1;
      for (var i = 0; i < data.wrongs.length; i++) {
        if (data.wrongs[i].qid === entry.qid && data.wrongs[i].module === entry.module) idx = i;
      }
      var row = {
        id: entry.module + ":" + entry.qid,
        module: entry.module,
        moduleName: entry.moduleName,
        qid: entry.qid,
        prompt: entry.prompt,
        yours: entry.yours,
        correct: entry.correct,
        explain: entry.explain,
        at: new Date().toISOString(),
        reviewed: false
      };
      if (idx >= 0) data.wrongs[idx] = row;
      else data.wrongs.push(row);
      saveProgress(data);
    },
    resolveWrong: function (moduleId, qid) {
      var data = loadProgress();
      var changed = false;
      data.wrongs.forEach(function (row) {
        if (row.module === moduleId && row.qid === qid && !row.reviewed) {
          row.reviewed = true;
          changed = true;
        }
      });
      if (changed) saveProgress(data);
    },
    getWrongs: function () {
      return loadProgress().wrongs.slice();
    },
    setWrongReviewed: function (id, reviewed) {
      var data = loadProgress();
      data.wrongs.forEach(function (row) {
        if (row.id === id) row.reviewed = reviewed;
      });
      saveProgress(data);
    },
    clearWrongs: function () {
      var data = loadProgress();
      data.wrongs = [];
      saveProgress(data);
    },
    clearProgress: function () {
      saveProgress(blankProgress());
    },
    setWrongs: function (rows) {
      var data = loadProgress();
      data.wrongs = rows || [];
      saveProgress(data);
    },
    loadDiagnosis: function () {
      var data = read(DIAG_KEY, "diagnosis", function () {
        return null;
      });
      return data;
    },
    saveDiagnosis: function (data) {
      write(DIAG_KEY, "diagnosis", data);
    },
    clearDiagnosis: function () {
      var box = storage();
      if (!box) {
        memory.diagnosis = null;
      } else {
        try {
          box.removeItem(DIAG_KEY);
        } catch (e) {
          memory.diagnosis = null;
        }
      }
      try {
        document.dispatchEvent(new CustomEvent("sn-store"));
      } catch (err) {
        /* ignore */
      }
    }
  };

  root.SNStore = api;
})(window);
