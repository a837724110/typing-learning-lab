<template>
  <div class="app-shell">
    <header class="topbar">
      <button class="back-button" type="button" :hidden="view === 'home'" aria-label="返回首页" @click="goHome">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18 9 12l6-6" /></svg>
      </button>
      <div class="brand">
        <span class="brand-mark" aria-hidden="true"></span>
        <div>
          <h1>STUDY TYPE LAB</h1>
          <p>{{ contextLabel }}</p>
        </div>
      </div>
      <div class="theme-switch" role="group" aria-label="主题切换">
        <button class="theme-button" :class="{ 'is-active': theme === 'cyber' }" type="button" title="赛博朋克" @click="setTheme('cyber')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></svg>
        </button>
        <button class="theme-button" :class="{ 'is-active': theme === 'cartoon' }" type="button" title="卡通风格" @click="setTheme('cartoon')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c4 0 7 2.7 7 6.2 0 3.8-3.4 6.8-7.8 6.8H9l-3 3v-4.3c-1.9-1.1-3-3.1-3-5.5C3 6.7 6.8 4 12 4Z" /></svg>
        </button>
      </div>
    </header>

    <main class="stage-wrap">
      <section class="home-view view" :class="{ 'is-active': view === 'home' }">
        <button class="entry-card game-card" type="button" data-section="game" @click="openSection('game')">
          <span class="entry-kicker">GAME</span>
          <strong>游戏模式</strong>
          <small>声音、反应、节奏练习</small>
        </button>
        <button class="entry-card study-card" type="button" data-section="study" @click="openSection('study')">
          <span class="entry-kicker">STUDY</span>
          <strong>学习模式</strong>
          <small>词汇和古诗文记忆</small>
        </button>
      </section>

      <section class="workspace-view view" :class="{ 'is-active': view === 'workspace' }">
        <aside class="side-nav">
          <button v-for="item in currentNavItems" :key="item.id" class="side-button" :class="{ 'is-active': mode === item.id }" type="button" @click="setMode(item.id)">
            <strong>{{ item.label }}</strong>
            <span>{{ item.desc }}</span>
          </button>
        </aside>
        <section class="work-area">
          <section class="hud" aria-live="polite">
            <div><span>最近输入</span><strong>{{ recentKey }}</strong></div>
            <div><span>得分</span><strong>{{ score }}</strong></div>
            <div><span>连续</span><strong>{{ streak }}</strong></div>
            <div><span>准确率</span><strong>{{ accuracy }}%</strong></div>
          </section>

          <section class="mode-panel" :class="{ 'is-active': mode === 'free' }">
            <div ref="floatStageRef" class="float-stage" aria-label="自由打字音效舞台"></div>
          </section>

          <section class="mode-panel" :class="{ 'is-active': mode === 'fleet' }">
            <canvas ref="fleetCanvasRef" class="game-canvas" aria-label="舰队字母游戏画布"></canvas>
            <div ref="fleetBannerRef" class="fleet-banner">按下船上的字母，大炮会发射火箭</div>
          </section>

          <section class="mode-panel study-panel" :class="{ 'is-active': mode === 'vocab' }">
            <div class="study-scene">
              <div class="study-meta">
                <span>{{ vocabIndexText }}</span>
                <div class="study-meta-actions">
                  <span>{{ vocabHint }}</span>
                  <div class="compact-toggle" role="group" aria-label="词库来源">
                    <button class="compact-button" :class="{ 'is-active': vocab.source === 'remote' }" type="button" @click="setVocabSource('remote')">线上</button>
                    <button class="compact-button" :class="{ 'is-active': vocab.source === 'local' }" type="button" @click="setVocabSource('local')">本地</button>
                  </div>
                  <button class="icon-button" type="button" title="编辑本地词汇" aria-label="编辑本地词汇" @click="openLocalEditor">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                  </button>
                </div>
              </div>
              <div class="study-controls">
                <div class="segmented" role="group" aria-label="词汇顺序">
                  <button class="segment" :class="{ 'is-active': vocab.order === 'sequence' }" type="button" @click="setVocabOrder('sequence')">顺序</button>
                  <button class="segment" :class="{ 'is-active': vocab.order === 'random' }" type="button" @click="setVocabOrder('random')">随机</button>
                </div>
                <div class="segmented" role="group" aria-label="词汇方向">
                  <button class="segment" :class="{ 'is-active': vocab.direction === 'zhToEn' }" type="button" @click="setVocabDirection('zhToEn')">中文到英文</button>
                  <button class="segment" :class="{ 'is-active': vocab.direction === 'enToZh' }" type="button" @click="setVocabDirection('enToZh')">英文到中文</button>
                </div>
                <div class="segmented" role="group" aria-label="词汇难度">
                  <button class="segment" :class="{ 'is-active': vocab.grade === 'all' }" type="button" @click="setVocabGrade('all')">全部</button>
                  <button class="segment" :class="{ 'is-active': vocab.grade === '低年级' }" type="button" @click="setVocabGrade('低年级')">低年级</button>
                  <button class="segment" :class="{ 'is-active': vocab.grade === '中年级' }" type="button" @click="setVocabGrade('中年级')">中年级</button>
                  <button class="segment" :class="{ 'is-active': vocab.grade === '高年级' }" type="button" @click="setVocabGrade('高年级')">高年级</button>
                </div>
              </div>
              <div class="study-target">{{ vocabQuestion.prompt || "..." }}</div>
              <div class="input-line">
                <span class="input-label-row">
                  <span>输入区</span>
                  <span class="poetry-actions">
                    <button class="hint-button" type="button" title="提示" aria-label="提示" @click.stop="showVocabHint">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 22h4M8.2 14.4A6 6 0 1 1 16 14.2c-.9.7-1.3 1.5-1.4 2.3H9.4c-.1-.8-.5-1.5-1.2-2.1Z" /></svg>
                    </button>
                    <button class="hint-button" type="button" title="跳过" aria-label="跳过" @click.stop="skipVocab">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l8-7-8-7ZM13 5v14l8-7-8-7Z" /></svg>
                    </button>
                  </span>
                </span>
                <label class="input-entry" :class="{ 'is-focused': focusedStudyInput === 'vocab' }" @click="focusVocabInput">
                  <div class="answer-slots" aria-hidden="true">
                    <span v-for="(slot, index) in vocabInputSlots" :key="`vocab-${index}`" class="answer-slot" :class="{ 'is-caret': slot.active }">{{ slot.text }}</span>
                  </div>
                  <input ref="wordInputRef" v-model="vocabInput" class="study-input-proxy" type="text" autocomplete="off" spellcheck="false" @focus="focusedStudyInput = 'vocab'" @blur="focusedStudyInput = ''" @keydown.enter.prevent="submitVocab">
                </label>
              </div>
              <div class="hint-answer" :class="{ 'is-active': vocabHintVisible }">{{ vocabAnswerText }}</div>
              <div class="study-result" :class="vocabResultClass">{{ vocabResult }}</div>
            </div>
          </section>

          <section class="mode-panel study-panel" :class="{ 'is-active': mode === 'poetry' }">
            <div class="study-scene">
              <div class="study-meta">
                <span>{{ poetryIndexText }}</span>
                <span>{{ poetryQuestion.source || poetryHint }}</span>
              </div>
              <div class="study-controls">
                <div class="segmented" role="group" aria-label="古诗文方向">
                  <button class="segment" :class="{ 'is-active': poetry.direction === 'next' }" type="button" @click="setPoetryDirection('next')">给上句写下句</button>
                  <button class="segment" :class="{ 'is-active': poetry.direction === 'prev' }" type="button" @click="setPoetryDirection('prev')">给下句写上句</button>
                </div>
                <div class="segmented" role="group" aria-label="古诗文难度">
                  <button class="segment" :class="{ 'is-active': poetry.grade === 'all' }" type="button" @click="setPoetryGrade('all')">全部</button>
                  <button class="segment" :class="{ 'is-active': poetry.grade === '低年级' }" type="button" @click="setPoetryGrade('低年级')">低年级</button>
                  <button class="segment" :class="{ 'is-active': poetry.grade === '中年级' }" type="button" @click="setPoetryGrade('中年级')">中年级</button>
                  <button class="segment" :class="{ 'is-active': poetry.grade === '高年级' }" type="button" @click="setPoetryGrade('高年级')">高年级</button>
                </div>
              </div>
              <div class="poetry-grid" aria-label="古诗题面">
                <div v-for="(char, index) in poetryQuestion.promptChars" :key="`${char}-${index}`" class="poetry-cell">
                  <span class="poetry-pinyin">{{ poetryQuestion.promptPinyin[index] }}</span>
                  <span class="poetry-hanzi">{{ char }}</span>
                </div>
              </div>
              <div class="input-line">
                <span class="input-label-row">
                  <span>输入区</span>
                  <span class="poetry-actions">
                    <button class="hint-button" type="button" title="提示" aria-label="提示" @click.stop="showPoetryHint">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 22h4M8.2 14.4A6 6 0 1 1 16 14.2c-.9.7-1.3 1.5-1.4 2.3H9.4c-.1-.8-.5-1.5-1.2-2.1Z" /></svg>
                    </button>
                    <button class="hint-button" type="button" title="跳过" aria-label="跳过" @click.stop="skipPoetry">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l8-7-8-7ZM13 5v14l8-7-8-7Z" /></svg>
                    </button>
                  </span>
                </span>
                <label class="input-entry" :class="{ 'is-focused': focusedStudyInput === 'poetry' }" @click="focusPoetryInput">
                  <div class="answer-slots" aria-hidden="true">
                    <span v-for="(slot, index) in poetryInputSlots" :key="`poetry-${index}`" class="answer-slot" :class="{ 'is-caret': slot.active }">{{ slot.text }}</span>
                  </div>
                  <input ref="poetryInputRef" v-model="poetryInput" class="study-input-proxy" type="text" autocomplete="off" spellcheck="false" @focus="focusedStudyInput = 'poetry'" @blur="focusedStudyInput = ''" @keydown.enter.prevent="submitPoetry">
                </label>
              </div>
              <div class="hint-answer" :class="{ 'is-active': poetryHintVisible }">{{ poetryQuestion.answer }}</div>
              <div class="study-result" :class="poetryResultClass">{{ poetryResult }}</div>
            </div>
          </section>
        </section>
      </section>
    </main>

    <div class="word-dialog" :hidden="!localEditorOpen" @click.self="localEditorOpen = false">
      <div class="word-dialog-box">
        <div class="word-dialog-head">
          <div>
            <h2>本地词汇</h2>
            <p>同一格内用空格分隔多个可匹配答案</p>
          </div>
          <button class="dialog-icon-button" type="button" aria-label="关闭" @click="localEditorOpen = false">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div class="local-word-table">
          <div class="local-word-row local-word-head">
            <span>中文</span>
            <span>英文</span>
            <span>操作</span>
          </div>
          <div v-for="(row, index) in localEditorRows" :key="index" class="local-word-row">
            <input v-model="row.中文" placeholder="你好 您好">
            <input v-model="row.英文" placeholder="hello hi">
            <button class="local-word-delete" type="button" @click="localEditorRows.splice(index, 1)">删除</button>
          </div>
        </div>
        <div class="word-dialog-actions">
          <button class="word-edit-button" type="button" @click="localEditorRows.push({ 中文: '', 英文: '' })">添加一行</button>
          <button class="word-source-button" type="button" @click="saveLocalEditor">保存并使用</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from "vue";
