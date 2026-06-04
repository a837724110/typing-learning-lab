import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import cedict from "cc-cedict";
import * as OpenCC from "opencc-js";
import { pinyin } from "pinyin-pro";

const rootDir = path.resolve(import.meta.dirname, "..");
const chunkSize = 30;
const hskDir = path.join(rootDir, "output", "hsk-vocabulary", "hsk-vocab-json");
const poetryPackageJsonDir = path.join(rootDir, "node_modules", "chinese-poetry", "chinese-poetry", "json");
const outputVocabDir = path.join(rootDir, "public", "data", "vocab");
const outputPoetryDir = path.join(rootDir, "public", "data", "poetry");
const maxVocabItems = 10000;
const maxPoetryItems = 10000;
const toSimplified = OpenCC.Converter({ from: "tw", to: "cn" });
const primaryPoetryList = [
  ["咏鹅", ["白毛浮绿水", "红掌拨清波"]],
  ["江南", ["江南可采莲", "莲叶何田田"]],
  ["画", ["远看山有色", "近听水无声"]],
  ["悯农", ["锄禾日当午", "汗滴禾下土", "春种一粒粟", "秋收万颗子"]],
  ["古朗月行", ["小时不识月", "呼作白玉盘"]],
  ["风", ["解落三秋叶", "能开二月花"]],
  ["春晓", ["春眠不觉晓", "处处闻啼鸟"]],
  ["赠汪伦", ["李白乘舟将欲行", "忽闻岸上踏歌声"]],
  ["静夜思", ["床前明月光", "疑是地上霜", "举头望明月", "低头思故乡"]],
  ["寻隐者不遇", ["松下问童子", "言师采药去"]],
  ["池上", ["小娃撑小艇", "偷采白莲回"]],
  ["小池", ["泉眼无声惜细流", "树阴照水爱晴柔"]],
  ["画鸡", ["头上红冠不用裁", "满身雪白走将来"]],
  ["梅花", ["墙角数枝梅", "凌寒独自开"]],
  ["小儿垂钓", ["蓬头稚子学垂纶", "侧坐莓苔草映身"]],
  ["登鹳雀楼", ["白日依山尽", "黄河入海流"]],
  ["望庐山瀑布", ["日照香炉生紫烟", "遥看瀑布挂前川"]],
  ["夜宿山寺", ["危楼高百尺", "手可摘星辰"]],
  ["敕勒歌", ["敕勒川", "阴山下"]],
  ["村居", ["草长莺飞二月天", "拂堤杨柳醉春烟"]],
  ["咏柳", ["碧玉妆成一树高", "万条垂下绿丝绦"]],
  ["所见", ["牧童骑黄牛", "歌声振林樾"]],
  ["江雪", ["千山鸟飞绝", "万径人踪灭"]],
  ["绝句", ["两个黄鹂鸣翠柳", "一行白鹭上青天", "迟日江山丽", "春风花草香"]],
  ["山行", ["远上寒山石径斜", "白云生处有人家"]],
  ["清明", ["清明时节雨纷纷", "路上行人欲断魂"]],
  ["九月九日忆山东兄弟", ["独在异乡为异客", "每逢佳节倍思亲"]],
  ["望天门山", ["天门中断楚江开", "碧水东流至此回"]],
  ["饮湖上初晴后雨", ["水光潋滟晴方好", "山色空蒙雨亦奇"]],
  ["题西林壁", ["横看成岭侧成峰", "远近高低各不同"]],
  ["游子吟", ["慈母手中线", "游子身上衣"]],
  ["枫桥夜泊", ["月落乌啼霜满天", "江枫渔火对愁眠"]],
  ["早发白帝城", ["朝辞白帝彩云间", "千里江陵一日还"]],
  ["芙蓉楼送辛渐", ["寒雨连江夜入吴", "平明送客楚山孤"]],
  ["鹿柴", ["空山不见人", "但闻人语响"]],
  ["出塞", ["秦时明月汉时关", "万里长征人未还"]],
  ["凉州词", ["黄河远上白云间", "一片孤城万仞山", "葡萄美酒夜光杯", "欲饮琵琶马上催"]],
  ["示儿", ["死去元知万事空", "但悲不见九州同"]],
  ["题临安邸", ["山外青山楼外楼", "西湖歌舞几时休"]],
  ["己亥杂诗", ["九州生气恃风雷", "万马齐喑究可哀"]],
  ["石灰吟", ["千锤万凿出深山", "烈火焚烧若等闲"]],
  ["竹石", ["咬定青山不放松", "立根原在破岩中"]],
  ["泊船瓜洲", ["京口瓜洲一水间", "钟山只隔数重山"]],
  ["书湖阴先生壁", ["茅檐长扫净无苔", "花木成畦手自栽"]],
  ["夏日绝句", ["生当作人杰", "死亦为鬼雄"]],
  ["观书有感", ["半亩方塘一鉴开", "天光云影共徘徊"]],
  ["游园不值", ["应怜屐齿印苍苔", "小扣柴扉久不开"]]
];
const primaryPoetryAuthors = new Map([
  ["咏鹅", "骆宾王"],
  ["江南", "汉乐府"],
  ["画", "王维"],
  ["悯农", "李绅"],
  ["古朗月行", "李白"],
  ["风", "李峤"],
  ["春晓", "孟浩然"],
  ["赠汪伦", "李白"],
  ["静夜思", "李白"],
  ["寻隐者不遇", "贾岛"],
  ["池上", "白居易"],
  ["小池", "杨万里"],
  ["画鸡", "唐寅"],
  ["梅花", "王安石"],
  ["小儿垂钓", "胡令能"],
  ["登鹳雀楼", "王之涣"],
  ["望庐山瀑布", "李白"],
  ["夜宿山寺", "李白"],
  ["敕勒歌", "北朝民歌"],
  ["村居", "高鼎"],
  ["咏柳", "贺知章"],
  ["所见", "袁枚"],
  ["江雪", "柳宗元"],
  ["绝句", "杜甫"],
  ["山行", "杜牧"],
  ["清明", "杜牧"],
  ["九月九日忆山东兄弟", "王维"],
  ["望天门山", "李白"],
  ["饮湖上初晴后雨", "苏轼"],
  ["题西林壁", "苏轼"],
  ["游子吟", "孟郊"],
  ["枫桥夜泊", "张继"],
  ["早发白帝城", "李白"],
  ["芙蓉楼送辛渐", "王昌龄"],
  ["鹿柴", "王维"],
  ["出塞", "王昌龄"],
  ["凉州词", "王翰"],
  ["示儿", "陆游"],
  ["题临安邸", "林升"],
  ["己亥杂诗", "龚自珍"],
  ["石灰吟", "于谦"],
  ["竹石", "郑燮"],
  ["泊船瓜洲", "王安石"],
  ["书湖阴先生壁", "王安石"],
  ["夏日绝句", "李清照"],
  ["观书有感", "朱熹"],
  ["游园不值", "叶绍翁"]
]);

