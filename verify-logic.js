const { JSDOM } = require('jsdom');
const fs = require('fs');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function run() {
  const html = fs.readFileSync('./app.html', 'utf8');
  const dom = new JSDOM(html, { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: 'http://localhost/' });
  const { window } = dom;
  await sleep(100); // let inline script execute

  const doc = window.document;
  const prod = doc.getElementById('prod');
  const menu = doc.getElementById('menu');
  const u = doc.getElementById('u');
  const p = doc.getElementById('p');
  const signin = doc.getElementById('signin');

  console.log('=== BUG 1: Dropdown hover timing ===');
  prod.dispatchEvent(new window.Event('mouseenter'));
  console.log('After mouseenter -> menu display:', menu.style.display); // expect block
  prod.dispatchEvent(new window.Event('mouseleave'));
  console.log('Immediately after mouseleave -> menu display:', menu.style.display);
  await sleep(150); // realistic mouse-travel time to reach submenu (~150ms)
  console.log('150ms after mouseleave (typical time to move mouse into submenu) -> menu display:', menu.style.display);
  console.log('Expected for usable UX: still "block" (bug: closes in 8ms, long before a user can reach it)\n');

  console.log('=== BUG 2: Password field forces blur mid-typing ===');
  u.value = 'login';
  u.dispatchEvent(new window.Event('input'));
  p.focus();
  const pw = 'Password123';
  let blurredEarly = false;
  p.addEventListener('blur', () => { blurredEarly = true; });
  for (const ch of pw) {
    p.value += ch;
    p.dispatchEvent(new window.Event('input'));
  }
  console.log('Typed value length:', p.value.length, 'of', pw.length);
  console.log('Field lost focus during typing (before all characters were entered)?', blurredEarly);
  console.log('Active element after typing finished:', doc.activeElement === p ? '#p (password field)' : doc.activeElement.tagName + '#' + doc.activeElement.id);
  console.log('Expected: field should remain focused for the full 11-character password (bug: forced blur at length 10)\n');

  console.log('=== BUG 3: Sign-in button gets replaced (stale element) ===');
  const originalButtonRef = doc.getElementById('signin');
  console.log('Same DOM node after the typing above?', originalButtonRef === signin);
  console.log('Is the ORIGINAL button reference still attached to the document?', doc.contains(signin));
  console.log('Expected: a reference grabbed before typing should remain valid/attached (bug: button silently swapped for a clone)\n');

  console.log('=== BUG 4: Focused Sign-In button auto-blurs & loses ability to submit via keyboard ===');
  const freshBtn = doc.getElementById('signin');
  let clicked = false;
  const origHandler = freshBtn.onclick;
  freshBtn.addEventListener('click', () => { clicked = true; });
  freshBtn.focus();
  console.log('Right after focus, activeElement is button?', doc.activeElement === freshBtn);
  await sleep(1200); // user takes a bit over a second to read the form before pressing Enter
  console.log('After ~1.2s (still focused, about to press Enter), activeElement is button?', doc.activeElement === freshBtn);
  console.log('Expected: still focused so Enter/Space can submit (bug: auto-blur silently moves focus to <body> after 1s)\n');

  window.close();
}

run().catch(e => { console.error(e); process.exit(1); });