import { createFleetGame } from "./fleetGame.js";
import { createFreeTyping } from "./freeTyping.js";
import { playFeedback } from "./audio.js";
import {
  createChunkLoader,
  createPoetryLoader,
  getProgressKey,
  getRandomIndex,
  loadDefaultLocalWords,
  normalizeWord,
  readLocalWords,
  readProgress,
  saveLocalWords,
  splitAnswers,
  writeProgress
} from "./vocabStore.js";

const navItems = {
  game: [
    { id: "free", label: "自由打字", desc: "钢琴音效和漂浮字符" },
    { id: "fleet", label: "打字舰队", desc: "字母小船和火箭" }
  ],
  study: [
    { id: "vocab", label: "词汇", desc: "中英文对照练习" },
    { id: "poetry", label: "古诗文", desc: "上下句默写" }
  ]
};

const view = ref("home");
const section = ref("home");
const mode = ref("free");
const theme = ref("cyber");
const recentKey = ref("等待");
const score = ref(0);
const streak = ref(0);
const hits = ref(0);
const attempts = ref(0);
const progress = reactive(readProgress());
const vocabInput = ref("");
const vocabResult = ref("按 Enter 提交");
const vocabResultClass = ref("");
const vocabHintVisible = ref(false);
const focusedStudyInput = ref("");
const vocabQuestion = reactive({ prompt: "", answers: [], pinyin: "" });
const localEditorOpen = ref(false);
const localEditorRows = ref([]);
const poetryInput = ref("");
const poetryResult = ref("按 Enter 提交");
const poetryResultClass = ref("");
const poetryHintVisible = ref(false);
const poetryQuestion = reactive({ prompt: "", answer: "", source: "", promptPinyin: [], promptChars: [] });
const floatStageRef = ref(null);
const fleetCanvasRef = ref(null);
const fleetBannerRef = ref(null);
const wordInputRef = ref(null);
const poetryInputRef = ref(null);
let freeTyping = null;
let fleetGame = null;

