/* Puts the website's page into the phone app: same planner, with fonts included and accounts added. */
import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
const test = process.argv.includes('--test'), web = process.argv.includes('--web'), here = new URL('.', import.meta.url).pathname, at = p => here + p;
const accounts = test || existsSync(at('config/google-services.json')) && existsSync(at('config/GoogleService-Info.plist'));
const swapIn = files => ({ name: 'swap', setup: b => { for (const [from, to] of Object.entries(files)) b.onResolve({ filter: new RegExp(`^\\./${from}\\.js$`) }, () => ({ path: at(`src/${to}.js`) })); } });
if (web) { // the website's sign-in, next to index.html; `--test` puts a version for the emulators in www-site instead
  const out = test ? at('www-site/') : at('../'); mkdirSync(out, { recursive: true });
  await build({ entryPoints: [at('src/main.js')], bundle: true, format: 'iife', target: ['safari15', 'chrome100'], minify: true, legalComments: 'none', outfile: out + 'account.js', define: { __ACCOUNTS__: 'true', __APPLE__: 'false' }, plugins: [swapIn({ platform: 'platform.web', auth: process.argv.includes('--popup') || !test ? 'auth.web' : 'auth.emulator' })] });
  copyFileSync(at('src/account.css'), out + 'account.css'); console.log('Built the website sign-in'); process.exit();
}
rmSync(at('www'), { recursive: true, force: true }); mkdirSync(at('www'));
let html = read(at('../index.html'), 'utf8');
const swap = (a, b) => { if (html.split(a).length !== 2) throw new Error('index.html changed; expected once: ' + a); html = html.replace(a, () => b); };
const far = test ? " http://127.0.0.1:* ws://127.0.0.1:*" : '';
swap('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;800&display=swap">', '');
swap('content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"');
swap('<meta charset="utf-8">', `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'${far}; object-src 'none'; base-uri 'none'; form-action 'none'">`);
html = html.replace(/<!-- accounts -->.*\n/, ''); // the website's own sign-in; the apps carry theirs inside
swap('</head>', '<link rel="stylesheet" href="app.css"><script src="app.js"></script></head>');
write(at('www/index.html'), html);
write(at('www/app.css'), read(at('src/account.css'), 'utf8') + read(at('src/app.css'), 'utf8'));
copyFileSync(at('node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2'), at('www/figtree.woff2'));
await build({ entryPoints: [at('src/main.js')], bundle: true, format: 'iife', target: ['safari15', 'chrome100'], minify: !test, outfile: at('www/app.js'), define: { __ACCOUNTS__: String(!!accounts), __APPLE__: String(test || /apple: true/.test(read(at('../firebase-config.js'), 'utf8'))) },
  plugins: test ? [swapIn({ auth: 'auth.emulator', notify: 'notify.fake' })] : [] });
console.log(`Built www (accounts ${accounts ? 'on' : 'off: add the two Firebase files to config/ to turn them on'})`);
