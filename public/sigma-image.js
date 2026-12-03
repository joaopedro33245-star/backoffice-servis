// ===== SIGMA IMAGE =====
let siSearch = '', siFilial = '', siStatus = '';
let editingSIId = null;

function renderSigmaImage() {
  const SI = DATA.sigmaImage || [];
  const total = SI.length;
  const ativos = SI.filter(d => d.status === 'Ativo').length;
  const inativos = total - ativos;
  const totalCam = SI.reduce((s, d) => s + Number(d.qtd_cameras || 0), 0);
  const custo = SI.reduce((s, d) => s + Number(d.custo_mensal || 0), 0);
  const receita = SI.reduce((s, d) => s + Number(d.valor_mensal || 0), 0);
  const margem = receita - custo;

  document.getElementById('si-kpis').innerHTML = `
    <div class="kpi-card"><div class="kpi-card-stripe" style="background:#38bdf8"></div><div class="kpi-card-icon" style="background:rgba(56,189,248,0.12)"><svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg></div><div class="kpi-label">Clientes</div><div class="kpi-value" style="color:#38bdf8">${total}</div><div class="kpi-sub">${ativos} ativos · ${inativos} inativos</div></div>
    <div class="kpi-card"><div class="kpi-card-stripe" style="background:#a78bfa"></div><div class="kpi-card-icon" style="background:rgba(167,139,250,0.12)"><svg viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2"><path d="M14.5 4h-5L7 7H4a2 2 0 00-2 2v9a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg></div><div class="kpi-label">Câmeras</div><div class="kpi-value" style="color:#a78bfa">${totalCam}</div><div class="kpi-sub">canais com imagem</div></div>
    <div class="kpi-card"><div class="kpi-card-stripe" style="background:var(--danger)"></div><div class="kpi-card-icon" style="background:rgba(239,68,68,0.12)"><svg viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg></div><div class="kpi-label">Custo / mês</div><div class="kpi-value" style="color:var(--danger)">${fmtVal(custo)}</div><div class="kpi-sub">fornecedor / servidor</div></div>
    <div class="kpi-card"><div class="kpi-card-stripe" style="background:var(--accent)"></div><div class="kpi-card-icon" style="background:var(--accent-dim)"><svg viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg></div><div class="kpi-label">Receita / mês</div><div class="kpi-value accent">${fmtVal(receita)}</div><div class="kpi-sub">o que os clientes pagam</div></div>
    <div class="kpi-card"><div class="kpi-card-stripe" style="background:${margem >= 0 ? 'var(--accent)' : 'var(--danger)'}"></div><div class="kpi-card-icon" style="background:rgba(148,163,184,0.12)"><svg viewBox="0 0 24 24" fill="none" stroke="${margem >= 0 ? 'var(--accent)' : 'var(--danger)'}" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/></svg></div><div class="kpi-label">Margem / mês</div><div class="kpi-value" style="color:${margem >= 0 ? 'var(--accent)' : 'var(--danger)'}">${(margem < 0 ? '−' : '') + fmtVal(Math.abs(margem))}</div><div class="kpi-sub">${receita ? Math.round(margem / receita * 100) + '% de margem' : '—'}</div></div>`;

  const filiais = [...new Set(SI.map(d => d.filial).filter(Boolean))].sort();
  document.getElementById('si-filters').innerHTML = `
    <input class="form-input" data-sif="search" style="max-width:240px;padding:7px 12px;font-size:12px" placeholder="Buscar cliente..." value="${String(siSearch).replace(/"/g, '&quot;')}" oninput="siSearch=this.value;renderSigmaImage()">
    <select class="filter-select" onchange="siFilial=this.value;renderSigmaImage()"><option value="">Todas as Filiais</option>${filiais.map(f => `<option value="${f}" ${siFilial === f ? 'selected' : ''}>${f}</option>`).join('')}</select>
    <select class="filter-select" onchange="siStatus=this.value;renderSigmaImage()"><option value="">Todos os Status</option><option value="Ativo" ${siStatus === 'Ativo' ? 'selected' : ''}>Ativo</option><option value="Inativo" ${siStatus === 'Inativo' ? 'selected' : ''}>Inativo</option></select>
    <div style="flex:1"></div>`;
  const _f = document.querySelector('#si-filters [data-sif="search"]');
  if (_f && document.activeElement !== _f && siSearch) { _f.focus(); _f.setSelectionRange(siSearch.length, siSearch.length); }

  let filtered = SI.filter(d => {
    if (siFilial && (d.filial || '') !== siFilial) return false;
    if (siStatus && (d.status || '') !== siStatus) return false;
    if (siSearch && !(d.nome_cliente || '').toLowerCase().includes(siSearch.toLowerCase())) return false;
    return true;
  });

  document.getElementById('si-table').innerHTML = `
    <div class="card-header"><div class="card-title">Clientes do Sigma Image — ${filtered.length}</div></div>
    <div class="card-body"><div class="table-wrap" style="max-height:55vh;overflow-y:auto">
      <table><thead><tr><th>Cliente</th><th>Filial</th><th style="text-align:center">Câmeras</th><th>Servidor</th><th>Status</th><th style="text-align:right">Custo</th><th style="text-align:right">Valor</th><th style="text-align:right">Margem</th><th>Obs.</th><th>Ações</th></tr></thead>
      <tbody>${filtered.map(d => {
        const m = Number(d.valor_mensal || 0) - Number(d.custo_mensal || 0);
        return `<tr><td>${d.nome_cliente || ''}</td><td>${d.filial || ''}</td><td style="text-align:center">${d.qtd_cameras || 0}</td><td>${d.servidor || '—'}</td><td><span class="badge ${d.status === 'Ativo' ? 'badge-success' : 'badge-neutral'}">${d.status || ''}</span></td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(d.custo_mensal || 0)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${fmtVal(d.valor_mensal || 0)}</td><td style="text-align:right;font-variant-numeric:tabular-nums" class="${m >= 0 ? 'val-pos' : 'val-neg'}">${fmtVal(m)}</td><td style="font-size:11px;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${(d.observacoes || '').replace(/"/g, '&quot;')}">${d.observacoes || '—'}</td><td style="white-space:nowrap"><button class="btn btn-outline btn-sm" onclick="editSI(${d.id})" style="margin-right:4px">Editar</button><button class="btn btn-outline btn-sm" onclick="deleteSI(${d.id})" style="color:var(--danger)">Excluir</button></td></tr>`;
      }).join('')}${filtered.length ? '' : '<tr><td colspan="10" style="padding:16px;text-align:center;color:var(--text-muted)">Nenhum cliente ainda. Clique em "+ Novo Cliente".</td></tr>'}</tbody></table>
    </div></div>`;
}

function openSIModal() {
  editingSIId = null;
  document.getElementById('si-modal').classList.add('open');
  document.querySelector('#si-modal h3').textContent = 'Novo Cliente — Sigma Image';
  ['si-nome', 'si-servidor', 'si-obs'].forEach(i => document.getElementById(i).value = '');
  document.getElementById('si-filial').value = 'Servis Ceará';
  document.getElementById('si-status').value = 'Ativo';
  document.getElementById('si-cameras').value = '0';
  document.getElementById('si-custo').value = '';
  document.getElementById('si-valor').value = '';
}

function editSI(id) {
  const d = (DATA.sigmaImage || []).find(r => r.id === id);
  if (!d) return;
  editingSIId = id;
  document.getElementById('si-modal').classList.add('open');
  document.querySelector('#si-modal h3').textContent = 'Editar Cliente — Sigma Image';
  document.getElementById('si-nome').value = d.nome_cliente || '';
  document.getElementById('si-filial').value = d.filial || 'Servis Ceará';
  document.getElementById('si-status').value = d.status || 'Ativo';
  document.getElementById('si-cameras').value = d.qtd_cameras || 0;
  document.getElementById('si-servidor').value = d.servidor || '';
  document.getElementById('si-custo').value = d.custo_mensal || '';
  document.getElementById('si-valor').value = d.valor_mensal || '';
  document.getElementById('si-obs').value = d.observacoes || '';
}

function closeSIModal() { document.getElementById('si-modal').classList.remove('open'); }

async function saveSI() {
  if (!sb) { showToast('Sem conexao', true); return; }
  const nome = document.getElementById('si-nome').value.trim();
  if (!nome) { showToast('Preencha o cliente', true); return; }
  const custo = parseFloat(document.getElementById('si-custo').value) || 0;
  const valor = parseFloat(document.getElementById('si-valor').value) || 0;
  const obj = {
    nome_cliente: nome,
    filial: document.getElementById('si-filial').value,
    status: document.getElementById('si-status').value,
    qtd_cameras: parseInt(document.getElementById('si-cameras').value) || 0,
    servidor: document.getElementById('si-servidor').value.trim(),
    custo_mensal: custo,
    valor_mensal: valor,
    margem_mensal: valor - custo,
    observacoes: document.getElementById('si-obs').value.trim(),
  };
  let error;
  if (editingSIId) { ({ error } = await sb.from('sigma_image_detail').update(obj).eq('id', editingSIId)); }
  else { ({ error } = await sb.from('sigma_image_detail').insert(obj)); }
  if (error) { showToast('Erro: ' + error.message, true); return; }
  closeSIModal();
  showToast('Cliente salvo');
  await refreshData();
}

async function deleteSI(id) {
  if (!sb || !confirm('Excluir este cliente do Sigma Image?')) return;
  const { error } = await sb.from('sigma_image_detail').delete().eq('id', id);
  if (error) { showToast('Erro: ' + error.message, true); return; }
  showToast('Cliente excluido');
  await refreshData();
}

function exportSIExcel() {
  const SI = DATA.sigmaImage || [];
  let csv = '﻿';
  csv += 'Cliente;Filial;Cameras;Servidor;Status;Custo;Valor;Margem;Observacoes\n';
  SI.forEach(d => {
    const m = Number(d.valor_mensal || 0) - Number(d.custo_mensal || 0);
    csv += [d.nome_cliente, d.filial, d.qtd_cameras, d.servidor, d.status, d.custo_mensal, d.valor_mensal, m, (d.observacoes || '').replace(/[\n;]/g, ' ')].map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(';') + '\n';
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = u; a.download = 'sigma_image.csv'; a.click();
  URL.revokeObjectURL(u);
}
