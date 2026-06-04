const progressKey = "study-type-lab-progress";
const localWordsKey = "study-type-lab-local-vocab";
const vocabManifestUrl = "./data/vocab/manifest.json";
const poetryManifestUrl = "./data/poetry/manifest.json";
const maxLoadedChunks = 5;

/**
 * 读取进度。
 * @returns {object} 进度对象。
 */
export function readProgress() {
  try {
    return JSON.parse(window.localStorage.getItem(progressKey)) || {};
  } catch (error) {
    return {};
  }
}

/**
 * 保存进度。
 * @param {object} progress 进度对象。
 * @returns {void}
 */
export function writeProgress(progress) {
  window.localStorage.setItem(progressKey, JSON.stringify(progress));
}

/**
 * 切分答案文本。
 * @param {string|string[]} value 原始文本。
 * @returns {string[]} 答案列表。
 */
export function splitAnswers(value) {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value ?? "").split(/\s+/).map((item) => item.trim()).filter(Boolean);
}

/**
 * 规范化词汇。
 * @param {object} item 原始词汇。
 * @returns {object|null} 词汇对象。
 */
export function normalizeWord(item) {
  const zh = splitAnswers(item.中文);
  const en = splitAnswers(item.英文);
  if (!zh.length || !en.length) return null;
  return { 中文: zh, 英文: en, pinyin: item.pinyin ?? "", level: item.level ?? "", 难度: item.难度 ?? "全部" };
}

/**
 * 判断远程词汇是否适合练习。
 * @param {string[]} zh 中文列表。
 * @param {string[]} en 英文列表。
 * @returns {boolean} 是否适合。
 */
function isRemotePracticeWord(zh, en) {
  return zh.every((item) => /^[\u4e00-\u9fff]{2,4}$/.test(item)) && en.every((item) => !/\b(?:old\s+|erhua\s+)?variant of\b/i.test(item));
}

/**
 * 读取本地词汇。
 * @param {object[]} fallback 默认词汇。
 * @returns {object[]} 本地词汇。
 */
export function readLocalWords(fallback = []) {
  try {
    const saved = window.localStorage.getItem(localWordsKey);
    const source = saved ? JSON.parse(saved) : fallback;
    return source.map(normalizeWord).filter(Boolean);
  } catch (error) {
    return fallback.map(normalizeWord).filter(Boolean);
  }
}

/**
 * 保存本地词汇。
 * @param {object[]} words 词汇列表。
 * @returns {object[]} 保存后的词汇。
 */
export function saveLocalWords(words) {
  window.localStorage.setItem(localWordsKey, JSON.stringify(words));
  return words.map(normalizeWord).filter(Boolean);
}

/**
 * 加载默认本地词汇。
 * @returns {Promise<object[]>} 词汇列表。
 */
export async function loadDefaultLocalWords() {
  const response = await fetch("./data/words.json", { cache: "no-store" });
  const data = await response.json();
  return Array.isArray(data.words) ? data.words : [];
}

/**
 * 创建分片词库加载器。
 * @returns {object} 加载器。
 */
export function createChunkLoader() {
  const loaded = new Map();
  let manifest = null;

  /**
   * 加载词汇清单。
   * @returns {Promise<object>} 清单数据。
   */
  async function loadManifest() {
    if (manifest) return manifest;
    const response = await fetch(vocabManifestUrl, { cache: "no-store" });
    manifest = await response.json();
    return manifest;
  }

  /**
   * 读取分片数量。
   * @returns {Promise<number>} 分片数量。
   */
  async function getChunkCount() {
    const data = await loadManifest();
    return Array.isArray(data.chunks) ? data.chunks.length : 0;
  }

  /**
   * 读取词汇总量。
   * @returns {Promise<number>} 词汇总量。
   */
  async function getTotal() {
    const data = await loadManifest();
    return Number(data.total) || 0;
  }

  /**
   * 读取难度首个分片索引。
   * @param {string} grade 难度。
   * @returns {Promise<number>} 分片索引。
   */
  async function getGradeStartChunk(grade) {
    const data = await loadManifest();
    if (grade === "all") return 0;
    return Number(data.grades?.[grade]?.chunks?.[0]?.index) || 0;
  }

  /**
   * 读取下一个包含指定难度的分片索引。
   * @param {number} current 当前分片索引。
   * @param {string} grade 难度。
   * @returns {Promise<number>} 分片索引。
   */
  async function getNextGradeChunk(current, grade) {
    const data = await loadManifest();
    if (grade === "all") return (current + 1) % Math.max(data.chunks?.length ?? 1, 1);
    const chunks = data.grades?.[grade]?.chunks ?? [];
    const next = chunks.find((item) => item.index > current) ?? chunks[0];
    return Number(next?.index) || 0;
  }

  /**
   * 加载指定分片。
   * @param {number} chunkIndex 分片索引。
   * @returns {Promise<object[]>} 词汇列表。
   */
  async function loadChunk(chunkIndex) {
    if (loaded.has(chunkIndex)) return loaded.get(chunkIndex);
    const data = await loadManifest();
    const file = data.chunks?.[chunkIndex]?.file;
    if (!file) return [];
    const url = `./data/vocab/${file}`;
    const response = await fetch(url, { cache: "no-store" });
    const chunk = await response.json();
    const words = Array.isArray(chunk.words) ? chunk.words.map(normalizeWord).filter((item) => item && isRemotePracticeWord(item.中文, item.英文)) : [];
    loaded.set(chunkIndex, words);
    if (loaded.size > maxLoadedChunks) loaded.delete(loaded.keys().next().value);
    return words;
  }

  /**
   * 预加载指定分片。
   * @param {number} chunkIndex 分片索引。
   * @returns {void}
   */
  function preload(chunkIndex) {
    loadChunk(chunkIndex).catch(() => {});
  }

  return { getChunkCount, getGradeStartChunk, getNextGradeChunk, getTotal, loadChunk, preload };
}