const vocab = reactive({
  source: "remote",
  order: "sequence",
  direction: "zhToEn",
  grade: "all",
  words: [],
  localWords: [],
  chunkIndex: 0,
  itemIndex: 0,
  chunkCount: 0,
  total: 0,
  loader: createChunkLoader()
});

const poetry = reactive({
  direction: "next",
  grade: "all",
  items: [],
  chunkIndex: 0,
  itemIndex: 0,
  chunkCount: 0,
  total: 0,
  loader: createPoetryLoader()
});

const contextLabel = computed(() => {
  if (view.value === "home") return "选择一个入口开始";
  return section.value === "game" ? "游戏模式" : "学习模式";
});
const currentNavItems = computed(() => navItems[section.value] || []);
const accuracy = computed(() => attempts.value ? Math.round((hits.value / attempts.value) * 100) : 100);
const vocabIndexText = computed(() => {
  const indexText = `${Math.min(vocab.itemIndex + 1, Math.max(vocab.words.length, 1))} / ${vocab.words.length}`;
  return vocab.source === "remote" ? `第 ${vocab.chunkIndex + 1} / ${vocab.chunkCount || 1} 组 · ${indexText} · 共 ${vocab.total} 条` : indexText;
});
const vocabHint = computed(() => `${vocab.source === "remote" ? "线上词汇" : "本地词汇"} · ${vocab.order === "sequence" ? "顺序" : "随机"} · ${vocab.grade === "all" ? "全部" : vocab.grade}${vocabQuestion.pinyin ? ` · ${vocabQuestion.pinyin}` : ""}`);
const vocabAnswerText = computed(() => vocabQuestion.answers.join(" / "));
const vocabActiveAnswer = computed(() => getActiveAnswer(vocabInput.value, vocabQuestion.answers));
const vocabInputSlots = computed(() => createInputSlots(vocabInput.value, vocabActiveAnswer.value));
const poetryIndexText = computed(() => `第 ${poetry.chunkIndex + 1} / ${poetry.chunkCount || 1} 组 · ${Math.min(poetry.itemIndex + 1, Math.max(poetry.items.length, 1))} / ${poetry.items.length} · 共 ${poetry.total} 条`);
const poetryHint = computed(() => poetry.direction === "next" ? "给上句写下句" : "给下句写上句");
const poetryInputSlots = computed(() => createInputSlots(poetryInput.value, poetryQuestion.answer));

