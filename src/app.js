import { createFreeTyping } from "./freeTyping.js";
import { createFleetGame } from "./fleetGame.js";
import { playFeedback } from "./audio.js";
import {
  createChunkLoader,
  getProgressKey,
  getRandomIndex,
  loadDefaultLocalWords,
  readLocalWords,
  readProgress,
  saveLocalWords,
  splitAnswers,
  writeProgress
} from "./vocabStore.js";

const views = [...document.querySelectorAll(".view")];
const panels = [...document.querySelectorAll(".mode-panel")];
const sideNav = document.getElementById("sideNav");
const backButton = document.getElementById("backButton");
const contextLabel = document.getElementById("contextLabel");
const themeButtons = [...document.querySelectorAll(".theme-button")];
const recentKey = document.getElementById("recentKey");
const scoreValue = document.getElementById("scoreValue");
const streakValue = document.getElementById("streakValue");
const accuracyValue = document.getElementById("accuracyValue");
const wordSourceButtons = [...document.querySelectorAll("[data-word-source]")];
const wordOrderButtons = [...document.querySelectorAll("[data-word-order]")];
const wordDirectionButtons = [...document.querySelectorAll("[data-word-direction]")];
const wordIndex = document.getElementById("wordIndex");
const wordHint = document.getElementById("wordHint");
const wordTarget = document.getElementById("wordTarget");
const wordInput = document.getElementById("wordInput");
const wordResult = document.getElementById("wordResult");
const localWordsDialog = document.getElementById("localWordsDialog");
const localWordsList = document.getElementById("localWordsList");

const navItems = {
  game: [
    { id: "free", label: "自由打字", desc: "钢琴音效和漂浮字符" },
    { id: "fleet", label: "打字舰队", desc: "字母小船和火箭" }
  ],
  study: [
    { id: "vocab", label: "词汇", desc: "中英文对照练习" },
    { id: "poetry", label: "古诗文", desc: "上下句默写预留" }
  ]
};

const state = {
  section: "home",
  mode: "free",
  score: 0,
  streak: 0,
  hits: 0,
  attempts: 0,
  progress: readProgress(),
  vocab: {
    source: "remote",
    order: "sequence",
    direction: "zhToEn",
    words: [],
    localWords: [],
    chunkIndex: 0,
    itemIndex: 0,
    current: null,
    loader: createChunkLoader()
  }
};

const freeTyping = createFreeTyping(document.getElementById("floatStage"), (key) => {
  state.score += 1;
  state.streak += 1;
  state.hits += 1;
  state.attempts += 1;
  updateHud(key);
});

const fleetGame = createFleetGame(document.getElementById("fleetCanvas"), document.getElementById("fleetBanner"), (key, hit, score) => {
  state.score += score;
  state.streak = hit ? state.streak + 1 : 0;
  state.hits += hit ? 1 : 0;
  state.attempts += 1;
  updateHud(key);
});

/**
 * 更新统计面板。
 * @param {string} key 最近输入。
 * @returns {void}
 */
function updateHud(key) {
  recentKey.textContent = key;
  scoreValue.textContent = String(state.score);
  streakValue.textContent = String(state.streak);
  const accuracy = state.attempts ? Math.round((state.hits / state.attempts) * 100) : 100;
  accuracyValue.textContent = `${accuracy}%`;
}

/**
 * 切换主视图。
 * @param {string} view 视图名。
 * @returns {void}
 */
function setView(view) {
  views.forEach((node) => node.classList.toggle("is-active", node.dataset.view === view));
  backButton.hidden = view === "home";
}

/**
 * 打开分区。
 * @param {string} section 分区名。
 * @returns {void}
 */
function openSection(section) {
  state.section = section;
  const items = navItems[section];
  contextLabel.textContent = section === "game" ? "游戏模式" : "学习模式";
  sideNav.innerHTML = "";
  items.forEach((item, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "side-button";
    button.dataset.mode = item.id;
    button.innerHTML = `<strong>${item.label}</strong><span>${item.desc}</span>`;
    button.addEventListener("click", () => setMode(item.id));
    sideNav.appendChild(button);
  });
  setMode(items[0].id);
  setView("workspace");
}

/**
 * 切换模式。
 * @param {string} mode 模式名。
 * @returns {void}
 */
function setMode(mode) {
  state.mode = mode;
  [...sideNav.querySelectorAll(".side-button")].forEach((button) => {
    button.classList.toggle("is-active", button.dataset.mode === mode);
  });
  panels.forEach((panel) => panel.classList.toggle("is-active", panel.dataset.panel === mode));
  if (mode === "vocab") {
    wordInput.focus();
    renderVocab();
  }
  if (mode === "fleet") {
    fleetGame.resize();
  }
}

/**
 * 更新按钮状态。
 * @param {HTMLElement[]} buttons 按钮列表。
 * @param {string} dataName 数据名。
 * @param {string} value 当前值。
 * @returns {void}
 */
