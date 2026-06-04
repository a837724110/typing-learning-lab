import { playPianoNote } from "./audio.js";

const keyboardOrder = "1234567890qwertyuiopasdfghjklzxcvbnm";

/**
 * 创建自由打字模式控制器。
 * @param {HTMLElement} stage 舞台节点。
 * @param {Function} onInput 输入回调。
 * @returns {object} 控制器。
 */
export function createFreeTyping(stage, onInput) {
  /**
   * 获取键盘顺序音阶索引。
   * @param {KeyboardEvent} event 键盘事件。
   * @returns {number} 音阶索引。
   */
  function getKeyboardNoteIndex(event) {
    const key = String(event.key ?? "").toLowerCase();
    const index = keyboardOrder.indexOf(key);
    if (index >= 0) return index;
    return Math.max(0, event.code?.charCodeAt(event.code.length - 1) ?? 0);
  }

  /**
   * 创建漂浮字符。
   * @param {string} text 显示文本。
   * @returns {void}
   */
  function spawn(text) {
    const node = document.createElement("div");
    const hue = Math.round(Math.random() * 170 + 170);
    node.className = "float-char";
    node.textContent = text;
    node.style.left = `${Math.random() * Math.max(40, stage.clientWidth - 90) + 20}px`;
    node.style.color = `hsl(${hue} 100% 75%)`;
    node.style.setProperty("--dx", `${Math.random() * 44 - 22}px`);
    node.style.setProperty("--drift", `${Math.random() * 180 - 90}px`);
    node.style.setProperty("--stage-height", `${stage.clientHeight || window.innerHeight}px`);
    node.style.setProperty("--life", `${Math.random() * 3 + 7}s`);
    stage.appendChild(node);
    node.addEventListener("animationend", () => node.remove(), { once: true });
  }

  /**
   * 处理按键。
   * @param {KeyboardEvent} event 键盘事件。
   * @returns {void}
   */
  function handleKey(event) {
    const text = event.key.length === 1 ? event.key : event.key.toUpperCase();
    spawn(text);
    playPianoNote(getKeyboardNoteIndex(event));
    onInput(text);
  }

  return { handleKey };
}
