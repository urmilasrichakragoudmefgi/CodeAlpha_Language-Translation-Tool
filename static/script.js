const LANGUAGES = [
  { code: "en", name: "English" }, { code: "es", name: "Spanish" },
  { code: "fr", name: "French" }, { code: "de", name: "German" },
  { code: "it", name: "Italian" }, { code: "pt", name: "Portuguese" },
  { code: "ru", name: "Russian" }, { code: "zh", name: "Chinese (Simplified)" },
  { code: "ja", name: "Japanese" }, { code: "ko", name: "Korean" },
  { code: "ar", name: "Arabic" }, { code: "hi", name: "Hindi" },
  { code: "gu", name: "Gujarati" }, { code: "bn", name: "Bengali" },
  { code: "ta", name: "Tamil" }, { code: "te", name: "Telugu" },
  { code: "mr", name: "Marathi" }, { code: "ur", name: "Urdu" },
  { code: "tr", name: "Turkish" }, { code: "nl", name: "Dutch" },
  { code: "pl", name: "Polish" }, { code: "vi", name: "Vietnamese" },
  { code: "th", name: "Thai" }
];

const THEME_KEY = "linguaflow_theme";

let historyItems = [];
let isListening = false;
let recognition = null;
let swapRotation = 0;

const el = (id) => document.getElementById(id);
const sourceLang = el("sourceLang");
const targetLang = el("targetLang");
const sourceText = el("sourceText");
const targetText = el("targetText");
const targetPlaceholder = el("targetPlaceholder");
const loadingSkeleton = el("loadingSkeleton");
const translateBtn = el("translateBtn");
const swapBtn = el("swapBtn");
const clearBtn = el("clearBtn");
const charCount = el("charCount");
const charProgress = el("charProgress");
const copyBtn = el("copyBtn");
const copyLabel = el("copyLabel");
const speakSourceBtn = el("speakSourceBtn");
const speakTargetBtn = el("speakTargetBtn");
const micBtn = el("micBtn");
const detectedBadge = el("detectedBadge");
const statusText = el("statusText");
const toastEl = el("toast");

function initLanguages() {
  const autoOpt = document.createElement("option");
  autoOpt.value = "auto";
  autoOpt.textContent = "Detect language";
  sourceLang.appendChild(autoOpt);

  LANGUAGES.forEach((lang) => {
    const sOpt = document.createElement("option");
    sOpt.value = lang.code;
    sOpt.textContent = lang.name;
    sourceLang.appendChild(sOpt);

    const tOpt = document.createElement("option");
    tOpt.value = lang.code;
    tOpt.textContent = lang.name;
    targetLang.appendChild(tOpt);
  });

  sourceLang.value = "auto";
  targetLang.value = "es";
  syncPills();
}

function syncPills() {
  document.querySelectorAll(".src-pill").forEach((btn) => {
    const active = btn.dataset.src === sourceLang.value;
    btn.className = `src-pill px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
      active
        ? "bg-[#09090b] text-[#fafafa] dark:bg-[#fafafa] dark:text-[#09090b]"
        : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
    }`;
  });
  document.querySelectorAll(".tgt-pill").forEach((btn) => {
    const active = btn.dataset.tgt === targetLang.value;
    btn.className = `tgt-pill px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
      active
        ? "bg-[#09090b] text-[#fafafa] dark:bg-[#fafafa] dark:text-[#09090b]"
        : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
    }`;
  });
}

document.querySelectorAll(".src-pill").forEach((btn) =>
  btn.addEventListener("click", () => {
    sourceLang.value = btn.dataset.src;
    syncPills();
  })
);
document.querySelectorAll(".tgt-pill").forEach((btn) =>
  btn.addEventListener("click", () => {
    targetLang.value = btn.dataset.tgt;
    syncPills();
  })
);
sourceLang.addEventListener("change", syncPills);
targetLang.addEventListener("change", syncPills);

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove("opacity-0", "translate-y-2");
  clearTimeout(toastEl._timer);
  toastEl._timer = setTimeout(() => {
    toastEl.classList.add("opacity-0", "translate-y-2");
  }, 2600);
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
    document.documentElement.classList.add("dark");
  }
}
el("themeToggle").addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
});

