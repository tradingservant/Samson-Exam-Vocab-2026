(function () {
  var GROUPS = [
    { pos: "verb", title: "Verb（動詞）" },
    { pos: "adverb", title: "Adverb（副詞）" },
    { pos: "preposition", title: "Preposition（介詞）" },
    { pos: "adjective", title: "Adjective（形容詞）" },
    { pos: "noun", title: "Noun / Noun Phrase（名詞／名詞片語）" }
  ];

  var UNAVAILABLE = "未能朗讀英語。請改用支援語音的瀏覽器，並確認裝置沒有靜音。";

  var groupsEl = document.getElementById("groups");
  var noteEl = document.getElementById("speech-note");
  var statusEl = document.getElementById("speech-status");
  var activeButton = null;

  function showUnavailable() {
    noteEl.hidden = false;
    noteEl.textContent = UNAVAILABLE;
    noteEl.scrollIntoView({ block: "nearest" });
  }

  function hideUnavailable() {
    noteEl.hidden = true;
    noteEl.textContent = "";
  }

  function clearActive() {
    if (activeButton) {
      activeButton.classList.remove("is-speaking");
      activeButton = null;
    }
    statusEl.textContent = "";
  }

  function langOf(voice) {
    return String(voice && voice.lang || "").replace(/_/g, "-");
  }

  function pickVoice(voices) {
    var list = voices || [];
    var i;
    var british = [];
    var english = [];
    for (i = 0; i < list.length; i++) {
      var code = langOf(list[i]);
      if (/^en-GB\b/i.test(code)) british.push(list[i]);
      else if (/^en\b/i.test(code)) english.push(list[i]);
    }
    if (british.length) {
      for (i = 0; i < british.length; i++) if (british[i].default) return british[i];
      return british[0];
    }
    if (english.length) {
      for (i = 0; i < english.length; i++) if (english[i].default) return english[i];
      return english[0];
    }
    return null;
  }

  function speakEnglish(english, button) {
    var synth = window.speechSynthesis;
    if (!synth || typeof window.SpeechSynthesisUtterance !== "function" || typeof synth.speak !== "function") {
      clearActive();
      showUnavailable();
      return;
    }
    if (!english || /[\u3400-\u9fff]/.test(english)) {
      clearActive();
      showUnavailable();
      return;
    }

    var voices = typeof synth.getVoices === "function" ? synth.getVoices() : [];
    var voice = pickVoice(voices);
    if (voices.length > 0 && !voice) {
      clearActive();
      showUnavailable();
      return;
    }

    var utterance = new SpeechSynthesisUtterance(english);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = langOf(voice) || "en-GB";
    } else {
      utterance.lang = "en-GB";
    }
    utterance.rate = 0.92;

    utterance.onend = function () {
      if (activeButton === button) clearActive();
    };
    utterance.onerror = function (event) {
      var reason = event && event.error;
      if (reason === "interrupted" || reason === "canceled" || reason === "cancelled") return;
      clearActive();
      showUnavailable();
    };

    if (synth.paused && typeof synth.resume === "function") synth.resume();
    if (synth.speaking || synth.pending) synth.cancel();

    hideUnavailable();
    if (activeButton) activeButton.classList.remove("is-speaking");
    activeButton = button;
    button.classList.add("is-speaking");
    statusEl.textContent = "正在朗讀：" + english;

    try {
      synth.speak(utterance);
    } catch (err) {
      clearActive();
      showUnavailable();
    }
  }

  function speakerIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.classList.add("speaker");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M4 9h3.2L12 5.2v13.6L7.2 15H4V9zm9.2.8a3.2 3.2 0 0 1 0 4.4M15.6 7.2a6.4 6.4 0 0 1 0 9.6");
    svg.appendChild(path);
    return svg;
  }

  function render() {
    var vocab = window.VOCAB || [];
    groupsEl.textContent = "";
    GROUPS.forEach(function (group) {
      var items = vocab.filter(function (item) { return item.pos === group.pos; });
      items.sort(function (a, b) { return a.no - b.no; });

      var section = document.createElement("section");
      section.className = "group";
      section.dataset.pos = group.pos;

      var heading = document.createElement("h2");
      var title = document.createElement("span");
      title.className = "group-title";
      title.textContent = group.title;
      var count = document.createElement("span");
      count.className = "count";
      count.textContent = String(items.length);
      heading.appendChild(title);
      heading.appendChild(count);

      var list = document.createElement("ul");
      list.className = "word-list";

      items.forEach(function (item) {
        var li = document.createElement("li");
        var button = document.createElement("button");
        button.type = "button";
        button.className = "word";
        button.dataset.english = item.english;
        button.dataset.chinese = item.chinese;
        button.dataset.pos = item.pos;
        button.dataset.no = String(item.no);

        var label = document.createElement("span");
        label.className = "word-label";
        label.textContent = item.button;
        button.appendChild(label);
        button.appendChild(speakerIcon());

        button.addEventListener("click", function () {
          speakEnglish(button.dataset.english, button);
        });

        li.appendChild(button);
        list.appendChild(li);
      });

      section.appendChild(heading);
      section.appendChild(list);
      groupsEl.appendChild(section);
    });
  }

  if (window.speechSynthesis && typeof window.speechSynthesis.getVoices === "function") {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = function () {
      window.speechSynthesis.getVoices();
    };
  }

  render();
})();
