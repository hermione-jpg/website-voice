// Strips <think> blocks and captures [[actions: ...]] tags from streamed model text.
/** Removes <think>…</think> and [[actions: …]] from a streamed text, capturing the tag. */
export class StreamFilter {
  constructor() {
    this.buf = '';
    this.inThink = false;
    this.tags = [];
  }
  push(t) {
    this.buf += t;
    let out = '';
    for (;;) {
      if (this.inThink) {
        const i = this.buf.indexOf('</think>');
        if (i < 0) { this.buf = this.buf.slice(-8); return out; }
        this.buf = this.buf.slice(i + 8);
        this.inThink = false;
        continue;
      }
      const iThink = this.buf.indexOf('<think>');
      const iTag = this.buf.indexOf('[[');
      const cands = [iThink, iTag].filter((i) => i >= 0);
      if (!cands.length) {
        // hold back a possible partial opener at the end
        const hold = /(<t?h?i?n?k?|\[)$/.exec(this.buf);
        const cut = hold ? this.buf.length - hold[0].length : this.buf.length;
        out += this.buf.slice(0, cut);
        this.buf = this.buf.slice(cut);
        return out;
      }
      const i = Math.min(...cands);
      out += this.buf.slice(0, i);
      if (i === iThink) {
        this.buf = this.buf.slice(i + 7);
        this.inThink = true;
        continue;
      }
      const end = this.buf.indexOf(']]', i);
      if (end < 0) { this.buf = this.buf.slice(i); return out; }
      this.tags.push(this.buf.slice(i + 2, end));
      this.buf = this.buf.slice(end + 2);
    }
  }
  flush() {
    const rest = this.inThink ? '' : this.buf.replace(/\[\[[^\]]*$/, '');
    this.buf = '';
    return rest;
  }
  actionIds() {
    return this.tags.flatMap((t) => t.replace(/^\s*actions?\s*:/i, '').split(',')).map((s) => s.trim()).filter(Boolean);
  }
}