function updatePressedButtons(buttons, dataName, value) {
  buttons.forEach((button) => {
    const active = button.dataset[dataName] === value;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

/**
 * 保存当前词汇进度。
 * @returns {void}
 */
function saveVocabProgress() {
  const key = getProgressKey(state.vocab);
  state.progress[key] = {
    chunkIndex: state.vocab.chunkIndex,
    itemIndex: state.vocab.itemIndex
  };
  writeProgress(state.progress);
}

/**
 * 恢复当前词汇进度。
 * @returns {void}
 */
function restoreVocabProgress() {
  const key = getProgressKey(state.vocab);
  const saved = state.progress[key];
  state.vocab.chunkIndex = saved?.chunkIndex ?? 0;
  state.vocab.itemIndex = saved?.itemIndex ?? 0;
}

/**
 * 加载当前词库。
 * @returns {Promise<void>}
 */
async function loadCurrentVocab() {
  if (state.vocab.source === "local") {
    state.vocab.words = state.vocab.localWords;
    return;
  }
  state.vocab.words = await state.vocab.loader.loadChunk(state.vocab.chunkIndex);
}

/**
 * 获取当前词汇题。
 * @returns {object|null} 词汇对象。
 */
function getCurrentVocabItem() {
  if (!state.vocab.words.length) return null;
  const index = Math.min(state.vocab.itemIndex, state.vocab.words.length - 1);
  return state.vocab.words[index];
}

/**
 * 从词汇对象生成题目。
 * @param {object} item 词汇对象。
 * @returns {object} 题目对象。
 */
function buildVocabQuestion(item) {
  const promptValues = state.vocab.direction === "zhToEn" ? item.中文 : item.英文;
  const answerValues = state.vocab.direction === "zhToEn" ? item.英文 : item.中文;
  const prompt = promptValues[Math.floor(Math.random() * promptValues.length)] ?? "";
  return { prompt, answers: answerValues, pinyin: item.pinyin ?? "" };
}

/**
 * 渲染词汇题。
 * @returns {Promise<void>}
 */
async function renderVocab() {
  await loadCurrentVocab();
  if (state.mode !== "vocab" && state.section !== "study") {
    return;
  }
  const item = getCurrentVocabItem();
  wordIndex.textContent = `${state.vocab.itemIndex + 1} / ${state.vocab.words.length}`;
  if (!item) {
    wordTarget.textContent = "暂无词汇";
    wordHint.textContent = "请切换词库或编辑本地词汇";
    return;
  }
  state.vocab.current = buildVocabQuestion(item);
  wordTarget.textContent = state.vocab.current.prompt;
  wordHint.textContent = `${state.vocab.source === "remote" ? "线上词汇" : "本地词汇"} · ${state.vocab.order === "sequence" ? "顺序" : "随机"}${state.vocab.current.pinyin ? ` · ${state.vocab.current.pinyin}` : ""}`;
  wordInput.value = "";
  if (state.vocab.source === "remote" && state.vocab.itemIndex >= 7) {
    state.vocab.loader.preload(state.vocab.chunkIndex + 1);
  }
}

/**
 * 判断答案是否匹配。
 * @param {string} input 输入内容。
 * @param {string[]} answers 答案列表。
 * @returns {boolean} 是否匹配。
 */
function matchAnswer(input, answers) {
  const normalized = input.trim().toLowerCase().replace(/\s+/g, " ");
  if (state.vocab.direction === "zhToEn") {
    return answers.some((answer) => {
      const value = answer.trim().toLowerCase().replace(/\s+/g, " ");
      return normalized === value || normalized === value.replace(/^to /, "") || `to ${normalized}` === value;
    });
  }
  return answers.some((answer) => input.trim() === answer.trim());
}

/**
 * 前进到下一题。
 * @returns {Promise<void>}
 */
async function nextVocab() {
  if (state.vocab.order === "random") {
    state.vocab.itemIndex = getRandomIndex(state.vocab.words.length, state.vocab.itemIndex);
    saveVocabProgress();
    await renderVocab();
    return;
  }
  state.vocab.itemIndex += 1;
  if (state.vocab.source === "remote" && state.vocab.itemIndex >= state.vocab.words.length) {
    state.vocab.chunkIndex += 1;
    state.vocab.itemIndex = 0;
  }
  saveVocabProgress();
  await renderVocab();
}

/**
 * 提交词汇答案。
 * @returns {Promise<void>}
 */
async function submitVocab() {
  if (!state.vocab.current) return;
  const input = wordInput.value.trim();
  state.attempts += 1;
  if (matchAnswer(input, state.vocab.current.answers)) {
    state.score += 20;
    state.streak += 1;
    state.hits += 1;
    wordResult.textContent = "正确";
    wordResult.className = "study-result ok";
    playFeedback(true);
    updateHud(input || "空");
    await nextVocab();
    return;
  }
  state.streak = 0;
  wordResult.textContent = "未匹配";
  wordResult.className = "study-result bad";
  playFeedback(false);
  updateHud(input || "空");
}

/**
 * 渲染本地词汇编辑器。
 * @returns {void}
 */
function renderLocalEditor() {
  localWordsList.innerHTML = "";
  const words = state.vocab.localWords.length ? state.vocab.localWords : [{ 中文: [""], 英文: [""] }];
  words.forEach((word) => localWordsList.appendChild(createLocalWordRow(word.中文.join(" "), word.英文.join(" "))));
}

/**
 * 创建本地词汇行。
 * @param {string} zh 中文。
 * @param {string} en 英文。
 * @returns {HTMLDivElement} 行节点。
 */
function createLocalWordRow(zh = "", en = "") {
  const row = document.createElement("div");
  const zhInput = document.createElement("input");
  const enInput = document.createElement("input");
  const deleteButton = document.createElement("button");
  row.className = "local-word-row";
  zhInput.value = zh;
  zhInput.placeholder = "你好 您好";
  enInput.value = en;
  enInput.placeholder = "hello hi";
  deleteButton.type = "button";
  deleteButton.className = "local-word-delete";
  deleteButton.textContent = "删除";
  deleteButton.addEventListener("click", () => row.remove());
  row.append(zhInput, enInput, deleteButton);
  return row;
}

/**
 * 读取编辑器词汇。
 * @returns {object[]} 词汇列表。
 */
function readEditorWords() {
  return [...localWordsList.querySelectorAll(".local-word-row")].map((row) => {
    const inputs = [...row.querySelectorAll("input")];
    return { 中文: splitAnswers(inputs[0].value), 英文: splitAnswers(inputs[1].value) };
  }).filter((word) => word.中文.length && word.英文.length);
}

/**
 * 绑定事件。
 * @returns {void}
 */
function bindEvents() {
  document.querySelectorAll("[data-section]").forEach((button) => {
    button.addEventListener("click", () => openSection(button.dataset.section));
  });
  backButton.addEventListener("click", () => {
    state.section = "home";
    contextLabel.textContent = "选择一个入口开始";
    setView("home");
  });
  themeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      document.body.dataset.theme = button.dataset.themeValue;
      updatePressedButtons(themeButtons, "themeValue", button.dataset.themeValue);
    });
  });
  wordSourceButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      saveVocabProgress();
      state.vocab.source = button.dataset.wordSource;
      restoreVocabProgress();
      updatePressedButtons(wordSourceButtons, "wordSource", state.vocab.source);
      await renderVocab();
    });
  });
  wordOrderButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      saveVocabProgress();
      state.vocab.order = button.dataset.wordOrder;
      restoreVocabProgress();
      updatePressedButtons(wordOrderButtons, "wordOrder", state.vocab.order);
      await renderVocab();
    });
  });
  wordDirectionButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      saveVocabProgress();
      state.vocab.direction = button.dataset.wordDirection;
      restoreVocabProgress();
      updatePressedButtons(wordDirectionButtons, "wordDirection", state.vocab.direction);
      await renderVocab();
    });
  });
  document.getElementById("openLocalWordsButton").addEventListener("click", () => {
    renderLocalEditor();
    localWordsDialog.hidden = false;
  });
  document.getElementById("closeLocalWordsButton").addEventListener("click", () => {
    localWordsDialog.hidden = true;
  });
  document.getElementById("addLocalWordButton").addEventListener("click", () => {
    localWordsList.appendChild(createLocalWordRow());
  });
  document.getElementById("saveLocalWordsButton").addEventListener("click", async () => {
    state.vocab.localWords = saveLocalWords(readEditorWords());
    state.vocab.source = "local";
    state.vocab.itemIndex = 0;
    updatePressedButtons(wordSourceButtons, "wordSource", "local");
    localWordsDialog.hidden = true;
    await renderVocab();
  });
  localWordsDialog.addEventListener("click", (event) => {
    if (event.target === localWordsDialog) localWordsDialog.hidden = true;
  });
  window.addEventListener("resize", () => fleetGame.resize());
  window.addEventListener("keydown", async (event) => {
    if (!localWordsDialog.hidden) return;
    if (event.key === "F11") return;
    if (state.mode !== "vocab" && state.mode !== "poetry") event.preventDefault();
    if (state.mode === "free") freeTyping.handleKey(event);
    if (state.mode === "fleet") fleetGame.handleKey(event);
  });
  wordInput.addEventListener("keydown", async (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      await submitVocab();
    }
  });
}

/**
 * 初始化应用。
 * @returns {Promise<void>}
 */
async function init() {
  bindEvents();
  updateHud("等待");
  const defaultWords = await loadDefaultLocalWords();
  state.vocab.localWords = readLocalWords(defaultWords);
  restoreVocabProgress();
  await renderVocab();
}

init();