/**
 * 创建答案槽位。
 * @param {string} input 输入文本。
 * @param {string} answer 答案文本。
 * @returns {object[]} 槽位数据。
 */
function createInputSlots(input, answer) {
  const answerChars = Array.from(String(answer ?? "").replace(/[，。！？、\s]/g, ""));
  const inputChars = Array.from(String(input ?? "").replace(/[，。！？、\s]/g, ""));
  if (!answerChars.length) return [];
  const caretIndex = Math.min(inputChars.length, answerChars.length - 1);
  return answerChars.map((item, index) => ({
    text: inputChars[index] ?? "",
    active: index === caretIndex
  }));
}

/**
 * 读取当前答案。
 * @param {string} input 输入文本。
 * @param {string[]} answers 答案列表。
 * @returns {string} 当前答案。
 */
function getActiveAnswer(input, answers) {
  const value = normalizeAnswerText(input);
  if (!value) return answers[0] ?? "";
  const matched = answers.filter((answer) => isLoosePrefix(value, normalizeAnswerText(answer)));
  return matched.sort((a, b) => answerScore(a) - answerScore(b) || a.length - b.length)[0] ?? answers[0] ?? "";
}

/**
 * 判断宽松前缀。
 * @param {string} input 输入文本。
 * @param {string} answer 答案文本。
 * @returns {boolean} 是否匹配。
 */
