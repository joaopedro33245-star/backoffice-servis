// ===== ARMARIOS =====
let currentArmTab = 'geral';
let armCobrancaFiltro = '';
let armGratFiltro = '';
function showArmTab(btn, tab) {
  document.querySelectorAll('#sec-armarios .tab-pill').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  currentArmTab = tab;
  renderArmDetail();
}

function renderArmarios() {
  const AD = DATA.armDetail;
  // Compute resumo from detail data (more accurate than separate resumo table)
  const byFilial = {};
  AD.forEach(d => {
    const f = d.filial || 'Outros';
    if (!byFilial[f]) byFilial[f] = { filial: f, cadastrados: 0, ativos: 0, inativos: 0, gratificados: 0, valor_gestao: 0, valor_locacao: 0, custo_forn: 0, valor_cli: 0, margem: 0 };
    const g = byFilial[f];
    g.cadastrados++;
    if (d.status === 'Ativo') g.ativos++; else g.inativos++;
    if (d.gratificacao === 'Sim') g.gratificados++;
    g.valor_gestao += Number(d.custo_gestao || 0);
    g.valor_locacao += Number(d.custo_locacao || 0);
    g.custo_forn += Number(d.custo_forn || 0);
    g.valor_cli += Number(d.valor_cli || 0);
    g.margem += Number(d.margem || (Number(d.valor_cli||0) - Number(d.custo_forn||0)));
  });
  const ARM = Object.values(byFilial).sort((a,b) => b.cadastrados - a.cadastrados);

  const totalArm = ARM.reduce((s,d)=>s+d.cadastrados,0);
  const ativosArm = ARM.reduce((s,d)=>s+d.ativos,0);
  const inativosArm = ARM.reduce((s,d)=>s+d.inativos,0);
  const gratArm = ARM.reduce((s,d)=>s+d.gratificados,0);
  const custoArm = ARM.reduce((s,d)=>s+d.custo_forn,0);
  const receitaArm = ARM.reduce((s,d)=>s+d.valor_cli,0);
  const margemArm = ARM.reduce((s,d)=>s+d.margem,0);

  document.getElementById('arm-kpis').innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px"><div style="border:1px solid var(--border);border-radius:14px;padding:18px 20px;background:var(--bg-card)"><div style="font-size:12px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:.4px">Receita / mês</div><div style="font-size:30px;font-weight:800;margin-top:6px;font-variant-numeric:tabular-nums">${fmtVal(receitaArm)}</div><div style="font-size:12.5px;color:var(--text-muted);margin-top:2px">o que os clientes pagam</div></div><div style="border:1px solid var(--border);border-radius:14px;padding:18px 20px;background:var(--bg-card)"><div style="font-size:12px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:.4px">Custo / mês</div><div style="font-size:30px;font-weight:800;margin-top:6px;font-variant-numeric:tabular-nums;color:var(--danger)">${fmtVal(custoArm)}</div><div style="font-size:12.5px;color:var(--text-muted);margin-top:2px">fornecedores</div></div><div style="border:2px solid ${margemArm>=0?'var(--accent)':'var(--danger)'};border-radius:14px;padding:18px 20px;background:var(--bg-card)"><div style="font-size:12px;font-weight:700;color:${margemArm>=0?'var(--accent)':'var(--danger)'};text-transform:uppercase;letter-spacing:.4px">Lucro / mês</div><div style="font-size:34px;font-weight:900;margin-top:4px;font-variant-numeric:tabular-nums;color:${margemArm>=0?'var(--accent)':'var(--danger)'}">${(margemArm<0?'−':'')+fmtVal(Math.abs(margemArm))}</div><div style="font-size:13px;color:var(--text-muted);margin-top:2px">${receitaArm?'margem de '+Math.round(margemArm/receitaArm*100)+'%':'sem receita'}</div></div></div><div style="font-size:11.5px;color:var(--text-muted);margin-top:14px">Clique para filtrar a tabela abaixo (clique de novo para limpar):</div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px"><span class="badge ${(!armGratFiltro&&!armCobrancaFiltro)?'badge-blue':'badge-neutral'}" style="cursor:pointer" onclick="armQuickFilter('reset')" title="Ver todos">${totalArm} armários · ${ativosArm} ativos</span><span class="badge badge-warning" style="cursor:pointer${armGratFiltro==='Sim'?';outline:2px solid var(--primary);outline-offset:1px':''}" onclick="armQuickFilter('grat','Sim')">${gratArm} gratificados</span><span class="badge badge-blue" style="cursor:pointer${armGratFiltro==='Nao'?';outline:2px solid var(--primary);outline-offset:1px':''}" onclick="armQuickFilter('grat','Nao')">${totalArm-gratArm} pagos</span><span class="badge ${AD.filter(x=>x.cobrando).length?'badge-success':'badge-neutral'}" style="cursor:pointer${armCobrancaFiltro==='sim'?';outline:2px solid var(--primary);outline-offset:1px':''}" onclick="armQuickFilter('cob','sim')">${AD.filter(x=>x.cobrando).length} cobrando</span><span class="badge badge-warning" style="cursor:pointer${armCobrancaFiltro==='nao'?';outline:2px solid var(--primary);outline-offset:1px':''}" onclick="armQuickFilter('cob','nao')">${AD.filter(x=>!x.cobrando).length} sem cobrança</span></div>`;
  document.getElementById('arm-charts').innerHTML = `
    <div class="chart-card"><div class="chart-card-header"><div><div class="chart-card-title">Margem por Filial</div></div></div><div class="chart-card-body" id="ac-mar"></div></div>
    <div class="chart-card"><div class="chart-card-header"><div><div class="chart-card-title">Status dos Armários</div></div></div><div class="chart-card-body" id="ac-st"></div></div>`;

  // Margem chart
  const armMData = ARM.map(d=>({l:d.filial,v:Math.abs(d.margem),t:(d.margem>=0?'+':'-')+fmtVal(Math.abs(d.margem))}));
  const armMCols = ARM.map(d=>d.margem>=0?'#1abf8f':'#e34948');
  if (armMData.length) {
    const mx = Math.max(...armMData.map(d=>d.v));
    const bH=28,g=8,lW=100,cW=260,hh=armMData.length*(bH+g)+10;
    let s = `<svg width="100%" viewBox="0 0 ${lW+cW+120} ${hh}" style="display:block;max-width:100%">`;
    armMData.forEach((d,i)=>{const y=i*(bH+g)+4;const w=mx>0?(d.v/mx)*cW:0;s+=`<g class="chart-bar-group"><text x="${lW-8}" y="${y+bH/2+4}" text-anchor="end" fill="var(--text-secondary)" font-size="11" font-family="Inter,sans-serif">${d.l}</text><rect x="${lW}" y="${y}" width="${Math.max(w,2)}" height="${bH}" rx="4" fill="${armMCols[i]}"/><text x="${lW+w+8}" y="${y+bH/2+4}" fill="${armMCols[i]}" font-size="11" font-weight="600" font-family="Inter,sans-serif">${d.t}</text></g>`;});
    s += `</svg>`;
    document.getElementById('ac-mar').innerHTML = s;
  }

  // Status donut
  const pctAt = totalArm>0?ativosArm/totalArm*100:0;
  const r2=50,cx2=60,cy2=60,sw2=12;
  const circ2=2*Math.PI*r2;
  const s1_2=pctAt/100*circ2;
  document.getElementById('ac-st').innerHTML = `
    <div class="donut-wrap">
      <svg viewBox="0 0 120 120" width="120" height="120">
        <circle cx="${cx2}" cy="${cy2}" r="${r2}" fill="none" stroke="var(--accent)" stroke-width="${sw2}" stroke-dasharray="${s1_2} ${circ2-s1_2}" stroke-dashoffset="0" transform="rotate(-90 ${cx2} ${cy2})" stroke-linecap="round"/>
        <circle cx="${cx2}" cy="${cy2}" r="${r2}" fill="none" stroke="var(--border)" stroke-width="${sw2}" stroke-dasharray="${circ2-s1_2} ${s1_2}" stroke-dashoffset="${-s1_2}" transform="rotate(-90 ${cx2} ${cy2})"/>
        <text x="${cx2}" y="${cy2-4}" text-anchor="middle" fill="var(--text-primary)" font-size="20" font-weight="700" font-family="Inter,sans-serif">${totalArm}</text>
        <text x="${cx2}" y="${cy2+12}" text-anchor="middle" fill="var(--text-muted)" font-size="9" font-family="Inter,sans-serif">armários</text>
      </svg>
      <div class="donut-legend">
        <div class="donut-legend-item"><span class="donut-dot" style="background:var(--accent)"></span> Ativos <strong>${ativosArm}</strong></div>
        <div class="donut-legend-item"><span class="donut-dot" style="background:var(--border)"></span> Inativos <strong>${inativosArm}</strong></div>
      </div>
    </div>`;

  // Resumo por Filial — matching spreadsheet columns
  const totalGestao = ARM.reduce((s,d)=>s+d.valor_gestao,0);
  const totalLocacao = ARM.reduce((s,d)=>s+d.valor_locacao,0);
  const totalFatura = totalGestao + totalLocacao;
  const difFatura = totalFatura - custoArm;
  const margemPct = receitaArm > 0 ? ((margemArm / receitaArm) * 100).toFixed(1) : '0.0';

  document.getElementById('arm-resumo-card').innerHTML = `
    <div class="card-header"><div class="card-title">Resumo por Filial</div></div>
    <div class="card-body"><div class="table-wrap" style="overflow-x:auto"><table><thead><tr><th>Filial</th><th style="text-align:right">Cad.</th><th style="text-align:right">Ativos</th><th style="text-align:right">Inativos</th><th style="text-align:right">Gratif.</th><th style="text-align:right">Vl. Gestão</th><th style="text-align:right">Vl. Locação</th><th style="text-align:right">Total Fatura</th><th style="text-align:right">Custo Forn.</th><th style="text-align:right">Diferenca</th><th style="text-align:right">Vl. Cliente</th><th style="text-align:right">Margem R$</th><th style="text-align:right">Margem %</th></tr></thead>
    <tbody>${ARM.map(d=>{
      const tf = d.valor_gestao + d.valor_locacao;
      const dif = tf - d.custo_forn;
      const mp = d.valor_cli > 0 ? ((d.margem / d.valor_cli) * 100).toFixed(1) : '0.0';
      return `<tr><td>${d.filial}</td><td style="text-align:right">${d.cadastrados}</td><td style="text-align:right">${d.ativos}</td><td style="text-align:right">${d.inativos}</td><td style="text-align:right">${d.gratificados}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(d.valor_gestao)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(d.valor_locacao)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(tf)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(d.custo_forn)}</td><td style="text-align:right;font-variant-numeric:tabular-nums" class="${dif>=0?'val-pos':'val-neg'}">${fmtVal(dif)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(d.valor_cli)}</td><td style="text-align:right;font-variant-numeric:tabular-nums" class="${d.margem>=0?'val-pos':'val-neg'}">${fmtVal(d.margem)}</td><td style="text-align:right">${mp}%</td></tr>`;
    }).join('')}
    <tr style="font-weight:700;border-top:2px solid var(--border)"><td>TOTAL</td><td style="text-align:right">${totalArm}</td><td style="text-align:right">${ativosArm}</td><td style="text-align:right">${inativosArm}</td><td style="text-align:right">${gratArm}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(totalGestao)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(totalLocacao)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(totalFatura)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(custoArm)}</td><td style="text-align:right;font-variant-numeric:tabular-nums" class="${difFatura>=0?'val-pos':'val-neg'}">${fmtVal(difFatura)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(receitaArm)}</td><td style="text-align:right;font-variant-numeric:tabular-nums" class="${margemArm>=0?'val-pos':'val-neg'}">${fmtVal(margemArm)}</td><td style="text-align:right">${margemPct}%</td></tr>
    </tbody></table></div></div>`;

  // Resumo por Fornecedor
  const byForn = {};
  AD.forEach(d => {
    const f = d.fornecedor || 'Outros';
    if (!byForn[f]) byForn[f] = { total: 0, ativos: 0, custo: 0, valor: 0 };
    byForn[f].total++;
    if (d.status === 'Ativo') byForn[f].ativos++;
    byForn[f].custo += Number(d.custo_forn || 0);
    byForn[f].valor += Number(d.valor_cli || 0);
  });
  document.getElementById('arm-resumo-forn').innerHTML = `
    <div class="card-header"><div class="card-title">Resumo por Fornecedor</div></div>
    <div class="card-body"><div class="table-wrap"><table><thead><tr><th>Fornecedor</th><th style="text-align:right">Armários</th><th style="text-align:right">Ativos</th><th style="text-align:right">Custo Forn.</th><th style="text-align:right">Valor Cli.</th><th style="text-align:right">Margem</th></tr></thead>
    <tbody>${Object.entries(byForn).sort((a,b)=>b[1].total-a[1].total).map(([f,v])=>{
      const m = v.valor - v.custo;
      return `<tr><td>${f}</td><td style="text-align:right">${v.total}</td><td style="text-align:right">${v.ativos}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(v.custo)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(v.valor)}</td><td style="text-align:right;font-variant-numeric:tabular-nums" class="${m>=0?'val-pos':'val-neg'}">${fmtVal(m)}</td></tr>`;
    }).join('')}</tbody></table></div></div>`;

  renderArmFinanceiro();
  renderArmDetail();
}

function armQuickFilter(dim, val) {
  if (dim === 'reset') { armGratFiltro = ''; armCobrancaFiltro = ''; }
  else if (dim === 'grat') { armGratFiltro = (armGratFiltro === val) ? '' : val; armCobrancaFiltro = ''; }
  else if (dim === 'cob') { armCobrancaFiltro = (armCobrancaFiltro === val) ? '' : val; armGratFiltro = ''; }
  renderArmarios();
  const card = document.getElementById('arm-detail-card'); if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---- resultado financeiro dos armários (valores mensais) ----
function renderArmFinanceiro() {
  let box = document.getElementById('arm-fin');
  if (!box) { box = document.createElement('div'); box.id = 'arm-fin'; document.getElementById('arm-charts').before(box); }
  const _TODOS = DATA.armDetail || [];
  const _filiais = [...new Set(_TODOS.map(d => d.filial || 'Sem filial'))].sort();
  window.ARM_FIN_FILIAL_L = _filiais;
  if (window.ARM_FIN_FILIAL && !_filiais.includes(window.ARM_FIN_FILIAL)) window.ARM_FIN_FILIAL = '';
  const AD = window.ARM_FIN_FILIAL ? _TODOS.filter(d => (d.filial || 'Sem filial') === window.ARM_FIN_FILIAL) : _TODOS;
  const R = v => (v < 0 ? '−' : '') + fmtVal(Math.abs(v));
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
  const cor = v => v >= 0 ? 'var(--accent)' : 'var(--danger)';
  const resumo = lista => {
    const r = { n: lista.length, ativos: 0, custo: 0, receita: 0, lucro: 0, forn: {} };
    lista.forEach(d => {
      const c = Number(d.custo_forn || 0), rec = Number(d.valor_cli || 0), f = d.fornecedor || 'Outros';
      if (d.status === 'Ativo') r.ativos++;
      r.custo += c; r.receita += rec; r.lucro += rec - c;
      const x = r.forn[f] = r.forn[f] || { v: 0, n: 0, gestao: 0, locacao: 0 };
      x.v += c; x.n++; x.gestao += Number(d.custo_gestao || 0); x.locacao += Number(d.custo_locacao || 0);
    });
    return r;
  };
  const g = resumo(AD), pagos = resumo(AD.filter(d => d.gratificacao !== 'Sim')), grat = resumo(AD.filter(d => d.gratificacao === 'Sim'));
  const num = (l, v, s, c) => `<div style="padding:14px 16px;border:1px solid var(--border);border-radius:10px;background:var(--bg-soft)"><div style="font-size:12px;font-weight:600;color:var(--text-muted)">${l}</div><div style="font-size:22px;font-weight:800;margin-top:4px;font-variant-numeric:tabular-nums;color:${c || 'var(--text-primary)'}">${v}</div>${s ? `<div style="font-size:12px;color:var(--text-muted);margin-top:2px">${s}</div>` : ''}</div>`;
  const barras = r => {
    const itens = Object.entries(r.forn).filter(([, x]) => x.v || x.n).sort((a, b) => b[1].v - a[1].v);
    if (!itens.length) return '<div style="color:var(--text-muted);font-size:13px">Nenhum armário neste grupo.</div>';
    const max = Math.max(1, ...itens.map(([, x]) => x.v));
    return itens.map(([l, x]) => {
      const det = [x.n + ' armário(s)', x.gestao ? 'gestão ' + fmtVal(x.gestao) : '', x.locacao ? 'locação ' + fmtVal(x.locacao) : ''].filter(Boolean).join(' · ');
      return `<div style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:3px"><span style="color:var(--text-secondary)">${l}</span><span style="font-variant-numeric:tabular-nums">${fmtVal(x.v)} <span style="color:var(--text-muted)">· ${pct(x.v, r.custo)}</span></span></div><div style="height:6px;border-radius:3px;background:var(--bg-soft)"><div style="height:6px;border-radius:3px;background:var(--primary);width:${Math.max(2, x.v / max * 100)}%"></div></div><div style="font-size:11px;color:var(--text-muted);margin-top:3px">${det}</div></div>`;
    }).join('');
  };
  const bloco = (titulo, sub, cTit, r, gratif) => `<div style="border:1px solid var(--border);border-left:4px solid ${cTit};border-radius:12px;padding:16px 18px;background:var(--bg-card)">
      <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px"><div style="font-weight:800;font-size:15px">${titulo}</div><div style="font-size:12.5px;color:var(--text-muted)">${r.n} armário(s) · ${r.ativos} ativo(s)</div></div>
      <div style="font-size:12.5px;color:var(--text-muted);margin:2px 0 12px">${sub}</div>
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">
        ${num('Receita', fmtVal(r.receita), gratif ? 'cortesia — cliente não paga' : 'o que os clientes pagam')}
        ${num('Custo com fornecedores', fmtVal(r.custo), 'por mês', 'var(--danger)')}
        ${gratif ? num('Investimento do mês', R(r.lucro), 'custo da cortesia', cor(r.lucro)) : num('Lucro', R(r.lucro), r.receita ? 'margem de ' + pct(r.lucro, r.receita) : 'sem receita', cor(r.lucro))}
      </div>
      <div style="font-weight:700;font-size:13px;margin:16px 0 8px">Custo por fornecedor</div>
      ${barras(r)}
    </div>`;

  const _ehPago = d => d.gratificacao !== 'Sim';
  const _tdN = 'padding:9px 10px;text-align:right;font-variant-numeric:tabular-nums';
  const _linhaF = (nome, lista, idx) => { const p = resumo(lista.filter(_ehPago)), q = resumo(lista.filter(d => !_ehPago(d))), res = p.lucro + q.lucro; const sel = idx !== null && window.ARM_FIN_FILIAL === nome;
    return `<tr style="${idx === null ? 'font-weight:800;border-top:2px solid var(--border)' : 'cursor:pointer'}${sel ? ';background:var(--row-hover)' : ''}" ${idx === null ? '' : `onclick="window.ARM_FIN_FILIAL=window.ARM_FIN_FILIAL===window.ARM_FIN_FILIAL_L[${idx}]?'':window.ARM_FIN_FILIAL_L[${idx}];renderArmFinanceiro()" title="Clique para ver só esta filial"`}><td style="padding:9px 10px">${nome}</td><td style="${_tdN}">${p.n}</td><td style="${_tdN}">${fmtVal(p.receita)}</td><td style="${_tdN}">${fmtVal(p.custo)}</td><td style="${_tdN};font-weight:700;color:${cor(p.lucro)}">${R(p.lucro)}</td><td style="${_tdN};color:var(--text-muted)">${p.receita ? pct(p.lucro, p.receita) : '—'}</td><td style="${_tdN};border-left:1px solid var(--border)">${q.n}</td><td style="${_tdN};color:var(--danger)">${fmtVal(q.custo)}</td><td style="${_tdN};border-left:1px solid var(--border);font-weight:800;color:${cor(res)}">${R(res)}</td></tr>`; };
  const _comparativo = `<div style="font-weight:700;font-size:14px;margin:20px 0 4px">Comparativo por filial</div><div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">Clique numa filial para ver os blocos acima só dela.</div>
    <div class="table-wrap"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="color:var(--text-muted);font-size:11.5px;text-transform:uppercase;letter-spacing:.3px"><th style="padding:8px 10px;text-align:left">Filial</th><th style="padding:8px 10px;text-align:right">Pagos</th><th style="padding:8px 10px;text-align:right">Receita</th><th style="padding:8px 10px;text-align:right">Custo</th><th style="padding:8px 10px;text-align:right">Lucro</th><th style="padding:8px 10px;text-align:right">Margem</th><th style="padding:8px 10px;text-align:right;border-left:1px solid var(--border)">Gratif.</th><th style="padding:8px 10px;text-align:right">Custo cortesia</th><th style="padding:8px 10px;text-align:right;border-left:1px solid var(--border)">Resultado</th></tr></thead><tbody>
    ${_filiais.map((f, i) => _linhaF(f, _TODOS.filter(d => (d.filial || 'Sem filial') === f), i)).join('')}${_linhaF('Total', _TODOS, null)}</tbody></table></div>`;
  const _chips = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">${['', ..._filiais].map((f, i) => `<button class="btn btn-sm ${(window.ARM_FIN_FILIAL || '') === f ? 'btn-accent' : 'btn-outline'}" onclick="window.ARM_FIN_FILIAL=${i ? `window.ARM_FIN_FILIAL_L[${i - 1}]` : "''"};renderArmFinanceiro()">${f || 'Todas as filiais'}</button>`).join('')}</div>`;
  box.innerHTML = `<div class="card" style="margin-bottom:22px"><div class="card-body">
    <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px">
      <div><div style="font-weight:700;font-size:16px">Resultado financeiro dos armários${window.ARM_FIN_FILIAL ? ' · ' + window.ARM_FIN_FILIAL : ''}</div><div style="font-size:12.5px;color:var(--text-muted);margin-top:2px">Valores por mês, separados entre armários pagos e gratificados.</div>${_chips}</div>
      <div style="font-size:13px;color:var(--text-secondary)">Resultado geral: <b style="font-size:16px;color:${cor(g.lucro)};font-variant-numeric:tabular-nums">${R(g.lucro)}</b> <span style="color:var(--text-muted)">(lucro dos pagos ${R(pagos.lucro)} − cortesia ${fmtVal(Math.abs(grat.lucro))})</span></div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:14px;margin-top:14px">
      ${bloco('Armários pagos', 'Não gratificados — o cliente paga a mensalidade', 'var(--accent)', pagos, false)}
      ${bloco('Armários gratificados', 'Cortesia — não geram receita, a empresa arca com o custo', 'var(--warning)', grat, true)}
    </div>
    ${_comparativo}
  </div></div>`;
}

