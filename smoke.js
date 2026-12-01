const { execFileSync } = require('child_process');
const CHROME = '/home/u/.hermes/tools/chromium-1248/chrome-linux64/chrome';
try {
  const out = execFileSync(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    '--virtual-time-budget=5000', '--dump-dom',
    'http://localhost:8791/index.html'
  ], { timeout: 30000, encoding: 'utf8' });
  const items = (out.match(/class="res-item res-/g) || []).length;
  const checks = {
    'res-panel': out.includes('id="res-panel"'),
    '5 res items': items === 5,
    'res-gold item': out.includes('res-item res-gold'),
    'rates shown': out.includes('ri-rate'),
    'hero-gold': out.includes('id="hero-gold"'),
    'conversion panel': out.includes('conv-smithy'),
    'conv-recipes': out.includes('conv-recipes'),
    'conv-smithy': out.includes('conv-smithy'),
    'conv-buytool': out.includes('conv-buytool'),
    'industry tree panel': out.includes('Промышленность'),
    'mining tree panel': out.includes('Добыча'),
    'industry node i1': out.includes('tree-i1'),
    'industry node i5': out.includes('tree-i5'),
    'mining node m1': out.includes('tree-m1'),
    'prestige panel': out.includes('prestige-info'),
    'prestige btn': out.includes('id="prestige-btn"'),
    'sound btn': out.includes('id="sound-btn"'),
    'sound script': out.includes('js/sound.js'),
  };
  console.log('items:', items, JSON.stringify(checks));
  const pass = Object.values(checks).every(Boolean);
  console.log('smoke:', pass ? 'PASS' : 'FAIL');
  process.exit(pass ? 0 : 1);
} catch (e) {
  console.log('smoke: FAIL', e.message.slice(0, 300));
  process.exit(1);
}