function isLoosePrefix(input, answer) {
  if (answer.startsWith(input)) return true;
  let inputIndex = 0;
  for (const char of answer) {
    if (char === input[inputIndex]) inputIndex += 1;
    if (inputIndex >= input.length) return true;
  }
  return false;
}

/**
 * 计算答案排序分。
 * @param {string} value 答案文本。
 * @returns {number} 排序分。
 */
function answerScore(value) {
  let score = 0;
  if (/\s/.test(value)) score += 8;
  if (/^[A-Z]{2,}/.test(value)) score += 6;
  return score;
}

/**
 * 规范化答案文本。
 * @param {string} value 原始文本。
 * @returns {string} 规范化文本。
 */
function normalizeAnswerText(value) {
  return String(value ?? "").trim().toLowerCase().replace(/[，。！？、\s]/g, "");
}

/**
 * 聚焦词汇输入。
 * @returns {void}
 */
function focusVocabInput() {
  focusedStudyInput.value = "vocab";
  wordInputRef.value?.focus();
}

/**
 * 聚焦古诗输入。
 * @returns {void}
 */
function focusPoetryInput() {
  focusedStudyInput.value = "poetry";
  poetryInputRef.value?.focus();
}

/**
 * 处理学习输入按键。
 * @param {KeyboardEvent} event 键盘事件。
 * @param {object} inputRef 输入内容。
 * @param {Function} submit 提交函数。
 * @returns {void}
 */
function handleStudyInputKey(event, inputRef, submit) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === "Enter") {
    event.preventDefault();
    submit();
    return;
  }
  if (event.key === "Backspace") {
    event.preventDefault();
    inputRef.value = inputRef.value.slice(0, -1);
    return;
  }
  if (event.key.length === 1) {
    event.preventDefault();
    inputRef.value += event.key;
  }
}

/**
 * 切换主题。
 * @param {string} value 主题值。
 * @returns {void}
 */
function setTheme(value) {
  theme.value = value;
  document.body.dataset.theme = value;
}

/**
 * 更新统计。
 * @param {string} key 最近输入。
 * @param {boolean} success 是否成功。
 * @param {number} addScore 增加分数。
 * @returns {void}
 */
function updateStats(key, success, addScore) {
  recentKey.value = key;
  attempts.value += 1;
  if (success) {
    hits.value += 1;
    streak.value += 1;
    score.value += addScore;
    return;
  }
  streak.value = 0;
}

/**
 * 打开主分区。
 * @param {string} value 分区值。
 * @returns {void}
 */
function openSection(value) {
  section.value = value;
  mode.value = navItems[value][0].id;
  view.value = "workspace";
  nextTick(() => {
    if (mode.value === "fleet") fleetGame?.resize();
    if (mode.value === "vocab") focusVocabInput();
    if (mode.value === "poetry") focusPoetryInput();
  });
}

/**
 * 返回首页。
 * @returns {void}
 */
function goHome() {
  section.value = "home";
  view.value = "home";
}

/**
 * 切换模式。
 * @param {string} value 模式值。
 * @returns {void}
 */
function setMode(value) {
  mode.value = value;
  nextTick(() => {
    if (value === "fleet") fleetGame?.resize();
    if (value === "vocab") focusVocabInput();
    if (value === "poetry") focusPoetryInput();
  });
}

/**
 * 保存词汇进度。
 * @returns {void}
 */
function saveVocabProgress() {
  progress[getProgressKey(vocab)] = { chunkIndex: vocab.chunkIndex, itemIndex: vocab.itemIndex };
  writeProgress(progress);
}