sourceText.addEventListener("input", () => {
  const len = sourceText.value.length;
  charCount.textContent = `${len} / 5000`;
  charProgress.style.width = `${(len / 5000) * 100}%`;
  clearBtn.classList.toggle("hidden", len === 0);
});

clearBtn.addEventListener("click", () => {
  sourceText.value = "";
  targetText.textContent = "";
  targetPlaceholder.classList.remove("hidden");
  detectedBadge.classList.add("hidden");
  clearBtn.classList.add("hidden");
  copyBtn.disabled = true;
  speakTargetBtn.disabled = true;
  charCount.textContent = "0 / 5000";
  charProgress.style.width = "0%";
  statusText.textContent = "";
});

swapBtn.addEventListener("click", () => {
  if (sourceLang.value === "auto") {
    showToast("Select a source language to swap");
    return;
  }
  swapRotation += 180;
  swapBtn.style.transform = `rotate(${swapRotation}deg)`;

  const tmpLang = sourceLang.value;
  sourceLang.value = targetLang.value;
  targetLang.value = tmpLang;
  syncPills();

  const tmpText = sourceText.value;
  if (targetText.textContent) {
    sourceText.value = targetText.textContent;
    targetText.textContent = tmpText;
    sourceText.dispatchEvent(new Event("input"));
  }
});

function getLangName(code) {
  if (!code) return "";
  const found = LANGUAGES.find((l) => l.code.toLowerCase() === code.toLowerCase());
  return found ? found.name : code;
}

async function translate() {
  const text = sourceText.value.trim();
  if (!text) return;

  translateBtn.disabled = true;
  targetText.textContent = "";
  targetPlaceholder.classList.add("hidden");
  loadingSkeleton.classList.remove("hidden");
  detectedBadge.classList.add("hidden");
  statusText.textContent = "Translating...";

  try {
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        source: sourceLang.value,
        sourceName: getLangName(sourceLang.value),
        target: targetLang.value,
        targetName: getLangName(targetLang.value),
      }),
    });

    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    targetText.textContent = data.translatedText;
    copyBtn.disabled = false;
    speakTargetBtn.disabled = false;
    statusText.textContent = "Translated";

    if (sourceLang.value === "auto" && data.detectedLanguage) {
      detectedBadge.textContent = `Detected: ${getLangName(data.detectedLanguage)}`;
      detectedBadge.classList.remove("hidden");
    }

    addHistory({
      source: text,
      target: data.translatedText,
      srcLang: data.detectedLanguage || sourceLang.value,
      tgtLang: targetLang.value,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
  } catch (err) {
    targetPlaceholder.classList.remove("hidden");
    statusText.textContent = "Error";
    showToast(`Translation failed: ${err.message}`);
  } finally {
    loadingSkeleton.classList.add("hidden");
    translateBtn.disabled = false;
  }
}

translateBtn.addEventListener("click", translate);
sourceText.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    translate();
  }
});

copyBtn.addEventListener("click", async () => {
  if (!targetText.textContent) return;
  await navigator.clipboard.writeText(targetText.textContent);
  copyLabel.textContent = "Copied";
  showToast("Copied to clipboard");
  setTimeout(() => {
    copyLabel.textContent = "Copy";
  }, 1600);
});

