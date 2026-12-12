// إيموجي أبل كصور حتى تظهر بنفس الشكل على كل الأجهزة (ويندوز، أندرويد، ماك)
(function () {
  const M = {"📕": "1f4d5", "🏅": "1f3c5", "👌": "1f44c", "👍": "1f44d", "🚀": "1f680", "🏋️": "1f3cb-fe0f", "🏋": "1f3cb-fe0f", "📆": "1f4c6", "🌟": "1f31f", "📂": "1f4c2", "👑": "1f451", "🎓": "1f393", "🖍️": "1f58d-fe0f", "🖍": "1f58d-fe0f", "➖": "2796", "💾": "1f4be", "🗑️": "1f5d1-fe0f", "🗑": "1f5d1-fe0f", "🧽": "1f9fd", "✍️": "270d-fe0f", "✍": "270d-fe0f", "📘": "1f4d8", "🗂️": "1f5c2-fe0f", "📊": "1f4ca", "📝": "1f4dd", "🔖": "1f516", "🧑‍🎓": "1f9d1-200d-1f393", "📌": "1f4cc", "🟢": "1f7e2", "🟡": "1f7e1", "🔴": "1f534", "🎲": "1f3b2", "🎯": "1f3af", "🏆": "1f3c6", "🔒": "1f512", "✏️": "270f-fe0f", "🏁": "1f3c1", "🧪": "1f9ea", "💡": "1f4a1", "📖": "1f4d6", "🔍": "1f50d", "👀": "1f440", "🎉": "1f389", "❌": "274c", "💪": "1f4aa", "✅": "2705", "🔁": "1f501", "⚠️": "26a0-fe0f", "⏱": "23f1-fe0f", "📋": "1f4cb", "🟩": "1f7e9", "⬜": "2b1c", "🟧": "1f7e7", "⏰": "23f0", "👏": "1f44f", "🌱": "1f331", "⬆️": "2b06-fe0f", "📚": "1f4da", "⭐": "2b50", "⚖️": "2696-fe0f", "⚡": "26a1", "🐢": "1f422", "⌛": "231b", "⏭️": "23ed-fe0f", "🔥": "1f525", "🤔": "1f914", "📈": "1f4c8", "🧠": "1f9e0", "🔢": "1f522", "🧭": "1f9ed", "⚪": "26aa", "💎": "1f48e", "➗": "2797", "🧩": "1f9e9", "🔟": "1f51f", "🔸": "1f538", "✳️": "2733-fe0f", "🎚️": "1f39a-fe0f", "📏": "1f4cf", "🪜": "1fa9c", "🧬": "1f9ec", "🔄": "1f504", "📦": "1f4e6", "✖️": "2716-fe0f", "🔣": "1f523", "🍰": "1f370", "📉": "1f4c9", "🔺": "1f53a", "🗺️": "1f5fa-fe0f", "💯": "1f4af", "🥧": "1f967", "💰": "1f4b0", "➕": "2795", "🟰": "1f7f0", "🧮": "1f9ee", "🗣️": "1f5e3-fe0f", "🔗": "1f517", "🎁": "1f381", "⚽": "26bd", "🌳": "1f333", "✂️": "2702-fe0f", "🕰️": "1f570-fe0f", "🔀": "1f500", "🔲": "1f532", "🚗": "1f697", "↔️": "2194-fe0f", "🏃": "1f3c3", "🛞": "1f6de", "📍": "1f4cd", "📐": "1f4d0", "🛤️": "1f6e4-fe0f", "↗️": "2197-fe0f", "🚫": "1f6ab", "⬛": "2b1b", "🔷": "1f537", "🎨": "1f3a8", "⭕": "2b55", "🍕": "1f355", "🧊": "1f9ca", "🥫": "1f96b", "↪️": "21aa-fe0f", "🎚": "1f39a-fe0f", "🕰": "1f570-fe0f", "🗂": "1f5c2-fe0f", "🗣": "1f5e3-fe0f", "🗺": "1f5fa-fe0f", "🛤": "1f6e4-fe0f", "↗": "2197-fe0f", "↪": "21aa-fe0f", "⏭": "23ed-fe0f", "⏱️": "23f1-fe0f", "⚖": "2696-fe0f", "⚠": "26a0-fe0f", "✂": "2702-fe0f", "✏": "270f-fe0f", "✖": "2716-fe0f", "✳": "2733-fe0f", "⬆": "2b06-fe0f"};
  const keys = Object.keys(M).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const RX = new RegExp(keys.join('|'), 'g');
  const SKIP = { SCRIPT: 1, STYLE: 1, TITLE: 1, TEXTAREA: 1, INPUT: 1, OPTION: 1 };
  function fix(node) {
    const t = node.nodeValue; RX.lastIndex = 0;
    if (!t || !RX.test(t)) return;
    const p = node.parentNode; if (!p || SKIP[p.nodeName]) return;
    const f = document.createDocumentFragment(); let last = 0; RX.lastIndex = 0; let m;
    while ((m = RX.exec(t))) {
      if (m.index > last) f.appendChild(document.createTextNode(t.slice(last, m.index)));
      const im = document.createElement('img');
      im.className = 'emj'; im.src = 'emoji/' + M[m[0]] + '.png'; im.alt = m[0]; im.draggable = false;
      f.appendChild(im); last = m.index + m[0].length;
    }
    if (last < t.length) f.appendChild(document.createTextNode(t.slice(last)));
    p.replaceChild(f, node);
  }
  function walk(root) {
    if (root.nodeType === 3) return fix(root);
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(fix);
  }
  walk(document.body);
  new MutationObserver((ms) => ms.forEach((m) => {
    if (m.type === 'characterData') fix(m.target);
    else m.addedNodes.forEach(walk);
  })).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