/**
 * 恢复词汇进度。
 * @returns {void}
 */
function restoreVocabProgress() {
  const saved = progress[getProgressKey(vocab)];
  vocab.chunkIndex = saved?.chunkIndex ?? 0;
  vocab.itemIndex = saved?.itemIndex ?? 0;
}

/**
 * 加载词汇。
 * @returns {Promise<void>}
 */
async function loadVocabWords() {
  if (vocab.source === "local") {
    vocab.words = vocab.localWords;
    return;
  }
  vocab.words = filterVocabWords(await vocab.loader.loadChunk(vocab.chunkIndex));
  let guard = 0;
  while (!vocab.words.length && guard < vocab.chunkCount) {
    vocab.chunkIndex = await vocab.loader.getNextGradeChunk(vocab.chunkIndex, vocab.grade);
    vocab.itemIndex = 0;
    vocab.words = filterVocabWords(await vocab.loader.loadChunk(vocab.chunkIndex));
    guard += 1;
  }
}

/**
 * 筛选词汇。
 * @param {object[]} words 词汇列表。
 * @returns {object[]} 筛选结果。
 */
function filterVocabWords(words) {
  if (vocab.grade === "all") return words;
  return words.filter((item) => item.难度 === vocab.grade);
}

/**
 * 渲染词汇题。
 * @returns {Promise<void>}
 */
async function renderVocabQuestion() {
  await loadVocabWords();
  const item = vocab.words[Math.min(vocab.itemIndex, Math.max(vocab.words.length - 1, 0))];
  if (!item) {
    vocabQuestion.prompt = "暂无词汇";
    vocabQuestion.answers = [];
    vocabQuestion.pinyin = "";
    vocabHintVisible.value = false;
    return;
  }
  const prompts = vocab.direction === "zhToEn" ? item.中文 : item.英文;
  const answers = vocab.direction === "zhToEn" ? item.英文 : item.中文;
  vocabQuestion.prompt = prompts[Math.floor(Math.random() * prompts.length)] ?? "";
  vocabQuestion.answers = answers;
  vocabQuestion.pinyin = item.pinyin ?? "";
  vocabInput.value = "";
  vocabHintVisible.value = false;
  if (vocab.source === "remote" && vocab.itemIndex >= Math.max(0, vocab.words.length - 8)) {
    vocab.loader.preload(vocab.chunkIndex + 1);
  }
}

/**
 * 切换词汇来源。
 * @param {string} value 来源值。
 * @returns {Promise<void>}
 */
async function setVocabSource(value) {
  saveVocabProgress();
  vocab.source = value;
  restoreVocabProgress();
  await renderVocabQuestion();
}

/**
 * 切换词汇顺序。
 * @param {string} value 顺序值。
 * @returns {Promise<void>}
 */
async function setVocabOrder(value) {
  saveVocabProgress();
  vocab.order = value;
  restoreVocabProgress();
  await renderVocabQuestion();
}

/**
 * 切换词汇方向。
 * @param {string} value 方向值。
 * @returns {Promise<void>}
 */
async function setVocabDirection(value) {
  saveVocabProgress();
  vocab.direction = value;
  restoreVocabProgress();
  await renderVocabQuestion();
}

/**
 * 切换词汇难度。
 * @param {string} value 难度值。
 * @returns {Promise<void>}
 */
async function setVocabGrade(value) {
  saveVocabProgress();
  vocab.grade = value;
  if (vocab.source === "remote") {
    vocab.chunkIndex = await vocab.loader.getGradeStartChunk(value);
    vocab.itemIndex = 0;
  } else {
    restoreVocabProgress();
  }
  await renderVocabQuestion();
}

/**
 * 判断输入是否匹配。
 * @param {string} input 输入。
 * @param {string[]} answers 答案。
 * @returns {boolean} 是否匹配。
 */
function matchAnswer(input, answers) {
  const value = normalizeAnswerText(input);
  if (vocab.direction === "zhToEn") {
    return answers.some((answer) => {
      const normalized = normalizeAnswerText(answer);
      return value === normalized || isLoosePrefix(value, normalized);
    });
  }
  return answers.some((answer) => input.trim() === answer.trim());
}

