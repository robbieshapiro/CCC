import type { Plugin } from 'vite';

// The styles go inside the page itself (Dec 27, 2026). As a file of their own they could go missing: the app reloads
// itself the moment a new version is out, and one phone got the new page before the new stylesheet had reached its
// server, so the club came up as bare text. Now the page can't arrive without them. If the script is what's missing, the
// page tries again on its own, a few seconds apart, four times at most.
const RETRY = `<script>
function cccRetry() {
  var n = 0;
  try { n = +sessionStorage.getItem('ccc-retry') || 0; sessionStorage.setItem('ccc-retry', n + 1); } catch (e) { n = 9; }
  if (n < 4) setTimeout(function () { location.reload(); }, 1500 * (n + 1));
}
</script>`;

const inlineStyles = (): Plugin => ({
  name: 'ccc-inline-styles',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html'];
    if (!page || page.type !== 'asset') return this.error('no index.html to put the styles in');
    let html = String(page.source);
    let done = 0;
    for (const [name, file] of Object.entries(bundle)) {
      if (!name.endsWith('.css') || file.type !== 'asset') continue;
      const link = new RegExp(`<link rel="stylesheet"[^>]*href="/${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`);
      if (!link.test(html)) continue;
      const css = String(file.source).replace(/<\/style/gi, '<\\/style');
      html = html.replace(link, () => `<style>${css}</style>`);
      delete bundle[name];
      done++;
    }
    if (!done) this.error('the styles were not found in the page');
    html = html.replace('<script type="module" crossorigin', () => `${RETRY}\n    <script type="module" crossorigin onerror="cccRetry()"`);
    if (!html.includes('onerror="cccRetry()"')) this.error('the page script was not found');
    page.source = html;
  },
});

export default { plugins: [inlineStyles()] };