let armSearchVal = '';
function renderArmDetail() {
  const _ae = document.activeElement, _foco = _ae && _ae.closest && _ae.closest('#arm-filters') && _ae.dataset.filter ? { f: _ae.dataset.filter, s: _ae.selectionStart } : null;
  const AD = DATA.armDetail;
  const fEl = document.querySelector('#arm-filters [data-filter="filial"]');
  const sEl = document.querySelector('#arm-filters [data-filter="status"]');
  const filial = fEl ? fEl.value : '';
  const status = sEl ? sEl.value : '';

  let filtered = AD.filter(d => {
    if (currentArmTab === 'bicateca' && (d.fornecedor||'').toUpperCase() !== 'BICATECA') return false;
    if (currentArmTab === 'meulocker' && (d.fornecedor||'').toUpperCase() !== 'MEU LOCKER' && (d.fornecedor||'').toUpperCase() !== 'MEU LOKER') return false;
    if (filial && d.filial !== filial) return false;
    if (status && d.status !== status) return false;
    if (armCobrancaFiltro === 'sim' && !d.cobrando) return false;
    if (armCobrancaFiltro === 'nao' && d.cobrando) return false;
    if (armGratFiltro === 'Sim' && d.gratificacao !== 'Sim') return false;
    if (armGratFiltro === 'Nao' && d.gratificacao === 'Sim') return false;
    if (armSearchVal) {
      const s = armSearchVal.toLowerCase();
      if (!(d.condominio||'').toLowerCase().includes(s) && !(d.endereco||'').toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const tabLabel = currentArmTab === 'geral' ? 'Todos' : currentArmTab === 'bicateca' ? 'Bicateca' : 'Meu Locker';
  const allFiliais = [...new Set(AD.map(d => d.filial).filter(Boolean))].sort();

  document.getElementById('arm-filters').innerHTML = `
    <input class="form-input" data-filter="search" style="max-width:240px;padding:7px 12px;font-size:12px" placeholder="Buscar condominio..." value="${String(armSearchVal).replace(/"/g, '&quot;')}" oninput="armSearchVal=this.value;renderArmDetail()">
    <select class="filter-select" data-filter="filial" onchange="renderArmDetail()">
      <option value="">Todas as Filiais</option>
      ${allFiliais.map(f=>`<option value="${f}" ${filial===f?'selected':''}>${f}</option>`).join('')}
    </select>
    <select class="filter-select" data-filter="status" onchange="renderArmDetail()">
      <option value="">Todos os Status</option>
      <option value="Ativo" ${status==='Ativo'?'selected':''}>Ativo</option>
      <option value="Inativo" ${status==='Inativo'?'selected':''}>Inativo</option>
    </select>
    <select class="filter-select" data-filter="cobranca" onchange="armCobrancaFiltro=this.value;renderArmDetail()">
      <option value="">Cobrança: todas</option>
      <option value="sim" ${armCobrancaFiltro==='sim'?'selected':''}>Já cobrando</option>
      <option value="nao" ${armCobrancaFiltro==='nao'?'selected':''}>Sem cobrança</option>
    </select>
    <div style="flex:1"></div>
    <div style="font-size:12px;color:var(--text-muted)">${filtered.length} armários — ${tabLabel}</div>`;
  if (_foco) { const _el = document.querySelector('#arm-filters [data-filter="' + _foco.f + '"]'); if (_el) { _el.focus(); try { if (_foco.s != null) _el.setSelectionRange(_foco.s, _foco.s); } catch (e) {} } }

  document.getElementById('arm-detail-card').innerHTML = `
    <div class="card-header"><div class="card-title">Detalhamento de Armários — ${tabLabel}</div></div>
    <div class="card-body"><div class="table-wrap" style="max-height:50vh;overflow-y:auto">
      <table><thead><tr><th>Condomínio</th><th>Endereço</th><th>Filial</th><th>Fornecedor</th><th style="text-align:center">Portas</th><th>Status</th><th>Cobrança</th><th>Grat.</th><th style="text-align:right">Vl. Gestão</th><th style="text-align:right">Vl. Locação</th><th style="text-align:right">Custo Forn.</th><th style="text-align:right">Vl. Cliente</th><th style="text-align:right">Margem</th><th>Obs.</th><th>Ações</th></tr></thead>
      <tbody>${filtered.map(d=>{
        const m = Number(d.margem || (Number(d.valor_cli||0) - Number(d.custo_forn||0)));
        return `<tr><td>${d.condominio||''}</td><td style="font-size:11px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${(d.endereco||'').replace(/"/g,'&quot;')}">${d.endereco||'—'}</td><td>${d.filial||''}</td><td>${d.fornecedor||''}</td><td style="text-align:center">${d.portas||0}</td><td><span class="badge ${d.status==='Ativo'?'badge-success':'badge-neutral'}">${d.status||''}</span></td><td><span class="badge" style="cursor:pointer;border:none;background:${d.cobrando?'rgba(34,197,94,0.16)':'rgba(245,158,11,0.18)'};color:${d.cobrando?'#16a34a':'#b45309'}" onclick="toggleCobranca(${d.id})" title="Clique para alternar">${d.cobrando?'✓ Cobrando':'Sem cobrança'}</span></td><td><span class="badge ${d.gratificacao==='Sim'?'badge-success':'badge-neutral'}">${d.gratificacao||'Não'}</span></td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(d.custo_gestao||0)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(d.custo_locacao||0)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(d.custo_forn||0)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${d.valor_cli?fmtVal(d.valor_cli):'—'}</td><td style="text-align:right;font-variant-numeric:tabular-nums" class="${m>=0?'val-pos':'val-neg'}">${fmtVal(m)}<div style="font-size:11px;color:var(--text-muted);font-weight:400">${Number(d.valor_cli||0) ? Math.round(m / Number(d.valor_cli) * 100) + '%' : (d.gratificacao === 'Sim' ? 'cortesia' : '—')}</div></td><td style="font-size:11px;max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${(d.observacoes||'').replace(/"/g,'&quot;')}">${d.observacoes||'—'}</td><td style="white-space:nowrap"><button class="btn btn-outline btn-sm" onclick="editArmDetail(${d.id})" style="margin-right:4px">Editar</button><button class="btn btn-outline btn-sm" onclick="deleteArmDetail(${d.id})" style="color:var(--danger)">Excluir</button></td></tr>`;
      }).join('')}</tbody></table>
    </div></div>`;
}

function exportArmExcel() {
  const AD = DATA.armDetail;
  let csv = '﻿';
  csv += 'Condominio;Endereco;Filial;Fornecedor;Portas;Status;Gratificado;Vl. Gestao;Vl. Locacao;Custo Forn.;Valor Cliente;Margem;Observacoes\n';
  AD.forEach(d => {
    const m = Number(d.margem || (Number(d.valor_cli||0) - Number(d.custo_forn||0)));
    csv += [d.condominio||'',d.endereco||'',d.filial||'',d.fornecedor||'',d.portas||0,d.status||'',d.gratificacao||'Não',d.custo_gestao||0,d.custo_locacao||0,d.custo_forn||0,d.valor_cli||0,m,d.observacoes||''].join(';') + '\n';
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'armarios.csv'; a.click();
  URL.revokeObjectURL(url);
}


// ===== ARMARIO CRUD =====
function openArmModal() {
  document.getElementById('arm-modal').classList.add('open');
  document.getElementById('arm-condominio').value = '';
  document.getElementById('arm-filial').value = 'Servis Ceará';
  document.getElementById('arm-fornecedor').value = '';
  document.getElementById('arm-portas').value = '0';
  document.getElementById('arm-status').value = 'Ativo';
  document.getElementById('arm-grat').value = 'Não';
  document.getElementById('arm-cobrando').checked = false;
  document.getElementById('arm-ordem-compra').value = '';
  document.getElementById('arm-numero-nf').value = '';
  document.getElementById('arm-pdf-nf').value = '';
  document.getElementById('arm-custo-gestao').value = '';
  document.getElementById('arm-custo-locacao').value = '';
  document.getElementById('arm-custo').value = '';
  document.getElementById('arm-valor-cli').value = '';
  document.getElementById('arm-endereco').value = '';
  document.getElementById('arm-observacoes').value = '';
  editingArmId = null;
  document.querySelector('#arm-modal h3').textContent = 'Novo Armario';
}
function closeArmModal() { document.getElementById('arm-modal').classList.remove('open'); }
let editingArmId = null;

function editArmDetail(id) {
  const d = DATA.armDetail.find(r => r.id === id);
  if (!d) return;
  editingArmId = id;
  document.getElementById('arm-modal').classList.add('open');
  document.querySelector('#arm-modal h3').textContent = 'Editar Armario';
  document.getElementById('arm-condominio').value = d.condominio || '';
  document.getElementById('arm-filial').value = ({ FORTALEZA: 'Servis Ceará', MANAUS: 'Servis Amazonas', 'MARANHÃO': 'Servis Maranhão', TERESINA: 'Secopi Piauí' })[d.filial] || d.filial || 'Servis Ceará';
  document.getElementById('arm-fornecedor').value = d.fornecedor || '';
  document.getElementById('arm-portas').value = d.portas || 0;
  document.getElementById('arm-status').value = d.status || 'Ativo';
  document.getElementById('arm-grat').value = d.gratificacao || 'Não';
  document.getElementById('arm-ordem-compra').value = d.ordem_compra || '';
  document.getElementById('arm-numero-nf').value = d.numero_nf || '';
  document.getElementById('arm-pdf-nf').value = d.pdf_nf_url || '';
  document.getElementById('arm-custo-gestao').value = d.custo_gestao || '';
  document.getElementById('arm-custo-locacao').value = d.custo_locacao || '';
  document.getElementById('arm-custo').value = d.custo_forn || '';
  document.getElementById('arm-valor-cli').value = d.valor_cli || '';
  document.getElementById('arm-endereco').value = d.endereco || '';
  document.getElementById('arm-observacoes').value = d.observacoes || '';
  document.getElementById('arm-cobrando').checked = !!d.cobrando;
}

async function deleteArmDetail(id) {
  if (!sb || !confirm('Excluir este armario?')) return;
  const { error } = await sb.from('armarios_detail').delete().eq('id', id);
  if (error) { showToast('Erro: ' + error.message, true); return; }
  showToast('Armario excluido');
  await refreshData();
}

async function toggleCobranca(id) {
  const d = DATA.armDetail.find(r => r.id === id);
  if (!d || !sb) return;
  const novo = !d.cobrando;
  d.cobrando = novo;
  renderArmDetail();
  const { error } = await sb.from('armarios_detail').update({ cobrando: novo }).eq('id', id);
  if (error) { d.cobrando = !novo; renderArmDetail(); showToast('Erro ao salvar cobranca', true); } else { showToast(novo ? 'Fornecedor marcado como COBRANDO' : 'Marcado como SEM cobranca'); }
}

async function saveArmario() {
  if (!sb) { showToast('Sem conexao', true); return; }
  const condominio = document.getElementById('arm-condominio').value.trim();
  if (!condominio) { showToast('Preencha o condominio', true); return; }
  const custoGestao = parseFloat(document.getElementById('arm-custo-gestao').value) || 0;
  const custoLocacao = parseFloat(document.getElementById('arm-custo-locacao').value) || 0;
  const custoForn = parseFloat(document.getElementById('arm-custo').value) || 0;
  const valorCli = parseFloat(document.getElementById('arm-valor-cli').value) || 0;
  const obj = {
    condominio,
    filial: document.getElementById('arm-filial').value,
    fornecedor: document.getElementById('arm-fornecedor').value,
    portas: parseInt(document.getElementById('arm-portas').value) || 0,
    status: document.getElementById('arm-status').value,
    gratificacao: document.getElementById('arm-grat').value,
    ordem_compra: document.getElementById('arm-ordem-compra').value.trim(),
    numero_nf: document.getElementById('arm-numero-nf').value.trim(),
    pdf_nf_url: document.getElementById('arm-pdf-nf').value.trim(),
    custo_gestao: custoGestao,
    custo_locacao: custoLocacao,
    custo_forn: custoForn,
    valor_cli: valorCli,
    margem: valorCli - custoForn,
    endereco: document.getElementById('arm-endereco').value.trim(),
    observacoes: document.getElementById('arm-observacoes').value.trim(),
    cobrando: document.getElementById('arm-cobrando').checked,
  };
  let error;
  if (editingArmId) {
    ({ error } = await sb.from('armarios_detail').update(obj).eq('id', editingArmId));
  } else {
    ({ error } = await sb.from('armarios_detail').insert(obj));
  }
  if (error) { showToast('Erro: ' + error.message, true); return; }
  showToast(editingArmId ? 'Armario atualizado!' : 'Armario adicionado!');
  closeArmModal();
  await refreshData();
}