/**
 * 前进到下一词汇。
 * @returns {Promise<void>}
 */
async function nextVocab() {
  if (vocab.order === "random") {
    vocab.itemIndex = getRandomIndex(vocab.words.length, vocab.itemIndex);
    saveVocabProgress();
    await renderVocabQuestion();
    return;
  }
  vocab.itemIndex += 1;
  if (vocab.source === "remote" && vocab.itemIndex >= vocab.words.length) {
    vocab.chunkIndex = await vocab.loader.getNextGradeChunk(vocab.chunkIndex, vocab.grade);
    vocab.itemIndex = 0;
  }
  saveVocabProgress();
  await renderVocabQuestion();
}

/**
 * 提交词汇。
 * @returns {Promise<void>}
 */
async function submitVocab() {
  const input = vocabInput.value.trim();
  const success = matchAnswer(input, vocabQuestion.answers);
  vocabResult.value = success ? "正确" : "未匹配";
  vocabResultClass.value = success ? "ok" : "bad";
  updateStats(input || "空", success, success ? 20 : 0);
  playFeedback(success);
  if (success) await nextVocab();
}

/**
 * 显示词汇提示。
 * @returns {void}
 */
function showVocabHint() {
  vocabHintVisible.value = false;
  requestAnimationFrame(() => {
    vocabHintVisible.value = true;
  });
}

/**
 * 跳过当前词汇。
 * @returns {Promise<void>}
 */
async function skipVocab() {
  vocabResult.value = "已跳过";
  vocabResultClass.value = "";
  await nextVocab();
}

/**
 * 打开本地编辑器。
 * @returns {void}
 */
function openLocalEditor() {
  localEditorRows.value = vocab.localWords.map((item) => ({ 中文: item.中文.join(" "), 英文: item.英文.join(" ") }));
  if (!localEditorRows.value.length) localEditorRows.value.push({ 中文: "", 英文: "" });
  localEditorOpen.value = true;
}

/**
 * 保存本地编辑器。
 * @returns {Promise<void>}
 */
async function saveLocalEditor() {
  const rows = localEditorRows.value
    .map((row) => ({ 中文: splitAnswers(row.中文), 英文: splitAnswers(row.英文) }))
    .filter((row) => row.中文.length && row.英文.length);
  vocab.localWords = saveLocalWords(rows).map(normalizeWord).filter(Boolean);
  vocab.source = "local";
  vocab.itemIndex = 0;
  localEditorOpen.value = false;
  await renderVocabQuestion();
}

/**
 * 加载古诗文。
 * @returns {Promise<void>}
 */
async function loadPoetry() {
  poetry.items = filterPoetryItems(await poetry.loader.loadChunk(poetry.chunkIndex));
  let guard = 0;
  while (!poetry.items.length && guard < poetry.chunkCount) {
    poetry.chunkIndex = await poetry.loader.getNextGradeChunk(poetry.chunkIndex, poetry.grade);
    poetry.itemIndex = 0;
    poetry.items = filterPoetryItems(await poetry.loader.loadChunk(poetry.chunkIndex));
    guard += 1;
  }
}

/**
 * 筛选古诗条目。
 * @param {object[]} items 原始条目。
 * @returns {object[]} 筛选结果。
 */
function filterPoetryItems(items) {
  if (poetry.grade === "all") return items;
  return items.filter((item) => item.难度 === poetry.grade);
}

/**
 * 渲染古诗文题。
 * @returns {void}
 */
function renderPoetryQuestion() {
  const item = poetry.items[poetry.itemIndex];
  if (!item) {
    poetryQuestion.prompt = "暂无古诗文";
    poetryQuestion.answer = "";
    poetryQuestion.source = "";
    poetryQuestion.promptPinyin = [];
    poetryQuestion.promptChars = [];
    return;
  }
  poetryQuestion.prompt = poetry.direction === "next" ? item.上句 : item.下句;
  poetryQuestion.answer = poetry.direction === "next" ? item.下句 : item.上句;
  poetryQuestion.promptPinyin = poetry.direction === "next" ? item.上句拼音 ?? [] : item.下句拼音 ?? [];
  poetryQuestion.promptChars = Array.from(poetryQuestion.prompt);
  poetryQuestion.source = `${item.标题 ?? "古诗文"} · ${item.作者 ?? "佚名"} · ${item.难度 ?? "全部"} · ${poetryHint.value}`;
  poetryInput.value = "";
  poetryHintVisible.value = false;
}

