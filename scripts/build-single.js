const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const VERSION = 'v0.4.4';
const ENTRY = path.join(ROOT, 'index.html');
const DIST_DIR = path.join(ROOT, 'dist');

function build() {
  let html = fs.readFileSync(ENTRY, 'utf8');
  const scriptTagRe = /<script\s+src="([^"]+)"><\/script>/g;
  const inlined = [];

  html = html.replace(scriptTagRe, (match, relPath) => {
    const absPath = path.join(ROOT, relPath);
    if (!fs.existsSync(absPath)) {
      throw new Error(`找不到脚本文件: ${absPath}`);
    }
    const code = fs.readFileSync(absPath, 'utf8').replace(/<\/script>/gi, '<\\/script>');
    inlined.push(relPath);
    return `<script>\n/* === ${relPath} === */\n${code}\n</script>`;
  });

  if (!fs.existsSync(DIST_DIR)) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
  }

  const outNamed = path.join(DIST_DIR, `像素猫窝_${VERSION}.html`);
  const outIndex = path.join(DIST_DIR, 'index.html');
  fs.writeFileSync(outNamed, html, 'utf8');
  fs.writeFileSync(outIndex, html, 'utf8');

  const sizeKB = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`✅ 打包完成！已合并 ${inlined.length} 个脚本模块 (${sizeKB} KB):`);
  console.log(`   - 分享给朋友用: ${outNamed}`);
  console.log(`   - 静态托管通用: ${outIndex}`);
}

build();