function speak(text, lang) {
  if (!text || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang === "auto" ? "en-US" : lang;
  window.speechSynthesis.speak(utter);
}
speakSourceBtn.addEventListener("click", () => speak(sourceText.value, sourceLang.value));
speakTargetBtn.addEventListener("click", () => speak(targetText.textContent, targetLang.value));

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
micBtn.addEventListener("click", () => {
  if (!SpeechRecognition) {
    showToast("Speech recognition not supported in this browser");
    return;
  }
  if (isListening) {
    recognition.stop();
    return;
  }
  recognition = new SpeechRecognition();
  recognition.lang = sourceLang.value === "auto" ? "en-US" : sourceLang.value;
  recognition.interimResults = true;

  recognition.onstart = () => {
    isListening = true;
    micBtn.classList.add(
      "animate-pulse-ring",
      "bg-[#09090b]",
      "text-[#fafafa]",
      "dark:bg-[#fafafa]",
      "dark:text-[#09090b]"
    );
  };
  recognition.onresult = (e) => {
    const transcript = Array.from(e.results)
      .map((r) => r[0].transcript)
      .join("");
    sourceText.value = transcript;
    sourceText.dispatchEvent(new Event("input"));
  };
  recognition.onend = () => {
    isListening = false;
    micBtn.classList.remove(
      "animate-pulse-ring",
      "bg-[#09090b]",
      "text-[#fafafa]",
      "dark:bg-[#fafafa]",
      "dark:text-[#09090b]"
    );
  };
  recognition.start();
});

let expanded = false;
el("expandBtn").addEventListener("click", () => {
  expanded = !expanded;
  el("workspaceGrid").className = expanded
    ? "grid grid-cols-1 gap-4 sm:gap-5 flex-1"
    : "grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 flex-1";
});

const historyBackdrop = el("historyBackdrop");
const historyDrawer = el("historyDrawer");
const historyList = el("historyList");
const historyBadge = el("historyBadge");
const historySearch = el("historySearch");

function openHistory() {
  historyBackdrop.classList.remove("hidden");
  requestAnimationFrame(() => {
    historyBackdrop.classList.remove("opacity-0");
    historyDrawer.classList.remove("translate-x-full");
  });
}
function closeHistory() {
  historyBackdrop.classList.add("opacity-0");
  historyDrawer.classList.add("translate-x-full");
  setTimeout(() => historyBackdrop.classList.add("hidden"), 250);
}
el("historyBtn").addEventListener("click", openHistory);
el("closeHistoryBtn").addEventListener("click", closeHistory);
historyBackdrop.addEventListener("click", closeHistory);

function addHistory(entry) {
  historyItems.unshift(entry);
  if (historyItems.length > 50) historyItems.pop();
  renderHistory();
}

function renderHistory() {
  const q = historySearch.value.trim().toLowerCase();
  const filtered = historyItems.filter(
    (i) => i.source.toLowerCase().includes(q) || i.target.toLowerCase().includes(q)
  );

  historyBadge.textContent = historyItems.length;
  historyBadge.classList.toggle("hidden", historyItems.length === 0);

  if (filtered.length === 0) {
    historyList.innerHTML = '<p class="text-xs text-zinc-400 text-center py-10">No matching translations.</p>';
    return;
  }

  historyList.innerHTML = filtered
    .map(
      (item, idx) => `
      <button data-idx="${idx}" class="history-item w-full text-left p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors">
        <div class="flex items-center justify-between text-[10px] font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
          <span>${getLangName(item.srcLang)} → ${getLangName(item.tgtLang)}</span>
          <span>${item.time}</span>
        </div>
        <p class="text-xs font-medium line-clamp-2">${item.source}</p>
        <p class="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-2">${item.target}</p>
      </button>
    `
    )
    .join("");

  historyList.querySelectorAll(".history-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = filtered[Number(btn.dataset.idx)];
      sourceText.value = item.source;
      targetText.textContent = item.target;
      targetPlaceholder.classList.add("hidden");
      copyBtn.disabled = false;
      speakTargetBtn.disabled = false;
      sourceText.dispatchEvent(new Event("input"));
      closeHistory();
    });
  });
}

historySearch.addEventListener("input", renderHistory);
el("clearHistoryBtn").addEventListener("click", () => {
  historyItems = [];
  renderHistory();
});

initTheme();
initLanguages();
lucide.createIcons();