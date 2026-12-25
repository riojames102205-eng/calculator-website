const $ = id => document.getElementById(id);
const output = $('output'), historyEl = $('history');
let expr = '', done = false, degrees = true;

// [label, value or action, style]
const KEYS = [
  ['sin','sin(','fn'],['cos','cos(','fn'],['tan','tan(','fn'],['ln','ln(','fn'],['log','log(','fn'],
  ['√','√(','fn'],['xʸ','^','fn'],['x!','!','fn'],['(','(','fn'],[')',')','fn'],
  ['π','π','fn'],['7','7'],['8','8'],['9','9'],['÷','/','op'],
  ['e','e','fn'],['4','4'],['5','5'],['6','6'],['×','*','op'],
  ['%','%','fn'],['1','1'],['2','2'],['3','3'],['−','-','op'],
  ['C','clear','clear'],['0','0'],['.','.'],['⌫','back','op'],['+','+','op'],
  ['=','equals','equals']
];

// Small safe parser (no eval)
function evaluate(src) {
  const re = /(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?|sin|cos|tan|ln|log|√|π|e|[-+*\/^!%()]/g;
  const t = src.match(re) || [];
  if (t.join('') !== src) throw Error();
  let i = 0;
  const isNum = x => /^[\d.]/.test(x || '');
  const sum = () => {
    let v = product();
    while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + product() : v - product();
    return v;
  };
  const product = () => {
    let v = unary();
    for (;;) {
      if (t[i] === '*') { i++; v *= unary(); }
      else if (t[i] === '/') { i++; v /= unary(); }
      else if (/^(sin|cos|tan|ln|log|√|π|e|\()$/.test(t[i])) v *= unary(); // 2π, 3(4)
      else return v;
    }
  };
  const unary = () => t[i] === '-' ? (i++, -unary()) : power();
  const power = () => {
    let v = primary();
    while (t[i] === '!' || t[i] === '%') v = t[i++] === '%' ? v / 100 : factorial(v);
    return t[i] === '^' ? (i++, v ** unary()) : v;
  };
  const group = () => {
    const v = sum();
    if (t[i] === ')') i++; else if (i < t.length) throw Error();
    return v;
  };
  const primary = () => {
    const x = t[i++];
    if (isNum(x)) { if (isNum(t[i])) throw Error(); return Number(x); }
    if (x === 'π') return Math.PI;
    if (x === 'e') return Math.E;
    if (x === '(') return group();
    if (t[i++] !== '(') throw Error();
    const a = group(), r = degrees ? a * Math.PI / 180 : a;
    const clean = n => Math.abs(n) < 1e-12 ? 0 : n;
    switch (x) {
      case 'sin': return clean(Math.sin(r));
      case 'cos': return clean(Math.cos(r));
      case 'tan': { const n = clean(Math.tan(r)); return Math.abs(n) > 1e12 ? NaN : n; }
      case 'ln': return Math.log(a);
      case 'log': return Math.log10(a);
      case '√': return Math.sqrt(a);
    }
    throw Error();
  };
  const result = sum();
  if (i < t.length || !Number.isFinite(result)) throw Error();
  return result;
}
function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw Error();
  let r = 1;
  while (n > 1) r *= n--;
  return r;
}

const pretty = s => s.replace(/\*/g,'×').replace(/\//g,'÷');
function show(text, anim) {
  output.textContent = text;
  output.className = '';
  if (anim) { void output.offsetWidth; output.className = anim; }
}

function press(v) {
  if (v === 'clear') { expr = ''; historyEl.textContent = ''; done = false; }
  else if (v === 'back') { expr = expr.replace(/(sin\(|cos\(|tan\(|ln\(|log\(|√\(|.)$/, ''); done = false; }
  else if (v === 'equals') return solve();
  else {
    if (done && !/^[-+*\/^!%]$/.test(v)) expr = '';
    done = false;
    if (/^[+*\/^]$/.test(v) || v === '-') {
      if (v !== '-') expr = expr.replace(/[-+*\/^]+$/, '');
      else expr = expr.replace(/[-+]$/, '');
    }
    expr += v;
  }
  show(pretty(expr) || '0');
}

function solve() {
  if (!expr) return;
  try {
    const answer = String(+evaluate(expr).toPrecision(12)).replace('e','E');
    historyEl.textContent = pretty(expr) + ' =';
    addLog(historyEl.textContent, answer);
    expr = answer; done = true;
    show(answer, 'pop');
  } catch { show('Check the expression', 'shake'); }
}

function addLog(question, answer) {
  const li = document.createElement('li'), b = document.createElement('button');
  b.textContent = `${question} ${answer}`;
  b.onclick = () => { if (done) expr = ''; done = false; expr += answer.startsWith('-') ? `(${answer})` : answer; show(pretty(expr)); };
  li.append(b);
  $('log').prepend(li);
  $('empty').hidden = true;
}

KEYS.forEach(([label, value, style = '']) => {
  const b = document.createElement('button');
  b.className = 'key ' + style;
  b.textContent = label;
  b.onclick = e => {
    const r = document.createElement('span'), box = b.getBoundingClientRect();
    r.className = 'ripple';
    r.style.left = (e.clientX ? e.clientX - box.left : box.width / 2) + 'px';
    r.style.top = (e.clientY ? e.clientY - box.top : box.height / 2) + 'px';
    r.onanimationend = () => r.remove();
    b.append(r);
    press(value);
  };
  $('keys').append(b);
});

$('mode').onclick = () => { degrees = !degrees; $('mode').textContent = degrees ? 'DEG' : 'RAD'; };

document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (/^[0-9+\-*\/%.()^!e]$/.test(k)) press(k);
  else if (k === 'Enter' || k === '=') {
    if (k === 'Enter' && e.target.matches('a:focus-visible,button:focus-visible')) return;
    e.preventDefault(); solve();
  }
  else if (k === 'Backspace') press('back');
  else if (k === 'Escape') press('clear');
});

// Presentation
const slides = document.querySelectorAll('.slide');
let current = 0;
function go(step) {
  current = (current + step + slides.length) % slides.length;
  slides.forEach((s, n) => s.classList.toggle('on', n === current));
  $('count').textContent = `${current + 1} of ${slides.length}`;
}
$('prev').onclick = () => go(-1);
$('next').onclick = () => go(1);
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') go(1);
  if (e.key === 'ArrowLeft') go(-1);
});