/**
 * 读取 JSON 文件。
 * @param {string} filePath 文件路径。
 * @returns {Promise<unknown>} JSON 数据。
 */
async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, "utf8"));
}

/**
 * 写入 JSON 文件。
 * @param {string} filePath 文件路径。
 * @param {unknown} data JSON 数据。
 * @returns {Promise<void>}
 */
async function writeJson(filePath, data) {
  await writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

/**
 * 拆分数组。
 * @param {unknown[]} items 原始数组。
 * @returns {unknown[][]} 分片数组。
 */
function chunkItems(items) {
  const chunks = [];
  for (let index = 0; index < items.length; index += chunkSize) {
    chunks.push(items.slice(index, index + chunkSize));
  }
  return chunks;
}

/**
 * 格式化分片文件名。
 * @param {number} index 分片索引。
 * @returns {string} 文件名。
 */
function chunkName(index) {
  return `chunk-${String(index + 1).padStart(4, "0")}.json`;
}

/**
 * 重建输出目录。
 * @param {string} dirPath 目录路径。
 * @returns {Promise<void>}
 */
async function resetDir(dirPath) {
  await rm(dirPath, { recursive: true, force: true });
  await mkdir(dirPath, { recursive: true });
}

/**
 * 清洗英文释义。
 * @param {string[]} translations 释义列表。
 * @returns {string[]} 英文答案。
 */
function cleanTranslations(translations) {
  return translations
    .map((item) => String(item).replace(/\[[^\]]+\]/g, "").replace(/\([^)]*\)/g, "").replace(/CL:.*/g, "").trim())
    .map((item) => item.replace(/^to\s+/i, "").replace(/\s+/g, " "))
    .filter((item) => item && /[a-z]/i.test(item) && !isDictionaryMeta(item) && item.length <= 24)
    .sort((a, b) => answerScore(a) - answerScore(b) || a.length - b.length)
    .slice(0, 5);
}

/**
 * 判断是否为词典元信息。
 * @param {string} value 英文释义。
 * @returns {boolean} 是否为元信息。
 */
