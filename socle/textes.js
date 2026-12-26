/* Socle — textes.js : les textes du club, lus et montrés pareil dans toutes les applis.
   Certains, enregistrés il y a longtemps, portent des signes codés (&amp;, <em>) : on n'en garde que le texte. */
(function () {
  const SIGNES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  const net = s =>
    String(s == null ? '' : s)
      .replace(/(\d) h(?: (\d\d)\b)?/g, (m, a, b) => a + '\u00a0h' + (b ? '\u00a0' + b : ''))
      .replace(/ ([!?:;»])/g, '\u00a0$1')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/?[a-z][^>]*>/gi, '')
      .replace(/&(#x?[\da-f]+|\w+);/gi, (m, n) => {
        if (n[0] !== '#') return SIGNES[n.toLowerCase()] || m;
        const c = /^#x/i.test(n) ? parseInt(n.slice(2), 16) : +n.slice(1);
        return c > 31 && c < 0x10ffff ? String.fromCodePoint(c) : '';
      });
  const esc = s =>
    String(s == null ? '' : s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  /* les paragraphes d'un texte long, liens cliquables */
  const texte = s =>
    esc(net(s))
      .replace(
        /https?:\/\/[^\s<]+/g,
        u => `<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\/(www\.)?/, '')}</a>`
      )
      .replace(/\n/g, '<br>');
  window.Textes = { net, esc, texte };
})();