/**
 * 创建古诗分片加载器。
 * @returns {object} 加载器。
 */
export function createPoetryLoader() {
  const loaded = new Map();
  let manifest = null;

  /**
   * 加载古诗清单。
   * @returns {Promise<object>} 清单数据。
   */
  async function loadManifest() {
    if (manifest) return manifest;
    const response = await fetch(poetryManifestUrl, { cache: "no-store" });
    manifest = await response.json();
    return manifest;
  }

  /**
   * 读取分片数量。
   * @returns {Promise<number>} 分片数量。
   */
  async function getChunkCount() {
    const data = await loadManifest();
    return Array.isArray(data.chunks) ? data.chunks.length : 0;
  }

  /**
   * 读取古诗总量。
   * @returns {Promise<number>} 古诗总量。
   */
  async function getTotal() {
    const data = await loadManifest();
    return Number(data.total) || 0;
  }

  /**
   * 读取难度首个分片索引。
   * @param {string} grade 难度。
   * @returns {Promise<number>} 分片索引。
   */
  async function getGradeStartChunk(grade) {
    const data = await loadManifest();
    if (grade === "all") return 0;
    return Number(data.grades?.[grade]?.chunks?.[0]?.index) || 0;
  }

  /**
   * 读取下一个包含指定难度的分片索引。
   * @param {number} current 当前分片索引。
   * @param {string} grade 难度。
   * @returns {Promise<number>} 分片索引。
   */
  async function getNextGradeChunk(current, grade) {
    const data = await loadManifest();
    if (grade === "all") return (current + 1) % Math.max(data.chunks?.length ?? 1, 1);
    const chunks = data.grades?.[grade]?.chunks ?? [];
    const next = chunks.find((item) => item.index > current) ?? chunks[0];
    return Number(next?.index) || 0;
  }

  /**
   * 加载指定分片。
   * @param {number} chunkIndex 分片索引。
   * @returns {Promise<object[]>} 古诗列表。
   */
  async function loadChunk(chunkIndex) {
    if (loaded.has(chunkIndex)) return loaded.get(chunkIndex);
    const data = await loadManifest();
    const file = data.chunks?.[chunkIndex]?.file;
    if (!file) return [];
    const response = await fetch(`./data/poetry/${file}`, { cache: "no-store" });
    const chunk = await response.json();
    const items = Array.isArray(chunk.items) ? chunk.items : [];
    loaded.set(chunkIndex, items);
    if (loaded.size > maxLoadedChunks) loaded.delete(loaded.keys().next().value);
    return items;
  }

  /**
   * 预加载指定分片。
   * @param {number} chunkIndex 分片索引。
   * @returns {void}
   */
  function preload(chunkIndex) {
    loadChunk(chunkIndex).catch(() => {});
  }

  return { getChunkCount, getGradeStartChunk, getNextGradeChunk, getTotal, loadChunk, preload };
}

/**
 * 获取进度键。
 * @param {object} options 选项。
 * @returns {string} 进度键。
 */
export function getProgressKey(options) {
  return `vocab:${options.source}:${options.order}:${options.direction}:${options.grade ?? "all"}`;
}

/**
 * 生成随机索引。
 * @param {number} length 总长度。
 * @param {number} current 当前索引。
 * @returns {number} 随机索引。
 */
export function getRandomIndex(length, current) {
  if (length <= 1) return 0;
  let next = current;
  while (next === current) {
    next = Math.floor(Math.random() * length);
  }
  return next;
}