/**
 * 切换古诗文方向。
 * @param {string} value 方向值。
 * @returns {void}
 */
function setPoetryDirection(value) {
  poetry.direction = value;
  renderPoetryQuestion();
}

/**
 * 切换古诗文难度。
 * @param {string} value 难度值。
 * @returns {Promise<void>}
 */
async function setPoetryGrade(value) {
  poetry.grade = value;
  poetry.chunkIndex = await poetry.loader.getGradeStartChunk(value);
  poetry.itemIndex = 0;
  await loadPoetry();
  renderPoetryQuestion();
}

/**
 * 显示古诗提示。
 * @returns {void}
 */
function showPoetryHint() {
  poetryHintVisible.value = false;
  requestAnimationFrame(() => {
    poetryHintVisible.value = true;
  });
}

/**
 * 前进到下一首古诗。
 * @returns {Promise<void>}
 */
async function nextPoetry() {
  poetry.itemIndex += 1;
  if (poetry.itemIndex >= poetry.items.length) {
    poetry.chunkIndex = await poetry.loader.getNextGradeChunk(poetry.chunkIndex, poetry.grade);
    poetry.itemIndex = 0;
    await loadPoetry();
  }
  if (poetry.itemIndex >= Math.max(0, poetry.items.length - 8)) poetry.loader.preload(poetry.chunkIndex + 1);
  renderPoetryQuestion();
}

/**
 * 跳过当前古诗。
 * @returns {Promise<void>}
 */
async function skipPoetry() {
  poetryResult.value = "已跳过";
  poetryResultClass.value = "";
  await nextPoetry();
}

/**
 * 提交古诗文。
 * @returns {void}
 */
function submitPoetry() {
  const input = poetryInput.value.trim().replace(/[，。！？、\s]/g, "");
  const answer = poetryQuestion.answer.trim().replace(/[，。！？、\s]/g, "");
  const success = input === answer;
  poetryResult.value = success ? "正确" : "未匹配";
  poetryResultClass.value = success ? "ok" : "bad";
  updateStats(poetryInput.value || "空", success, success ? 20 : 0);
  playFeedback(success);
  if (success) {
    nextPoetry();
  }
}

/**
 * 处理全局键盘。
 * @param {KeyboardEvent} event 键盘事件。
 * @returns {void}
 */
function handleKey(event) {
  if (localEditorOpen.value || event.key === "F11") return;
  if (mode.value === "vocab") {
    focusedStudyInput.value = "vocab";
    handleStudyInputKey(event, vocabInput, submitVocab);
    return;
  }
  if (mode.value === "poetry") {
    focusedStudyInput.value = "poetry";
    handleStudyInputKey(event, poetryInput, submitPoetry);
    return;
  }
  event.preventDefault();
  if (mode.value === "free") freeTyping?.handleKey(event);
  if (mode.value === "fleet") fleetGame?.handleKey(event);
}

onMounted(async () => {
  setTheme(theme.value);
  freeTyping = createFreeTyping(floatStageRef.value, (key) => updateStats(key, true, 1));
  fleetGame = createFleetGame(fleetCanvasRef.value, fleetBannerRef.value, (key, success, addScore) => updateStats(key, success, addScore));
  const defaultWords = await loadDefaultLocalWords();
  vocab.localWords = readLocalWords(defaultWords);
  vocab.chunkCount = await vocab.loader.getChunkCount();
  vocab.total = await vocab.loader.getTotal();
  poetry.chunkCount = await poetry.loader.getChunkCount();
  poetry.total = await poetry.loader.getTotal();
  restoreVocabProgress();
  await renderVocabQuestion();
  await loadPoetry();
  renderPoetryQuestion();
  window.addEventListener("keydown", handleKey);
  window.addEventListener("resize", fleetGame.resize);
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKey);
  if (fleetGame) window.removeEventListener("resize", fleetGame.resize);
});
</script>
