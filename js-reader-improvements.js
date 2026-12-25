'use strict';

// OCR accuracy fixes for the copied v77 build.
function ocrMarkNoise(o) {
  if (!o || !Array.isArray(o.words) || !o.words.length) return;
  const hs = o.words.map(w => w.y1 - w.y0).sort((a, b) => a - b);
  const medianHeight = hs[hs.length >> 1] || 10;

  o.words.forEach(w => {
    if (w.ed || w.keep) {
      w.noise = false;
      return;
    }

    const text = w.t0 || w.t || '';
    const lettersOrNumbers = (text.match(/[\p{L}\p{N}]/gu) || []).length;
    const height = w.y1 - w.y0;
    const digitText = /\d/.test(text);

    // Preserve low-confidence text. Mark only clearly isolated garbage.
    w.noise = false;
    if (lettersOrNumbers === 0) {
      w.noise = text.length > 3 && w.c < 20;
    } else if (digitText) {
      w.noise = text.length <= 2 && w.c < 12;
    } else if (text.length >= 4) {
      w.noise = w.c < 15 && (lettersOrNumbers / text.length < 0.45);
    } else if (text.length <= 2) {
      w.noise = w.c < 12 && height < medianHeight * 0.35;
    }

    if (/\d{3,}/.test(text)) w.noise = false;
  });
}

function ocrMergeSplitNumbers(o) {
  if (!o || !Array.isArray(o.words)) return;
  const visible = o.words.filter(w => !w.noise).sort((a, b) => a.ln - b.ln || a.x0 - b.x0);
  const hs = visible.map(w => w.y1 - w.y0).sort((a, b) => a - b);
  const medianHeight = hs[hs.length >> 1] || 10;
  const removed = new Set();

  for (let i = 1; i < visible.length; i++) {
    const left = visible[i - 1];
    const right = visible[i];
    if (left.ln !== right.ln) continue;
    if (/[A-Za-z\u0980-\u09FF]/.test(left.t + right.t)) continue;
    if (!/^\d+$/.test(left.t) || !/^\d+$/.test(right.t)) continue;

    const gap = right.x0 - left.x1;
    if (gap < -0.15 * medianHeight || gap > 0.25 * medianHeight) continue;

    left.t += right.t;
    left.t0 = (left.t0 || '') + (right.t0 || right.t);
    left.x1 = Math.max(left.x1, right.x1);
    left.y0 = Math.min(left.y0, right.y0);
    left.y1 = Math.max(left.y1, right.y1);
    left.c = Math.min(left.c, right.c);
    removed.add(right);
  }

  if (removed.size) o.words = o.words.filter(w => !removed.has(w));
}

// More reliable text extraction for PDFs whose PDF.js items use transformed coordinates.
function pageParagraphs(page) {
  if (!page) return [];
  return page.getTextContent().then(tc => {
    const items = tc.items
      .filter(item => typeof item.str === 'string' && item.str.trim())
      .map(item => {
        const tx = item.transform || [10, 0, 0, 10, 0, 0];
        return {
          text: item.str.replace(/[ \t]+/g, ' ').trim(),
          x: Number(tx[4]) || 0,
          y: Number(tx[5]) || 0,
          height: Math.max(6, item.height || Math.abs(tx[3]) || 10)
        };
      })
      .sort((a, b) => b.y - a.y || a.x - b.x);

    const lines = [];
    items.forEach(item => {
      let line = lines.find(last => Math.abs(last.y - item.y) <= Math.max(3, item.height * 0.45));
      if (!line) {
        line = { y: item.y, height: item.height, items: [] };
        lines.push(line);
      } else {
        line.height = Math.max(line.height, item.height);
      }
      line.items.push(item);
    });

    const paragraphs = [];
    let buffer = [];
    let previousY = null;

    const flush = () => {
      const text = buffer.join('\n').trim();
      if (text) paragraphs.push(text);
      buffer = [];
    };

    lines
      .sort((a, b) => b.y - a.y)
      .forEach(line => {
        line.items.sort((a, b) => a.x - b.x);
        let text = '';
        for (let i = 0; i < line.items.length; i++) {
          const item = line.items[i];
          if (!text) {
            text = item.text;
          } else {
            const previous = line.items[i - 1];
            const gap = item.x - (previous.x + (previous.text.length * previous.height * 0.5));
            text += gap > previous.height * 0.25 ? ' ' : '';
            text += item.text;
          }
        }
        text = text.replace(/\s+([,.;:!?])/g, '$1').replace(/[ \t]{2,}/g, ' ').trim();
        if (!text) return;

        if (previousY !== null && Math.abs(previousY - line.y) > line.height * 1.8) flush();
        buffer.push(text);
        previousY = line.y;
      });
    flush();

    if (paragraphs.join('').replace(/\s/g, '').length < 25 && S.ocr[page.pageNumber]) {
      return ocrParagraphs(S.ocr[page.pageNumber]);
    }
    return paragraphs;
  });
}