function isDictionaryMeta(value) {
  return /\b(?:old\s+|erhua\s+)?variant of\b/i.test(value);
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
 * 转换数字声调拼音。
 * @param {string} value 原始拼音。
 * @returns {string} 拼音。
 */
function formatCedictPinyin(value) {
  return value.replace(/\d/g, "").replace(/u:/g, "ü").toLowerCase();
}

/**
 * 判断词汇是否适合练习。
 * @param {string} text 中文词汇。
 * @returns {boolean} 是否适合。
 */
function isPracticeWord(text) {
  return /^[\u4e00-\u9fff]{2,4}$/.test(text);
}

/**
 * 计算词汇难度。
 * @param {string[]} english 英文答案。
 * @returns {string} 难度。
 */
function vocabGrade(english) {
  const first = english[0] ?? "";
  const wordCount = first.split(/\s+/).filter(Boolean).length;
  if (first.length <= 8 && wordCount <= 1) return "低年级";
  if (first.length <= 14 && wordCount <= 2) return "中年级";
  return "高年级";
}

/**
 * 生成分片难度索引。
 * @param {object[][]} chunks 分片数据。
 * @returns {object} 难度索引。
 */
function buildGradeIndex(chunks) {
  const grades = {};
  chunks.forEach((chunk, index) => {
    chunk.forEach((item) => {
      const key = item.难度 ?? "全部";
      if (!grades[key]) grades[key] = { total: 0, chunks: [] };
      grades[key].total += 1;
    });
    Object.keys(grades).forEach((key) => {
      const count = chunk.filter((item) => item.难度 === key).length;
      if (count) grades[key].chunks.push({ index, file: chunkName(index), count });
    });
  });
  return grades;
}

/**
 * 生成词汇分片。
 * @returns {Promise<object>} manifest 数据。
 */
async function buildVocab() {
  const files = (await readdir(hskDir)).filter((file) => file.endsWith(".json")).sort();
  const words = [];
  const used = new Set();
  for (const file of files) {
    const level = Number(file.match(/\d+/)?.[0] ?? 0);
    const list = await readJson(path.join(hskDir, file));
    list.forEach((item) => {
      const english = cleanTranslations(item.translations ?? []);
      if (!item.hanzi || !isPracticeWord(item.hanzi) || !english.length) return;
      used.add(item.hanzi);
      words.push({
        中文: [item.hanzi],
        英文: english,
        pinyin: item.pinyin ?? "",
        level: level ? `HSK ${level}` : "",
        难度: vocabGrade(english)
      });
    });
  }
  const cedictWords = Object.keys(cedict.data.simplified).sort((a, b) => a.length - b.length || a.localeCompare(b, "zh-Hans-CN"));
  for (const word of cedictWords) {
    if (words.length >= maxVocabItems) break;
    if (used.has(word) || !isPracticeWord(word)) continue;
    const result = cedict.getBySimplified(word, null, { asObject: false, allowVariants: false });
    const entry = result.find((item) => item.simplified === word && !item.is_variant);
    const english = cleanTranslations(entry?.english ?? []);
    if (!entry || !english.length) continue;
    used.add(word);
    words.push({
      中文: [word],
      英文: english,
      pinyin: formatCedictPinyin(entry.pinyin ?? ""),
      level: "CEDICT",
      难度: vocabGrade(english)
    });
  }
  await resetDir(outputVocabDir);
  const chunks = chunkItems(words);
  await Promise.all(chunks.map((items, index) => writeJson(path.join(outputVocabDir, chunkName(index)), { words: items })));
  const grades = buildGradeIndex(chunks);
  const manifest = {
    source: "clem109/hsk-vocabulary",
    license: "MIT",
    chunkSize,
    total: words.length,
    grades,
    chunks: chunks.map((items, index) => ({ file: chunkName(index), count: items.length }))
  };
  await writeJson(path.join(outputVocabDir, "manifest.json"), manifest);
  return manifest;
}

/**
 * 生成句子拼音。
 * @param {string} text 汉字句子。
 * @returns {string[]} 拼音列表。
 */
function linePinyin(text) {
  return pinyin(text.replace(/[，。！？、；：]/g, ""), { toneType: "symbol", type: "array" });
}

/**
 * 生成小学常见古诗条目。
 * @returns {object[]} 古诗上下句。
 */
function buildPrimaryPoetryItems() {
  return primaryPoetryList.flatMap(([title, lines]) => {
    const items = [];
    for (let index = 0; index < lines.length - 1; index += 2) {
      const first = lines[index];
      const second = lines[index + 1];
      items.push({
        标题: title,
        作者: primaryPoetryAuthors.get(title) ?? "佚名",
        上句: first,
        下句: second,
        上句拼音: linePinyin(first),
        下句拼音: linePinyin(second),
        难度: "低年级"
      });
    }
    return items;
  });
}

/**
 * 拆分句子中的短句。
 * @param {string} text 原始句子。
 * @returns {string[]} 短句数组。
 */
function splitPoetryParts(text) {
  return text
    .split(/[，。！？、；：]/)
    .map((item) => toSimplified(item).trim())
    .filter((item) => /^[\u4e00-\u9fff]{3,12}$/.test(item));
}

/**
 * 计算古诗难度。
 * @param {string} first 上句。
 * @param {string} second 下句。
 * @param {string} title 标题。
 * @returns {string} 难度。
 */
function poetryGrade(first, second, title) {
  if (primaryPoetryRank(title, first, second) < Number.POSITIVE_INFINITY) return "低年级";
  const maxLength = Math.max(first.length, second.length);
  if (maxLength <= 7) return "中年级";
  return "高年级";
}

/**
 * 计算小学常见古诗排序。
 * @param {string} title 标题。
 * @param {string} first 上句。
 * @param {string} second 下句。
 * @returns {number} 排序值。
 */
function primaryPoetryRank(title, first, second) {
  const line = `${first}${second}`;
  for (let index = 0; index < primaryPoetryList.length; index += 1) {
    const [targetTitle, needles] = primaryPoetryList[index];
    if (title !== targetTitle && !title.includes(targetTitle) && !targetTitle.includes(title)) continue;
    if (needles.some((needle) => line.includes(needle))) return index;
  }
  return Number.POSITIVE_INFINITY;
}

/**
 * 清洗古诗句子。
 * @param {string} text 原始句子。
 * @returns {string} 句子。
 */
function cleanPoetryLine(text) {
  return String(text ?? "").replace(/[「」『』《》]/g, "").trim();
}

/**
 * 读取古诗包条目。
 * @returns {Promise<object[]>} 古诗上下句。
 */
async function collectPoetryItems() {
  const files = (await readdir(poetryPackageJsonDir))
    .filter((file) => /^poet\.(tang|song)\.\d+\.json$/.test(file) || file === "唐诗三百首.json")
    .sort((a, b) => {
      const score = (file) => file === "唐诗三百首.json" ? -1 : Number(file.match(/\d+/)?.[0] ?? 0);
      return score(a) - score(b);
    });
  const items = [];
  const primaryItems = buildPrimaryPoetryItems();
  const generalItems = [];
  const usedLines = new Set(primaryItems.map((item) => `${item.标题}:${item.上句}:${item.下句}`));
  for (const file of files) {
    const poems = await readJson(path.join(poetryPackageJsonDir, file));
    for (const poem of poems) {
      const title = toSimplified(poem.title ?? "古诗文");
      const lines = (poem.paragraphs ?? []).flatMap((line) => splitPoetryParts(cleanPoetryLine(line)));
      for (let index = 0; index < lines.length - 1; index += 2) {
        const first = lines[index];
        const second = lines[index + 1];
        if (!first || !second) continue;
        const primaryRank = primaryPoetryRank(title, first, second);
        if (primaryRank < Number.POSITIVE_INFINITY || usedLines.has(`${title}:${first}:${second}`)) continue;
        if (generalItems.length >= maxPoetryItems) continue;
        const item = {
          标题: title,
          作者: toSimplified(poem.author ?? "佚名"),
          上句: first,
          下句: second,
          上句拼音: linePinyin(first),
          下句拼音: linePinyin(second),
          难度: poetryGrade(first, second, title)
        };
        generalItems.push(item);
      }
    }
  }
  items.push(...primaryItems, ...generalItems);
  return items.slice(0, maxPoetryItems);
}

/**
 * 生成古诗分片。
 * @returns {Promise<object>} manifest 数据。
 */
async function buildPoetry() {
  const items = await collectPoetryItems();
  await resetDir(outputPoetryDir);
  const chunks = chunkItems(items);
  await Promise.all(chunks.map((chunk, index) => writeJson(path.join(outputPoetryDir, chunkName(index)), { items: chunk })));
  const grades = {};
  chunks.forEach((chunk, index) => {
    chunk.forEach((item) => {
      const key = item.难度 ?? "全部";
      if (!grades[key]) grades[key] = { total: 0, chunks: [] };
      grades[key].total += 1;
    });
    Object.keys(grades).forEach((key) => {
      const count = chunk.filter((item) => item.难度 === key).length;
      if (count) grades[key].chunks.push({ index, file: chunkName(index), count });
    });
  });
  const manifest = {
    source: "chinese-poetry",
    license: "MIT",
    chunkSize,
    total: items.length,
    grades,
    chunks: chunks.map((chunk, index) => ({ file: chunkName(index), count: chunk.length }))
  };
  await writeJson(path.join(outputPoetryDir, "manifest.json"), manifest);
  return manifest;
}

const vocab = await buildVocab();
const poetry = await buildPoetry();
console.log(JSON.stringify({ vocab: vocab.total, poetry: poetry.total, chunkSize }, null, 2));
