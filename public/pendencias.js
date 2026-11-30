// ===== RELATÓRIO DE PENDÊNCIAS (por registro, com evidência/foto, por filial) =====
// Tabela: torres_pendencias | Fotos: Supabase Storage bucket "pendencias"
// Cada pendência é uma linha: filial, cliente/torre, responsável, descrição, foto(s),
// status (aberto/resolvido), prazo. Saída: PDF/impressão por filial.

const PEND_BUCKET = 'pendencias';
const PEND_FILIAIS_BASE = ['Servis Ceará','Servis Amazonas','Servis Maranhão','Secopi Piauí','Sideraltech'];
let pendFiltro = { filial: '', status: '' };     // '' = todos
let pendFotosNovas = [];                          // File[] a enviar ao salvar
let pendFotosMantidas = [];                       // [{url,path}] já salvas (ao editar)

function pendEsc(v){ return String(v==null?'':v).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function pendDataBR(d){ if(!d) return '—'; const s=String(d).slice(0,10); const [a,m,x]=s.split('-'); return x?`${x}/${m}/${a}`:s; }
function pendDiasAte(d){ if(!d) return null; const hoje=new Date(); hoje.setHours(0,0,0,0); const alvo=new Date(String(d).slice(0,10)+'T00:00:00'); return Math.round((alvo-hoje)/864e5); }

function pendFiliaisLista(){
  const nomes = new Set(PEND_FILIAIS_BASE);
  (DATA.torres||[]).forEach(d=>{ if(d.filial) nomes.add(d.filial); });
  (DATA.pendencias||[]).forEach(d=>{ if(d.filial) nomes.add(d.filial); });
  return [...nomes].sort();
}

function pendFiltradas(){
  return (DATA.pendencias||[]).filter(p=>{
    if(pendFiltro.filial && (p.filial||'Sem filial')!==pendFiltro.filial) return false;
    if(pendFiltro.status && (p.status||'aberto')!==pendFiltro.status) return false;
    return true;
  }).sort((a,b)=>{
    // abertos primeiro, depois por prazo (mais antigo/atrasado primeiro), depois criação desc
    const sa=(a.status||'aberto')==='aberto'?0:1, sb=(b.status||'aberto')==='aberto'?0:1;
    if(sa!==sb) return sa-sb;
    const pa=a.prazo||'9999', pb=b.prazo||'9999';
    if(pa!==pb) return pa<pb?-1:1;
    return (b.created_at||'')<(a.created_at||'')?-1:1;
  });
}

function renderPendencias(){
  const all = DATA.pendencias||[];
  const abertas = all.filter(p=>(p.status||'aberto')==='aberto');
  const resolvidas = all.filter(p=>(p.status||'aberto')==='resolvido');
  const atrasadas = abertas.filter(p=>p.prazo && (pendDiasAte(p.prazo)??0)<0);
  const filiaisComAberta = new Set(abertas.map(p=>p.filial||'Sem filial')).size;

  const kpis=document.getElementById('pend-kpis');
  if(kpis) kpis.innerHTML =
    kpiCard({label:'Pendências abertas', value:abertas.length, color:abertas.length?'warning':'accent', icon:'alert',
      tag: atrasadas.length?`${atrasadas.length} atrasada${atrasadas.length===1?'':'s'}`:'em dia', tagCls: atrasadas.length?'kpi-tag-down':'kpi-tag-up',
      sub:`${filiaisComAberta} filial${filiaisComAberta===1?'':'is'} com pendência`}) +
    kpiCard({label:'Atrasadas', value:atrasadas.length, color:atrasadas.length?'danger':'accent', icon:'clock', sub:'prazo vencido e ainda aberta'}) +
    kpiCard({label:'Resolvidas', value:resolvidas.length, color:'blue', icon:'check', sub:'histórico de pendências fechadas'}) +
    kpiCard({label:'Total de registros', value:all.length, color:'neutral', icon:'list', sub:'todas as pendências cadastradas'});

  // filtros (filial + status) — estilo inline, sem depender de classes externas
  const fil=document.getElementById('pend-filters');
  if(fil){
    const filiais = pendFiliaisLista();
    const cont = f => all.filter(p=>(p.filial||'Sem filial')===f && (p.status||'aberto')==='aberto').length;
    const base='display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:16px;border:1px solid var(--border);font-size:12px;cursor:pointer;background:var(--card,transparent);color:var(--text-secondary)';
    const on='background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600';
    const chip=(label,active,fn,n)=>`<button style="${base}${active?';'+on:''}" onclick="${fn}">${pendEsc(label)}${n?` <span style="background:${active?'rgba(255,255,255,.25)':'var(--row-hover,rgba(128,128,128,.15))'};border-radius:10px;padding:0 6px;font-size:11px">${n}</span>`:''}</button>`;
    let h = '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">';
    h += '<span style="font-size:11px;color:var(--text-muted);margin-right:4px">Filial:</span>';
    h += chip('Todas', !pendFiltro.filial, `pendSetFiltro('filial','')`, 0);
    filiais.forEach(f=>{ h += chip(f, pendFiltro.filial===f, `pendSetFiltro('filial',${JSON.stringify(f).replace(/"/g,'&quot;')})`, cont(f)); });
    h += '</div><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px">';
    h += '<span style="font-size:11px;color:var(--text-muted);margin-right:4px">Status:</span>';
    h += chip('Todos', !pendFiltro.status, `pendSetFiltro('status','')`, 0);
    h += chip('Abertas', pendFiltro.status==='aberto', `pendSetFiltro('status','aberto')`, 0);
    h += chip('Resolvidas', pendFiltro.status==='resolvido', `pendSetFiltro('status','resolvido')`, 0);
    h += '</div>';
    fil.innerHTML = h;
  }

  // lista
  const lista=document.getElementById('pend-lista');
  if(!lista) return;
  const rows = pendFiltradas();
  if(!rows.length){
    lista.innerHTML = `<div class="card"><div class="card-body" style="text-align:center;color:var(--text-muted);padding:40px">
      Nenhuma pendência ${pendFiltro.filial||pendFiltro.status?'com esse filtro':'cadastrada'}.
      <br><button class="btn btn-accent" style="margin-top:14px" onclick="openPendModal()">+ Nova pendência</button></div></div>`;
    updateNavBadges();
    return;
  }
  lista.innerHTML = rows.map(pendCard).join('');
  updateNavBadges();
}

function pendCard(p){
  const aberto=(p.status||'aberto')==='aberto';
  const dias = aberto && p.prazo ? pendDiasAte(p.prazo) : null;
  const atrasada = dias!=null && dias<0;
  const fotos = Array.isArray(p.fotos)?p.fotos:[];
  const statusBadge = aberto
    ? `<span class="badge ${atrasada?'badge-danger':'badge-warning'}">${atrasada?`Atrasada ${Math.abs(dias)}d`:'Aberta'}</span>`
    : `<span class="badge badge-success">Resolvida</span>`;
  const thumbs = fotos.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">`+
    fotos.map(f=>`<a href="${pendEsc(f.url)}" target="_blank" rel="noopener" title="Abrir evidência"><img src="${pendEsc(f.url)}" style="width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--border)"></a>`).join('')+`</div>` : '';
  return `<div class="card" style="margin-bottom:12px${atrasada?';border-left:3px solid var(--danger)':''}"><div class="card-body">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div style="flex:1;min-width:240px">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">
          <span class="badge badge-blue">${pendEsc(p.filial||'Sem filial')}</span>
          ${statusBadge}
          ${p.prazo?`<span style="font-size:11px;color:var(--text-muted)">Prazo: ${pendDataBR(p.prazo)}</span>`:''}
        </div>
        <div style="font-weight:700;font-size:15px">${pendEsc(p.cliente||'—')}${p.codigo_cliente?` <span style="font-weight:400;color:var(--text-muted);font-size:12px">(${pendEsc(p.codigo_cliente)})</span>`:''}</div>
        <div style="margin-top:4px;white-space:pre-wrap">${pendEsc(p.descricao||'')}</div>
        ${p.responsavel?`<div style="margin-top:6px;font-size:13px"><b>Responsável:</b> ${pendEsc(p.responsavel)}</div>`:''}
        ${p.observacao?`<div style="margin-top:4px;font-size:12px;color:var(--text-muted)">${pendEsc(p.observacao)}</div>`:''}
        ${thumbs}
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;min-width:130px">
        <button class="btn btn-sm ${aberto?'btn-accent':'btn-outline'}" onclick="pendToggleStatus('${p.id}')">${aberto?'✓ Marcar resolvida':'↺ Reabrir'}</button>
        <button class="btn btn-sm btn-outline" onclick="openPendModal('${p.id}')">Editar</button>
        <button class="btn btn-sm btn-outline" style="color:var(--danger)" onclick="pendDelete('${p.id}')">Excluir</button>
      </div>
    </div></div></div>`;
}

function pendSetFiltro(k,v){ pendFiltro[k]=v; renderPendencias(); }

// ===== MODAL =====
function openPendModal(id){
  pendFotosNovas=[]; pendFotosMantidas=[];
  const sel=document.getElementById('pend-filial');
  const filiais=pendFiliaisLista();
  sel.innerHTML = filiais.map(f=>`<option value="${pendEsc(f)}">${pendEsc(f)}</option>`).join('');
  // datalist de clientes/torres
  const dl=document.getElementById('pend-clientes-datalist');
  if(dl){ const nomes=[...new Set((DATA.torres||[]).map(d=>d.cliente).filter(Boolean))].sort();
    dl.innerHTML = nomes.map(n=>`<option value="${pendEsc(n)}">`).join(''); }

  const p = id ? (DATA.pendencias||[]).find(x=>String(x.id)===String(id)) : null;
  document.getElementById('pend-modal-title').textContent = p?'Editar pendência':'Nova pendência';
  document.getElementById('pend-edit-id').value = p?p.id:'';
  document.getElementById('pend-filial').value = p?.filial || (pendFiltro.filial||filiais[0]||'');
  document.getElementById('pend-cliente').value = p?.cliente || '';
  document.getElementById('pend-responsavel').value = p?.responsavel || '';
  document.getElementById('pend-prazo').value = p?.prazo ? String(p.prazo).slice(0,10) : '';
  document.getElementById('pend-descricao').value = p?.descricao || '';
  document.getElementById('pend-status').value = p?.status || 'aberto';
  document.getElementById('pend-codigo').value = p?.codigo_cliente || '';
  document.getElementById('pend-obs').value = p?.observacao || '';
  document.getElementById('pend-fotos-input').value='';
  pendFotosMantidas = p && Array.isArray(p.fotos) ? [...p.fotos] : [];
  pendRenderPreview();
  document.getElementById('pend-modal').classList.add('open');
}
function closePendModal(){ document.getElementById('pend-modal').classList.remove('open'); pendFotosNovas=[]; pendFotosMantidas=[]; }

function pendPreviewFotos(ev){
  const files=[...(ev.target.files||[])];
  files.forEach(f=>{ if(f && f.type.startsWith('image/')) pendFotosNovas.push(f); });
  ev.target.value='';
  pendRenderPreview();
}
function pendRenderPreview(){
  const box=document.getElementById('pend-fotos-preview'); if(!box) return;
  let h='';
  pendFotosMantidas.forEach((f,i)=>{ h+=`<div style="position:relative"><img src="${pendEsc(f.url)}" style="width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--border)"><button type="button" onclick="pendRemoveFoto('m',${i})" style="position:absolute;top:-6px;right:-6px;background:var(--danger);color:#fff;border:none;border-radius:50%;width:20px;height:20px;cursor:pointer;font-size:12px;line-height:1">×</button></div>`; });
  pendFotosNovas.forEach((f,i)=>{ const url=URL.createObjectURL(f); h+=`<div style="position:relative"><img src="${url}" style="width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--accent)"><button type="button" onclick="pendRemoveFoto('n',${i})" style="position:absolute;top:-6px;right:-6px;background:var(--danger);color:#fff;border:none;border-radius:50%;width:20px;height:20px;cursor:pointer;font-size:12px;line-height:1">×</button></div>`; });
  box.innerHTML = h || '<span style="font-size:12px;color:var(--text-muted)">Nenhuma foto selecionada</span>';
}
function pendRemoveFoto(tipo,i){ if(tipo==='m') pendFotosMantidas.splice(i,1); else pendFotosNovas.splice(i,1); pendRenderPreview(); }

async function pendUploadFotos(){
  const out=[];
  for(let i=0;i<pendFotosNovas.length;i++){
    const f=pendFotosNovas[i];
    const ext=(f.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg';
    const path=`${Date.now()}_${Math.random().toString(36).slice(2,8)}_${i}.${ext}`;
    const { error } = await sb.storage.from(PEND_BUCKET).upload(path, f, { cacheControl:'3600', upsert:false, contentType:f.type||'image/jpeg' });
    if(error) throw new Error('Falha ao enviar foto: '+error.message);
    const { data } = sb.storage.from(PEND_BUCKET).getPublicUrl(path);
    out.push({ url:data.publicUrl, path });
  }
  return out;
}

async function savePend(){
  const filial=document.getElementById('pend-filial').value.trim();
  const descricao=document.getElementById('pend-descricao').value.trim();
  if(!filial){ showToast('Selecione a filial', true); return; }
  if(!descricao){ showToast('Descreva a pendência', true); return; }
  const btn=document.getElementById('pend-save-btn'); btn.disabled=true; btn.textContent='Salvando...';
  try{
    const novas = await pendUploadFotos();
    const fotos = [...pendFotosMantidas, ...novas];
    const status=document.getElementById('pend-status').value;
    const row={
      filial,
      cliente: document.getElementById('pend-cliente').value.trim() || null,
      codigo_cliente: document.getElementById('pend-codigo').value.trim() || null,
      responsavel: document.getElementById('pend-responsavel').value.trim() || null,
      descricao,
      prazo: document.getElementById('pend-prazo').value || null,
      status,
      fotos,
      observacao: document.getElementById('pend-obs').value.trim() || null,
      resolvido_em: status==='resolvido' ? new Date().toISOString() : null,
    };
    const id=document.getElementById('pend-edit-id').value;
    let error;
    if(id){ ({ error } = await sb.from('torres_pendencias').update(row).eq('id', id)); }
    else { ({ error } = await sb.from('torres_pendencias').insert(row)); }
    if(error) throw error;
    showToast('Pendência salva!');
    closePendModal();
    await loadTables(['torres_pendencias'], true);
    renderPendencias();
  }catch(e){ showToast('Erro: '+(e.message||e), true); }
  finally{ btn.disabled=false; btn.textContent='Salvar'; }
}

async function pendToggleStatus(id){
  const p=(DATA.pendencias||[]).find(x=>String(x.id)===String(id)); if(!p) return;
  const novo=(p.status||'aberto')==='aberto'?'resolvido':'aberto';
  const { error } = await sb.from('torres_pendencias').update({ status:novo, resolvido_em: novo==='resolvido'?new Date().toISOString():null }).eq('id', id);
  if(error){ showToast('Erro: '+error.message, true); return; }
  p.status=novo; p.resolvido_em = novo==='resolvido'?new Date().toISOString():null;
  showToast(novo==='resolvido'?'Marcada como resolvida':'Reaberta');
  renderPendencias();
}

async function pendDelete(id){
  if(!confirm('Excluir esta pendência e suas fotos? Esta ação não pode ser desfeita.')) return;
  const p=(DATA.pendencias||[]).find(x=>String(x.id)===String(id));
  try{
    const paths=(p && Array.isArray(p.fotos)?p.fotos:[]).map(f=>f.path).filter(Boolean);
    if(paths.length){ try{ await sb.storage.from(PEND_BUCKET).remove(paths); }catch(e){} }
    const { error } = await sb.from('torres_pendencias').delete().eq('id', id);
    if(error) throw error;
    DATA.pendencias=(DATA.pendencias||[]).filter(x=>String(x.id)!==String(id));
    showToast('Pendência excluída');
    renderPendencias();
  }catch(e){ showToast('Erro: '+(e.message||e), true); }
}

// ===== PDF / IMPRESSÃO POR FILIAL =====
function imprimirPendencias(){
  const rows=pendFiltradas();
  if(!rows.length){ showToast('Nada para imprimir com esse filtro', true); return; }
  // agrupa por filial
  const porFilial={};
  rows.forEach(p=>{ const f=p.filial||'Sem filial'; (porFilial[f]=porFilial[f]||[]).push(p); });
  const hoje=new Date().toLocaleDateString('pt-BR');
  const escopo = pendFiltro.status==='aberto'?'pendências abertas':pendFiltro.status==='resolvido'?'pendências resolvidas':'todas as pendências';
  let html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório de Pendências</title>
  <style>
    *{box-sizing:border-box} body{font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;margin:28px;font-size:13px}
    h1{font-size:20px;margin:0 0 2px} .sub{color:#666;font-size:12px;margin-bottom:18px}
    h2{font-size:16px;margin:26px 0 8px;padding-bottom:6px;border-bottom:2px solid #333;page-break-after:avoid}
    .item{border:1px solid #ccc;border-radius:8px;padding:12px 14px;margin-bottom:12px;page-break-inside:avoid}
    .tags{margin-bottom:6px} .tag{display:inline-block;font-size:11px;padding:2px 8px;border-radius:10px;margin-right:6px}
    .t-ab{background:#fde68a;color:#7c2d12} .t-at{background:#fecaca;color:#7f1d1d} .t-ok{background:#bbf7d0;color:#14532d} .t-fil{background:#dbeafe;color:#1e3a8a}
    .cli{font-weight:bold;font-size:14px} .desc{margin:4px 0;white-space:pre-wrap}
    .meta{font-size:12px;color:#444;margin-top:4px} .fotos{margin-top:8px}
    .fotos img{width:150px;height:150px;object-fit:cover;border:1px solid #ccc;border-radius:6px;margin:4px 6px 0 0}
    .foot{margin-top:6px;font-size:11px;color:#888}
    @media print{body{margin:14mm} .noprint{display:none}}
  </style></head><body>
  <div class="noprint" style="margin-bottom:14px"><button onclick="window.print()" style="padding:8px 16px;font-size:14px;cursor:pointer">🖨 Imprimir / Salvar PDF</button></div>
  <h1>Relatório de Pendências — Torres Servis</h1>
  <div class="sub">Emitido em ${hoje} · ${escopo}${pendFiltro.filial?` · filial: ${pendEsc(pendFiltro.filial)}`:''} · ${rows.length} registro(s)</div>`;
  Object.keys(porFilial).sort().forEach(f=>{
    const lista=porFilial[f];
    const ab=lista.filter(p=>(p.status||'aberto')==='aberto').length;
    html+=`<h2>${pendEsc(f)} <span style="font-weight:normal;font-size:12px;color:#666">(${lista.length} · ${ab} aberta${ab===1?'':'s'})</span></h2>`;
    lista.forEach(p=>{
      const aberto=(p.status||'aberto')==='aberto';
      const dias=aberto&&p.prazo?pendDiasAte(p.prazo):null; const atras=dias!=null&&dias<0;
      const fotos=Array.isArray(p.fotos)?p.fotos:[];
      html+=`<div class="item"><div class="tags">
        <span class="tag t-fil">${pendEsc(p.filial||'Sem filial')}</span>
        <span class="tag ${aberto?(atras?'t-at':'t-ab'):'t-ok'}">${aberto?(atras?'ATRASADA '+Math.abs(dias)+'d':'ABERTA'):'RESOLVIDA'}</span>
        ${p.prazo?`<span style="font-size:11px;color:#666">Prazo: ${pendDataBR(p.prazo)}</span>`:''}</div>
        <div class="cli">${pendEsc(p.cliente||'—')}${p.codigo_cliente?` (${pendEsc(p.codigo_cliente)})`:''}</div>
        <div class="desc">${pendEsc(p.descricao||'')}</div>
        ${p.responsavel?`<div class="meta"><b>Responsável:</b> ${pendEsc(p.responsavel)}</div>`:''}
        ${p.observacao?`<div class="meta">${pendEsc(p.observacao)}</div>`:''}
        ${fotos.length?`<div class="fotos">${fotos.map(ft=>`<img src="${pendEsc(ft.url)}">`).join('')}</div>`:''}
        <div class="foot">Registrada em ${p.created_at?new Date(p.created_at).toLocaleDateString('pt-BR'):'—'}</div>
      </div>`;
    });
  });
  html+=`</body></html>`;
  const w=window.open('','_blank');
  if(!w){ showToast('Permita pop-ups para gerar o PDF', true); return; }
  w.document.open(); w.document.write(html); w.document.close();
}
