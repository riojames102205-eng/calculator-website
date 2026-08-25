const output = document.getElementById('output');
const historyEl = document.getElementById('history');
let expr = '';
let justEvaluated = false;

function render() {
  output.textContent = expr || '0';
}

function sanitize(e) { return e.replace(/[^0-9+\-*/%.()]/g,''); }

document.querySelectorAll('.key').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const v = btn.dataset.value;
    const action = btn.dataset.action;
    if (action==='clear'){ expr=''; historyEl.textContent=''; render(); return; }
    if (action==='back'){ expr=expr.slice(0,-1); render(); return; }
    if (action==='equals'){
      if(!expr) return;
      try {
        const sanitized = sanitize(expr);
        // eslint-disable-next-line no-new-func
        const res = Function('return ('+sanitized+')')();
        historyEl.textContent = expr + ' =';
        expr = String(Number.isFinite(res) ? +res.toFixed(10).toString().replace(/\.0+$/,'') : res);
        render();
        justEvaluated=true;
      } catch { output.textContent='Error'; expr=''; }
      return;
    }
    if (v){
      if (justEvaluated && /[0-9.]/.test(v)) { expr=''; historyEl.textContent=''; }
      justEvaluated=false;
      // prevent double operators
      if (/[+\-*/%.]/.test(v) && /[+\-*/%.]$/.test(expr)) expr=expr.slice(0,-1);
      expr+=v;
      render();
    }
  });
});

document.addEventListener('keydown',e=>{
  const k=e.key;
  if (/[0-9+\-*/%.()]/.test(k)){ expr+=k; render(); }
  else if (k==='Enter' || k==='='){ document.querySelector('[data-action="equals"]').click(); e.preventDefault(); }
  else if (k==='Backspace'){ expr=expr.slice(0,-1); render(); }
  else if (k==='Escape' || k.toLowerCase()==='c'){ expr=''; historyEl.textContent=''; render(); }
});
render();
