const APP_VERSION = "2026-12-26.3";
/* ============================  ESTADO Y ALMACENAMIENTO  ============================
   Todo se guarda en este dispositivo (localStorage). Haz copias desde Ajustes. */
let LSKEY = "plan1800.v1";
const DOCS = ["settings","meals","weights","weeknotes","shopping"];
let state = {
  settings:{ inicio:null, pesoIni:OBJETIVO.pesoIni, pesoObj:OBJETIVO.pesoObj },
  meals:{}, weights:{}, weeknotes:{}, shopping:{}
};
let tab="hoy", cursor=todayISO(), chartMode="tendencia";
const PERFILES = {alvaro:"Álvaro", magdalena:"Magdalena"};
let perfil = "alvaro";
try{ const sp = localStorage.getItem("plan1800.perfil"); if(PERFILES[sp]) perfil = sp; }catch(e){}

/* ---- fechas ---- */
function pad(n){return String(n).padStart(2,"0")}
function todayISO(){const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
function parseISO(s){const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)}
function isoOf(d){return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`}
function addDays(iso,n){const d=parseISO(iso);d.setDate(d.getDate()+n);return isoOf(d)}
function mondayOf(iso){const d=parseISO(iso);const w=(d.getDay()+6)%7;d.setDate(d.getDate()-w);return isoOf(d)}
function daysBetween(a,b){return Math.round((parseISO(b)-parseISO(a))/86400000)}
const DIAS=["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
const MESES=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
function fechaLarga(iso){const d=parseISO(iso);const t=`${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;return t[0].toUpperCase()+t.slice(1)}
function fechaCorta(iso){const d=parseISO(iso);return `${d.getDate()} ${MESES[d.getMonth()]}`}

/* ---- qué toca cada día ---- */
function semanaDelPlan(iso){
  const ini = state.settings.inicio || INICIO_DEFECTO;
  return Math.floor(daysBetween(mondayOf(ini), mondayOf(iso))/7) + 1;
}
/* El plan avanza tanda a tanda (2 por semana: domingo y miércoles).
   settings.desfase = tandas corridas hacia delante para no saltarse ninguna comida;
   settings.arranque = primer día que cuenta el plan. */
function arranqueISO(){ return state.settings.arranque || state.settings.inicio || INICIO_DEFECTO; }
function planDe(iso){
  const sem = semanaDelPlan(iso);
  const dow = parseISO(iso).getDay();         // 0 dom … 6 sab
  if(sem < 1 || iso < arranqueISO()) return {antes:true, sem, semPlan:1};
  if(dow===0){
    const q = planDe(addDays(iso,1));
    return {libre:true, sem, semPlan:q.semPlan||1, S:SEMANAS[(q.semPlan||1)-1]};
  }
  const k = 2*(sem-1) + (dow<=3 ? 0 : 1) - (+state.settings.desfase||0);
  if(k < 0) return {libre:true, arranque:true, sem, semPlan:1, S:SEMANAS[0]};
  const cyc = k % (SEMANAS.length*2);
  const semPlan = Math.floor(cyc/2)+1, lotePlan = cyc%2 ? "mie" : "dom";
  const lote = dow<=3 ? "dom" : "mie";
  const base = SEMANAS[semPlan-1].lotes[lotePlan];
  const L = lote===lotePlan ? base : Object.assign({}, base, lote==="dom"
    ? {cocina:"Domingo", dias:"lunes, martes y miércoles"} : {cocina:"Miércoles", dias:"jueves, viernes y sábado"});
  const extra = (HYROX && HYROX.dias.includes(dow)) ? HYROX.extra : null;
  return {sem, semPlan, S:SEMANAS[semPlan-1], lote, lotePlan, L, extra};
}
function primerTupper(){
  const a = arranqueISO();
  for(let i=0;i<14;i++){ const d = addDays(a,i); if(planDe(d).L) return d; }
  return a;
}
/* convierte un día de arranque en inicio + desfase */
function arranqueDe(a){
  const dow = parseISO(a).getDay(), lun = mondayOf(a);
  if(dow===0) return {inicio:addDays(a,1), desfase:0, arranque:addDays(a,1)};
  if(dow===1) return {inicio:a, desfase:0, arranque:a};
  if(dow<=3) return {inicio:lun, desfase:1, arranque:addDays(lun,2)};
  return {inicio:addDays(lun,7), desfase:0, arranque:addDays(lun,7)};
}
/* Álvaro arranca el miércoles 16 dic 2026 sin saltarse ninguna comida */
function migrar(){
  if(perfil==="alvaro" && !state.settings.reprog1216){
    Object.assign(state.settings, {inicio:"2026-12-14", arranque:"2026-12-16", desfase:1, inicioManual:true, reprog1216:true});
    guardar();
  }
}

/* ---- tomas fijas del día: café/merienda fijos (Álvaro) o desayuno/merienda de la tanda (Magdalena) ---- */
function fijoDe(p){
  if(FIJO.cafe || FIJO.merienda) return FIJO;
  const src = (p && p.L && p.L.desayuno) ? p.L : (DOMINGO && DOMINGO.desayuno ? DOMINGO : null);
  return src ? {cafe:src.desayuno, merienda:src.merienda} : {};
}
const titF = f => (f && f.tit) || "Café";
/* comida y cena del día: tuppers, o recetas del domingo si el plan las tiene */
function platosDe(p){
  if(p.L) return {comida:p.L.comida, cena:p.L.cena, tupper:true};
  if(p.libre && !p.arranque && DOMINGO && DOMINGO.recetas) return {comida:DOMINGO.recetas[0], cena:DOMINGO.recetas[1], tupper:false};
  return null;
}
/* objetivo de kcal del día: fijo, o las kcal planificadas de ese día */
function objDia(iso){ return OBJETIVO.porDia ? (totalesDia(iso).planKcal || OBJETIVO.kcal) : OBJETIVO.kcal; }

/* ---- registros del día ---- */
function dayRec(iso){
  const d = state.meals[iso];
  return Object.assign({cafe:false,comida:false,merienda:false,cena:false,extraKcal:0,extraProt:0,nota:""}, d||{});
}
function totalesDia(iso){
  const p = planDe(iso), r = dayRec(iso);
  let k=0,pr=0, pk=0, ppr=0;
  const add=(on,kc,pp)=>{pk+=kc;ppr+=pp;if(on){k+=kc;pr+=pp}};
  const F = fijoDe(p);
  if(F.cafe) add(r.cafe, F.cafe.kcal, F.cafe.prot);
  if(F.merienda) add(r.merienda, F.merienda.kcal, F.merienda.prot);
  const PL = platosDe(p);
  if(PL){ add(r.comida,PL.comida.kcal,PL.comida.prot||0); add(r.cena,PL.cena.kcal,PL.cena.prot||0); }
  if(p.extra) add(r.extraHyrox, p.extra.kcal, 0);
  k += (+r.extraKcal||0); pr += (+r.extraProt||0);
  return {kcal:k, prot:pr, planKcal:pk, planProt:ppr};
}

/* ---- almacenamiento local ---- */
function guardar(){ try{ localStorage.setItem(LSKEY, JSON.stringify(state)); }catch(e){ toast("No se pudo guardar en este dispositivo"); } }
function loadLocal(){
  try{ const raw=localStorage.getItem(LSKEY); if(!raw) return;
    const o=JSON.parse(raw); if(o&&typeof o==="object"){ for(const k of DOCS) if(o[k]&&typeof o[k]==="object") state[k]=Object.assign(state[k]||{},o[k]); }
  }catch(e){}
}
function textoCopia(){
  let f = null; try{ f = localStorage.getItem("plan1800.copia"); }catch(e){}
  return f ? "Datos guardados en este dispositivo · última copia: "+fechaCorta(f) : "Datos guardados en este dispositivo · haz una copia en Ajustes";
}
function setSync(t){ const n=document.getElementById("sync"); if(n) n.textContent=t; }

/* ---- utilidades ---- */
function el(tag, cls, txt){ const n=document.createElement(tag); if(cls)n.className=cls; if(txt!=null)n.textContent=txt; return n; }
function g(g_){ return g_>=1000 ? (g_/1000).toFixed(g_%1000?2:1).replace(".",",")+" kg" : g_+" g"; }
function nf(n,d=1){ return Number(n).toFixed(d).replace(".",","); }
function nomIng(nm){ return nm.replace(/\s*\(ml\)$/,""); }
function qty(nm,q){ return /\(ml\)$/.test(nm) ? (q>=1000 ? nf(q/1000, q%1000?2:1)+" l" : q+" ml") : g(q); }
function nk(n){ return (Math.round(n*10)%10===0) ? String(Math.round(n)) : nf(n,1); }

/* ============================  PEQUEÑAS INTERACCIONES  ============================ */
const calma = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
function toast(msg){
  let t = document.getElementById("toast");
  if(!t){ t = el("div","toast"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("on");
  clearTimeout(toast.h); toast.h = setTimeout(()=>t.classList.remove("on"), 1700);
}
function celebrar(){
  toast("¡Todas las tomas de hoy hechas!");
  if(calma()) return;
  const cols = Object.values(MCOL);
  for(let i=0;i<28;i++){
    const c = el("i","confeti");
    const ang = Math.random()*Math.PI*2, dist = 110+Math.random()*170;
    c.style.background = cols[i%cols.length];
    c.style.setProperty("--x", (Math.cos(ang)*dist).toFixed(0)+"px");
    c.style.setProperty("--y", (Math.sin(ang)*dist+150).toFixed(0)+"px");
    c.style.setProperty("--r", (Math.random()*720-360).toFixed(0)+"deg");
    c.style.animationDelay = (Math.random()*.12).toFixed(2)+"s";
    document.body.appendChild(c);
    setTimeout(()=>c.remove(), 1700);
  }
}
function contar(nodo, hasta, clave){
  const desde = (contar.ult && contar.ult.clave===clave) ? contar.ult.v : hasta;
  contar.ult = {clave, v:hasta};
  if(desde===hasta || calma()) return;
  const t0 = performance.now(), dur = 600;
  nodo.textContent = String(desde);
  const paso = now => {
    const k = Math.min(1,(now-t0)/dur), e = 1-Math.pow(1-k,3);
    nodo.textContent = String(Math.round(desde+(hasta-desde)*e));
    if(k<1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

/* ============================  EL PLATO DEL DÍA  ============================ */
const MCOL = {cafe:"#d9b38c", comida:"#ff7a59", merienda:"#ffd166", cena:"#a5a4ff", extraHyrox:"#7fd6f2"};
let pow = null;   // toma recién marcada, para animarla
function platoCard(iso, antes){
  const ini = arranqueISO(), pt = primerTupper();
  const p = planDe(antes ? pt : iso);
  const r = antes ? {} : dayRec(iso);
  const t = totalesDia(iso);
  const F = fijoDe(p);
  const segs = F.cafe ? [["cafe",titF(F.cafe),F.cafe.kcal,false]] : [];
  const PL = platosDe(p);
  segs.push(PL ? ["comida","Comida",PL.comida.kcal,false] : ["comida",p.arranque?"Comida por tu cuenta":DOMINGO.com,0,true]);
  if(F.merienda) segs.push(["merienda","Merienda",F.merienda.kcal,false]);
  segs.push(PL ? ["cena","Cena",PL.cena.kcal,false] : ["cena",p.arranque?"Cena por tu cuenta":DOMINGO.cen,0,true]);
  if(p.extra && !antes) segs.push(["extraHyrox","Patata HYROX",p.extra.kcal,false]);
  const total = segs.reduce((a,s)=>a+(s[2]||500),0);
  const R=96, SW=26, C=2*Math.PI*R, GAP=4;
  let off=0, arcs="";
  for(const [key,nm,k,lib] of segs){
    const len = C*(k||500)/total;
    const on = antes || lib || !!r[key];
    const col = lib ? "rgba(255,255,255,.22)" : MCOL[key];
    arcs += `<circle class="${key===pow ? "pulso" : ""}" cx="120" cy="120" r="${R}" fill="none" stroke="${col}" stroke-width="${SW}" stroke-dasharray="${(len-GAP).toFixed(2)} ${(C-len+GAP).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" opacity="${on?1:.26}" transform="rotate(-90 120 120)" style="transition:opacity .3s"/>`;
    off += len;
  }
  if(!antes && pow && segs.filter(s=>!s[3]).every(s=>r[s[0]])) setTimeout(celebrar, 250);
  const c = el("div","plate");
  const fig = el("div","platefig");
  fig.innerHTML = `<svg viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="119" fill="rgba(255,255,255,.07)"/><circle cx="120" cy="120" r="${R-SW/2-8}" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.16)"/>${arcs}</svg>`;
  const cen = el("div","platec");
  if(antes){
    const f = Math.max(0, daysBetween(iso, ini));
    cen.appendChild(el("b",null,String(f)));
    cen.appendChild(el("span",null, f===1 ? "día para empezar" : "días para empezar"));
  } else {
    const kb = el("b",null,String(Math.round(t.kcal)));
    cen.appendChild(kb);
    contar(kb, Math.round(t.kcal), perfil+iso);
    cen.appendChild(el("span",null,"de "+objDia(iso)+" kcal"));
  }
  fig.appendChild(cen);
  const lg = el("div","plg");
  lg.appendChild(el("div","plh", antes ? "Así será el "+fechaLarga(pt).toLowerCase() : (p.arranque ? "Día de arranque" : p.libre ? DOMINGO.nom : "El plato de hoy")));
  for(const [key,nm,k,lib] of segs){
    const it = el("div","pli"+(!antes && !lib && r[key] ? " on" : ""));
    it.style.setProperty("--c", lib ? "rgba(255,255,255,.35)" : MCOL[key]);
    it.appendChild(el("i"));
    it.appendChild(el("span",null,nm));
    it.appendChild(el("span","k", lib ? "libre" : k+" kcal"));
    lg.appendChild(it);
  }
  const pr = el("div","pro");
  const top = el("div","between");
  let barPct, markPct;
  if(OBJETIVO.protMin){
    const pv = antes ? p.L.totalProt : Math.round(t.prot);
    top.appendChild(el("span",null, antes ? "Proteína planificada" : "Proteína"));
    top.appendChild(el("b",null, pv+" g · objetivo "+OBJETIVO.protMin+"-"+OBJETIVO.protMax+" g"));
    barPct = Math.min(100, pv/OBJETIVO.protMax*100); markPct = OBJETIVO.protMin/OBJETIVO.protMax*100;
  } else {
    const kv = antes ? p.L.comida.kcal+p.L.cena.kcal : Math.round(t.kcal);
    const obj = antes ? OBJETIVO.kcal : objDia(iso);
    const max = OBJETIVO.porDia ? Math.round(obj*1.12) : (OBJETIVO.kcalHyrox || OBJETIVO.kcal);
    top.appendChild(el("span",null, antes ? "Comida + cena" : "Energía del día"));
    top.appendChild(el("b",null, kv+" / "+obj+" kcal"));
    barPct = Math.min(100, kv/max*100); markPct = obj/max*100;
  }
  pr.appendChild(top);
  const bar = el("div","pbar");
  const fill = el("i"); fill.style.width = barPct+"%";
  const mark = el("u"); mark.style.left = markPct+"%";
  bar.append(fill, mark); pr.appendChild(bar);
  const tupK = p.L ? p.L.comida.kcal+p.L.cena.kcal+(p.extra ? p.extra.kcal : 0) : 0;
  let nota = antes
    ? (F.cafe ? `Ese día: ${p.L.totalKcal} kcal entre ${titF(F.cafe).toLowerCase()}, tupper, merienda y tupper.` : `Ese día: ${p.L.comida.kcal+p.L.cena.kcal} kcal entre los dos tuppers. Desayuno y merienda van aparte.`)
    : (p.libre ? (p.arranque ? "Hoy cocinas la primera tanda; la comida y la cena de hoy no se contabilizan." : (PL ? `Plan del domingo: ${t.planKcal} kcal · ${t.planProt} g de proteína.` : "La comida y la cena del domingo no se contabilizan."))
      : (F.cafe && p.L.totalKcal ? `Plan del día: ${OBJETIVO.porDia ? t.planKcal : p.L.totalKcal} kcal · ${OBJETIVO.porDia ? t.planProt : p.L.totalProt} g de proteína${p.extra && OBJETIVO.porDia ? " (con la patata de HYROX)" : ""}.` : `Tuppers del día: ${tupK} kcal. Apunta desayuno y merienda más abajo para ver el total.`));
  if(!antes && (+r.extraKcal||0) > 0) nota += ` Incluye ${r.extraKcal} kcal fuera del plan.`;
  if(!antes && t.kcal > objDia(iso)*1.08) nota += " Hoy vas por encima del objetivo.";
  if(OBJETIVO.kcalHyrox && !OBJETIVO.porDia) nota += " Con HYROX, el objetivo sube a "+OBJETIVO.kcalHyrox+" kcal.";
  pr.appendChild(el("div","pnote",nota));
  c.append(fig, lg, pr);
  return c;
}

/* ============================  AHORA TOCA  ============================ */
const TOMAS = [["cafe",10.5,13],["comida",13.5,16],["merienda",16.5,20],["cena",20.5,24],["extraHyrox",20.5,24]];
function ahoraCard(iso, antes){
  const ini = primerTupper();
  const p = planDe(antes ? ini : iso), r = antes ? {} : dayRec(iso);
  const F = fijoDe(p);
  const info = k => k==="cafe" ? (F.cafe ? Object.assign({}, F.cafe, F.cafe.ing ? {rec:F.cafe} : {}) : null)
    : k==="merienda" ? (F.merienda ? Object.assign({}, F.merienda, F.merienda.ing ? {rec:F.merienda} : {}) : null)
    : k==="extraHyrox" ? (p.extra && !antes ? {hora:"con la cena", nombre:"Víspera de HYROX: "+p.extra.nombre, kcal:p.extra.kcal} : null)
    : (platosDe(p) ? Object.assign({hora: HORAS[k], rec:platosDe(p)[k]}, platosDe(p)[k]) : null);
  const esHoy = iso===todayISO();
  const now = new Date(), h = now.getHours()+now.getMinutes()/60;
  let key = null, cap = "";
  if(antes){ key = "comida"; cap = "Tu primer tupper · "+fechaLarga(ini).toLowerCase(); }
  else {
    for(const [k,,fin] of TOMAS){
      if(!info(k) || r[k]) continue;
      if(esHoy && fin<=h) continue;
      key = k; break;
    }
    if(key){
      const t0 = TOMAS.find(t=>t[0]===key)[1];
      cap = (esHoy ? (h>=t0 ? "Ahora toca" : "Lo siguiente") : "Ese día toca")+" · "+info(key).hora;
    }
  }
  const c = el("div","card ahora");
  if(!key){
    const todas = TOMAS.every(([k])=>!info(k) || r[k]);
    c.appendChild(el("div","cap","Hecho por hoy"));
    c.appendChild(el("h3",null, todas ? "Todas las tomas de hoy están hechas" : "No te queda ninguna toma por delante"));
    c.appendChild(el("p","small muted", todas ? "Has marcado todas las tomas de hoy." : "Si te saltaste alguna o se te olvidó marcarla, hazlo en la lista de tomas."));
    return c;
  }
  const m = info(key);
  c.style.setProperty("--c", MCOL[key]);
  c.appendChild(el("div","cap",cap));
  c.appendChild(el("h3","anom", m.rec && !m.rec.fresco ? "Tupper · "+m.nombre : m.nombre));
  c.appendChild(el("div","macros", m.kcal+" kcal"+(m.prot!=null ? " · "+m.prot+" g de proteína" : "")));
  if(m.rec){
    const ings = el("div","ings");
    for(const [nm,q] of m.rec.ing) ings.appendChild(el("span",null,nomIng(nm)+" "+qty(nm,q)));
    c.appendChild(ings);
    c.appendChild(el("div","tiny muted",m.rec.fresco ? "Se prepara al momento." : "Por ración, pesos en crudo."));
  }
  const row = el("div","arow");
  if(!antes){
    const ok = el("button","btn","Marcar como hecha");
    ok.onclick = ()=>{ const d=dayRec(iso); d[key]=true; state.meals[iso]=d; guardar(); pow=key; render(); };
    row.appendChild(ok);
  }
  if(m.rec){
    const lk = el("button","linkbtn","Ver preparación →");
    lk.onclick = ()=>openReceta(m.rec, p.semPlan, p.L.cocina);
    row.appendChild(lk);
  } else if(m.nota){
    const lk = el("button","linkbtn","Nota de la toma →");
    lk.onclick = ()=>openSheet("Merienda", [["p",m.nota]]);
    row.appendChild(lk);
  }
  if(row.childNodes.length) c.appendChild(row);
  return c;
}

/* ============================  BÁSCULA RÁPIDA  ============================ */
function basculaCard(iso){
  const c = el("div","card");
  c.appendChild(el("h2",null,"Báscula"));
  const ps = pesajes(), sem = semanasPeso();
  const has = state.weights[iso];
  const last = ps.length ? ps[ps.length-1] : null;
  const lab = el("label","fld");
  lab.htmlFor = "pesoHoy";
  lab.appendChild(el("span","lab","Peso del "+(iso===todayISO() ? "día de hoy" : fechaLarga(iso).toLowerCase())+", en ayunas"));
  c.appendChild(lab);
  const row = el("div","qrow");
  const box = el("div","kgin");
  const inp = el("input"); inp.id="pesoHoy"; inp.type="number"; inp.step="0.1"; inp.inputMode="decimal";
  inp.placeholder = last ? nf(last.kg,1) : "80,4";
  if(has) inp.value = has;
  box.append(inp, el("b",null,"kg"));
  const bt = el("button","btn","Guardar");
  bt.onclick = ()=>{
    const kg = parseFloat(String(inp.value).replace(",","."));
    if(!(kg>20 && kg<400)){ inp.focus(); return; }
    state.weights[iso] = Math.round(kg*10)/10; guardar(); render(); toast("Peso guardado: "+nf(state.weights[iso],1)+" kg");
  };
  inp.onkeydown = e=>{ if(e.key==="Enter") bt.click(); };
  row.append(box, bt);
  c.appendChild(row);
  const cur = sem.length ? sem[sem.length-1] : null;
  const mini = el("div","mini");
  const put = (t,val)=>{ const d=el("div"); d.appendChild(el("small",null,t)); d.appendChild(el("b",null,val)); mini.appendChild(d); };
  put(last ? "Último · "+fechaCorta(last.iso) : "Último", last ? nf(last.kg,1)+" kg" : "—");
  put(cur ? (cur.w<1 ? "Media previa" : "Media semana "+cur.w) : "Media semanal", cur ? nf(cur.avg,1)+" kg" : "—");
  put("Cambio semanal", cur && cur.delta!=null ? (cur.delta>0?"+":"")+nf(cur.delta,2)+" kg" : "—");
  c.appendChild(mini);
  if(iso < arranqueISO()){
    const n = el("div","tiny muted","El plan arranca el "+fechaCorta(arranqueISO())+". Los pesajes de antes sirven como referencia.");
    n.style.marginTop="10px"; c.appendChild(n);
  }
  const lk = el("button","linkbtn","Ver todas las estadísticas →");
  lk.style.marginTop="10px";
  lk.onclick = ()=>{ tab="peso"; window.scrollTo(0,0); render(); };
  c.appendChild(lk);
  return c;
}

/* ============================  VISTA: HOY  ============================ */
function viewHoy(){
  const v = document.createDocumentFragment();
  const p = planDe(cursor), r = dayRec(cursor);

  /* navegador de día */
  const nav = el("div","datenav");
  const prev = el("button","iconbtn","‹"), next = el("button","iconbtn","›");
  prev.setAttribute("aria-label","Día anterior"); next.setAttribute("aria-label","Día siguiente");
  prev.onclick=()=>{cursor=addDays(cursor,-1);render()};
  next.onclick=()=>{cursor=addDays(cursor,1);render()};
  const mid = el("div","mid");
  mid.appendChild(el("b",null,fechaLarga(cursor)+(cursor===todayISO()?" · hoy":"")));
  mid.appendChild(el("div","tiny muted", p.antes ? "antes del inicio del plan"
      : `Semana ${p.sem} del plan · menú de la semana ${p.semPlan}${p.L?` · lote del ${p.L.cocina.toLowerCase()}`:""}`));
  mid.title = "Volver a hoy";
  mid.onclick = ()=>{ if(cursor!==todayISO()){ cursor = todayISO(); render(); } };
  nav.append(prev, mid, next);
  v.appendChild(nav);

  if(p.antes){
    const ini = arranqueISO();
    const faltan = daysBetween(cursor, ini);
    v.appendChild(platoCard(cursor, true));
    v.appendChild(ahoraCard(cursor, true));
    v.appendChild(basculaCard(cursor));
    const c = el("div","card");
    c.appendChild(el("h3",null, faltan>0 ? "El plan empieza el "+fechaLarga(ini).toLowerCase() : "El plan empieza hoy"));
    c.appendChild(el("p","small muted", faltan>0
      ? (faltan===1 ? "Mañana arranca la semana 1 del ciclo." : "Faltan "+faltan+" días para la semana 1 del ciclo.")
      : "Primer día de la semana 1."));
    const pt = primerTupper(), L1 = planDe(pt).L, domIni = addDays(pt,-1);
    const n = el("div","note");
    n.appendChild(el("b",null,"Primera cocinada: "+fechaLarga(domIni).toLowerCase()));
    n.appendChild(document.createTextNode(" · 3 comidas + 3 cenas para "+L1.dias+": "+L1.comida.nombre+" y "+L1.cena.nombre+"."));
    c.appendChild(n);
    const bt = el("button","btn wide","Ver la lista de la compra de esa tanda");
    bt.style.marginTop="10px";
    bt.onclick=()=>{ tab="compra"; compraDia=mondayOf(addDays(domIni,1)); compraModo=parseISO(domIni).getDay()===0?"dom":"mie"; window.scrollTo(0,0); render(); };
    c.appendChild(bt);
    const bt2 = el("button","btn ghost wide","Ver el menú completo de las 3 semanas");
    bt2.style.marginTop="8px";
    bt2.onclick=()=>{ tab="recetas"; window.scrollTo(0,0); render(); };
    c.appendChild(bt2);
    v.appendChild(c);
    return v;
  }

  /* el plato del día */
  v.appendChild(platoCard(cursor, false));
  v.appendChild(ahoraCard(cursor, false));

  /* tomas */
  const card = el("div","card");
  card.appendChild(el("h2",null,"Tomas"));
  const mk = (key, hora, nombre, kcal, prot, recipe, extraNota) => {
    const row = el("div","meal"+(r[key]?" done":""));
    row.style.setProperty("--c", MCOL[key]);
    const tk = el("button","tick", r[key]?"✓":"");
    tk.setAttribute("aria-pressed", r[key]?"true":"false");
    tk.setAttribute("aria-label","Marcar "+nombre);
    tk.onclick=()=>{ const d=dayRec(cursor); d[key]=!d[key]; state.meals[cursor]=d; guardar(); pow = d[key] ? key : null; if(d[key] && navigator.vibrate) navigator.vibrate(12); render(); };
    const body = el("div","body");
    body.appendChild(el("div","hora",hora));
    body.appendChild(el("div","nom",nombre));
    body.appendChild(el("div","macros",`${kcal} kcal`+(prot!=null ? ` · ${prot} g de proteína` : "")));
    if(recipe){
      const bt = el("button","linkbtn","Ver ingredientes y preparación →");
      bt.onclick=()=>openReceta(recipe, p.semPlan, p.L ? p.L.cocina : "Domingo");
      body.appendChild(bt);
    }
    if(extraNota){
      const bt = el("button","linkbtn","Nota de la toma →");
      bt.onclick=()=>openSheet("Merienda", [["p",extraNota]]);
      body.appendChild(bt);
    }
    row.append(tk, body);
    if(pow===key) row.classList.add("recien");
    card.appendChild(row);
  };
  const F = fijoDe(p);
  if(F.cafe) mk("cafe", F.cafe.hora+(F.cafe.tit && F.cafe.tit!=="Café" ? " · "+F.cafe.tit : ""), F.cafe.nombre, F.cafe.kcal, F.cafe.prot, F.cafe.ing ? F.cafe : null);
  const PLd = platosDe(p);
  if(PLd && !PLd.tupper){
    mk("comida",HORAS.comida,PLd.comida.nombre, PLd.comida.kcal, PLd.comida.prot, PLd.comida);
  } else if(p.libre){
    const row = el("div","meal");
    row.appendChild(el("div","tick hide"));
    const body=el("div","body");
    body.appendChild(el("div","hora",HORAS.libre));
    body.appendChild(el("div","nom",p.arranque ? "Día de arranque" : DOMINGO.nom));
    body.appendChild(el("div","macros",p.arranque ? "Hoy cocinas la primera tanda. La comida y la cena de hoy van por tu cuenta." : DOMINGO.txt));
    row.appendChild(body); card.appendChild(row);
  } else {
    mk("comida",HORAS.comida,"Tupper · "+p.L.comida.nombre, p.L.comida.kcal, p.L.comida.prot, p.L.comida);
  }
  if(F.merienda) mk("merienda", F.merienda.hora+(F.merienda.ing ? " · Merienda" : ""), F.merienda.nombre, F.merienda.kcal, F.merienda.prot, F.merienda.ing ? F.merienda : null, F.merienda.nota);
  if(PLd && !PLd.tupper) mk("cena",HORAS.cena,PLd.cena.nombre, PLd.cena.kcal, PLd.cena.prot, PLd.cena);
  if(!p.libre) mk("cena",HORAS.cena,"Tupper · "+p.L.cena.nombre, p.L.cena.kcal, p.L.cena.prot, p.L.cena);
  if(p.extra) mk("extraHyrox","Con la cena · víspera de HYROX","Extra: "+p.extra.nombre, p.extra.kcal, null);
  v.appendChild(card);

  /* báscula */
  v.appendChild(basculaCard(cursor));

  /* extras + nota */
  const ex = el("div","card");
  ex.appendChild(el("h2",null, F.cafe ? "Fuera del plan" : "Desayuno, merienda y extras"));
  const g2 = el("div","grid2");
  const fk = el("label","fld"); fk.appendChild(el("span","lab", F.cafe ? "kcal extra" : "kcal"));
  const ik = el("input"); ik.type="number"; ik.inputMode="numeric"; ik.step="10"; ik.value=r.extraKcal||"";
  ik.placeholder="0"; fk.appendChild(ik);
  const fp = el("label","fld"); fp.appendChild(el("span","lab","proteína extra (g)"));
  const ip = el("input"); ip.type="number"; ip.inputMode="numeric"; ip.step="1"; ip.value=r.extraProt||"";
  ip.placeholder="0"; fp.appendChild(ip);
  g2.append(fk,fp); ex.appendChild(g2);
  const fn = el("label","fld"); fn.appendChild(el("span","lab","Nota del día (hambre, energía, "+DEPORTE+"…)"));
  const tn = el("textarea"); tn.value=r.nota||""; tn.placeholder="Cómo te has sentido, si has pasado hambre, cómo ha ido el entreno…";
  fn.appendChild(tn); ex.appendChild(fn);
  const sv = el("button","btn wide","Guardar el día");
  sv.onclick=()=>{ const d=dayRec(cursor); d.extraKcal=+ik.value||0; d.extraProt=+ip.value||0; d.nota=tn.value.slice(0,1000);
    state.meals[cursor]=d; guardar(); render(); toast("Día guardado"); };
  ex.appendChild(sv);
  v.appendChild(ex);

  /* recordatorio de cocina */
  const ppC = (parseISO(cursor).getDay()===0 || parseISO(cursor).getDay()===3) ? planDe(addDays(cursor,1)) : null;
  if(ppC && ppC.L){
    const n = el("div","card");
    const lote = ppC.L;
    n.appendChild(el("h3",null,"Hoy toca cocinar"));
    n.appendChild(el("p","small muted",`3 comidas + 3 cenas para ${lote.dias}: ${lote.comida.nombre} y ${lote.cena.nombre}.`));
    const bt = el("button","btn ghost wide","Ver la lista de la compra de este lote");
    bt.onclick=()=>{ tab="compra"; compraDia=mondayOf(addDays(cursor,1)); compraModo=parseISO(cursor).getDay()===0?"dom":"mie"; render(); window.scrollTo(0,0); };
    n.appendChild(bt);
    v.appendChild(n);
  }
  pow = null;
  return v;
}

function openReceta(rec, semPlan, cocina){
  const rows = [];
  if(window.platoSVG) rows.push(["img", platoSVG(rec)]);
  if(rec.fresco){
    rows.push(["p", `${rec.kcal} kcal`+(rec.prot!=null ? ` · ${rec.prot} g de proteína` : "")+" (estimación). Se prepara al momento, una ración."]);
    rows.push(["table", ["Ingrediente","1 ración"], rec.ing.map(([nm,q])=>[nomIng(nm), qty(nm,q)])]);
  } else {
  rows.push(["p", `${rec.kcal} kcal`+(rec.prot!=null ? ` · ${rec.prot} g de proteína` : "")+` por ración (estimación). Menú de la semana ${semPlan}, lote del ${String(cocina).toLowerCase()}.`]);
  rows.push(["table", ["Ingrediente","1 ración","3 raciones"], rec.ing.map(([nm,q])=>[nomIng(nm), qty(nm,q), qty(nm,q*3)])]);
  }
  rows.push(["h","Preparación"]);
  rows.push(["p", rec.prep]);
  rows.push(["note",PESOS_NOTA]);
  openSheet(rec.nombre, rows);
}

/* ============================  VISTA: PESO  ============================ */
function pesajes(){
  return Object.entries(state.weights).filter(([k,v])=>v>0)
    .map(([iso,kg])=>({iso,kg:+kg})).sort((a,b)=>a.iso<b.iso?-1:1);
}
function semanasPeso(){
  const map = new Map();
  for(const p of pesajes()){
    const w = semanaDelPlan(p.iso);
    if(!map.has(w)) map.set(w,{w, items:[], lunes:mondayOf(p.iso)});
    map.get(w).items.push(p);
  }
  const arr=[...map.values()].sort((a,b)=>a.w-b.w);
  for(const s of arr){ s.avg = s.items.reduce((a,b)=>a+b.kg,0)/s.items.length; }
  for(let i=0;i<arr.length;i++){
    const ant = arr[i-1];
    arr[i].delta = (i>0 && arr[i].w>1 && ant.w>=1) ? arr[i].avg-ant.avg : null;
  }
  return arr;
}
function estadoRitmo(delta){
  if(delta==null) return {cls:"", icon:"", txt:"sin referencia previa"};
  const p = Math.round(-delta*100)/100;
  if(p>=0.3 && p<=0.6) return {cls:"good", icon:"✓", txt:"ritmo en el objetivo (0,3-0,6 kg/semana)"};
  if(p>0.6) return {cls:"serious", icon:"▲", txt:"pérdida rápida: valora aumentar la ingesta"};
  if(p>0) return {cls:"warn", icon:"•", txt:"por debajo de 0,3 kg/semana"};
  return {cls:"warn", icon:"•", txt:"sin pérdida esta semana"};
}

function viewPeso(){
  const v = document.createDocumentFragment();
  const ps = pesajes(), sem = semanasPeso();
  const pesoIni = +state.settings.pesoIni || OBJETIVO.pesoIni || (ps.length ? ps[0].kg : 0);
  const pesoObj = +state.settings.pesoObj || OBJETIVO.pesoObj || 0;
  const last = ps.length? ps[ps.length-1] : null;
  const cur = sem.length ? sem[sem.length-1] : null;

  const h = el("div","card");
  h.appendChild(el("h2",null,"Peso actual"));
  const hr = el("div","between");
  const hl = el("div");
  const hv = el("div","hero");
  hv.textContent = last ? nf(last.kg,1) : "—";
  hv.appendChild(el("span",null," kg"));
  hl.appendChild(hv);
  hl.appendChild(el("div","tiny muted", last ? "último pesaje · "+fechaCorta(last.iso) : "añade tu primer pesaje"));
  hr.appendChild(hl);
  if(last){
    const hd = el("div"); hd.style.textAlign="right";
    const perdido = pesoIni - last.kg;
    const bd = el("div","badge "+(perdido>0?"good":""));
    bd.textContent = Math.abs(perdido)<0.05 ? "punto de partida"
      : (perdido>0?"▼ ":"▲ ") + nf(Math.abs(perdido),1)+" kg desde "+nk(pesoIni)+" kg";
    hd.appendChild(bd);
    if(pesoObj) hd.appendChild(el("div","tiny muted","Faltan "+nf(Math.max(0,last.kg-pesoObj),1)+" kg para "+nk(pesoObj)+" kg"));
    hr.appendChild(hd);
  }
  h.appendChild(hr);
  if(pesoObj && pesoIni>pesoObj){
    const prog = Math.max(0, Math.min(100, last? (pesoIni-last.kg)/(pesoIni-pesoObj)*100 : 0));
    const bb=el("div","bar"); const ii=el("i"); ii.className="ok"; ii.style.width=prog+"%"; bb.appendChild(ii); h.appendChild(bb);
    h.appendChild(el("div","tiny muted", nf(prog,0)+" % del objetivo "+nk(pesoIni)+" → "+nk(pesoObj)+" kg"));
  } else {
    h.appendChild(el("div","tiny muted","Pon el peso inicial y el objetivo en Ajustes (⚙) para ver el progreso."));
  }
  v.appendChild(h);

  const tiles = el("div","tiles"); tiles.style.marginBottom="12px";
  const mkTile=(lab,val,unit,foot)=>{
    const t=el("div","tile"); t.appendChild(el("div","lab",lab));
    const vv=el("div","val"); vv.textContent=val; if(unit)vv.appendChild(el("span",null," "+unit));
    t.appendChild(vv); if(foot)t.appendChild(el("div","foot",foot)); return t;
  };
  tiles.appendChild(mkTile(cur ? (cur.w<1 ? "Media previa" : "Media semana "+cur.w) : "Media semanal", cur?nf(cur.avg,1):"—","kg",
     cur? cur.items.length+" pesaje"+(cur.items.length>1?"s":"")+(cur.items.length<3?" · registra 3":"") : "sin datos"));
  const est = estadoRitmo(cur?cur.delta:null);
  const tD = el("div","tile"); tD.appendChild(el("div","lab","Cambio semanal"));
  const vD=el("div","val"); vD.textContent = (cur&&cur.delta!=null) ? (cur.delta>0?"+":"")+nf(cur.delta,2) : "—";
  if(cur&&cur.delta!=null) vD.appendChild(el("span",null," kg"));
  tD.appendChild(vD);
  const bdg = el("div","badge "+est.cls); bdg.style.marginTop="4px";
  bdg.textContent = (est.icon?est.icon+" ":"")+est.txt;
  tD.appendChild(bdg);
  tiles.appendChild(tD);
  v.appendChild(tiles);

  const c = el("div","card");
  c.appendChild(el("h2",null,"Evolución del peso"));
  if(ps.length<1){
    c.appendChild(el("p","small muted","Registra pesajes por la mañana, en ayunas y en las mismas condiciones. Con 3 por semana se calcula la media que marca el plan."));
  } else {
    const scale = el("div","pills"); scale.style.margin="0 0 10px";
    for(const [k,lab] of (pesoObj ? [["tendencia","Tendencia"],["objetivo","Hasta el objetivo"]] : [["tendencia","Tendencia"]])){
      const b=el("button","pill",lab); b.style.fontSize="12px"; b.style.padding="5px 11px";
      b.setAttribute("aria-pressed", chartMode===k?"true":"false");
      b.onclick=()=>{chartMode=k;render()}; scale.appendChild(b);
    }
    c.appendChild(scale);
    c.appendChild(chartPeso(ps, sem, pesoIni, pesoObj, pesoObj ? chartMode : "tendencia"));
    const lg = el("div","legend");
    const l1=el("span"); l1.innerHTML='<i class="dot" style="background:var(--s1)"></i>';
    l1.appendChild(document.createTextNode("Pesaje diario"));
    const l2=el("span"); l2.innerHTML='<i style="background:var(--s2)"></i>';
    l2.appendChild(document.createTextNode("Media semanal"));
    lg.append(l1,l2);
    if(chartMode==="objetivo" && pesoObj){
      const l3=el("span"); l3.innerHTML='<i style="background:var(--axis)"></i>';
      l3.appendChild(document.createTextNode("Objetivo "+nk(pesoObj)+" kg"));
      lg.append(l3);
    }
    c.appendChild(lg);
  }
  v.appendChild(c);

  const f = el("div","card");
  f.appendChild(el("h2",null,"Añadir pesaje"));
  const g2 = el("div","grid2");
  const fd = el("label","fld"); fd.appendChild(el("span","lab","Fecha"));
  const id_ = el("input"); id_.type="date"; id_.value=todayISO(); fd.appendChild(id_);
  const fk = el("label","fld"); fk.appendChild(el("span","lab","Peso (kg)"));
  const ik = el("input"); ik.type="number"; ik.step="0.1"; ik.inputMode="decimal"; ik.placeholder="80,4";
  fk.appendChild(ik);
  g2.append(fd,fk); f.appendChild(g2);
  const add = el("button","btn wide","Guardar pesaje");
  add.onclick=()=>{
    const kg = parseFloat(String(ik.value).replace(",","."));
    if(!(kg>20&&kg<400)||!id_.value){ ik.focus(); return; }
    state.weights[id_.value]=Math.round(kg*10)/10; guardar(); ik.value=""; render(); toast("Pesaje guardado");
  };
  f.appendChild(add);
  const all = el("button","linkbtn","Ver y editar todos los pesajes ("+ps.length+") →");
  all.style.marginTop="10px";
  all.onclick=()=>openPesajes();
  f.appendChild(all);
  v.appendChild(f);

  const s = el("div","card");
  s.appendChild(el("h2",null,"Seguimiento semanal"));
  const tb = el("table");
  const thead = el("thead"); const trh=el("tr");
  ["Semana","Peso medio","Δ","Energía / "+DEPORTE].forEach((t,i)=>{const th=el("th",i===1||i===2?"num":null,t);trh.appendChild(th)});
  thead.appendChild(trh); tb.appendChild(thead);
  const tbody = el("tbody");
  for(const row of sem.filter(x=>x.w<1)){
    const tr = el("tr");
    tr.appendChild(el("td",null,"Previa"));
    tr.appendChild(el("td","num", nf(row.avg,1)));
    tr.appendChild(el("td","num","—"));
    tr.appendChild(el("td",null,"antes del inicio"));
    tbody.appendChild(tr);
  }
  const maxW = Math.max(6, sem.length?sem[sem.length-1].w:0);
  for(let w=1; w<=maxW; w++){
    const row = sem.find(x=>x.w===w);
    const tr = el("tr");
    tr.appendChild(el("td",null,String(w)));
    tr.appendChild(el("td","num", row?nf(row.avg,1):"—"));
    tr.appendChild(el("td","num", row&&row.delta!=null?((row.delta>0?"+":"")+nf(row.delta,2)):"—"));
    const td = el("td");
    const inp = el("input"); inp.value=state.weeknotes[w]||""; inp.placeholder="—";
    inp.style.padding="5px 7px"; inp.style.fontSize="13px";
    inp.onchange=()=>{ state.weeknotes[w]=inp.value.slice(0,200); guardar(); };
    td.appendChild(inp); tr.appendChild(td);
    tbody.appendChild(tr);
  }
  tb.appendChild(tbody); s.appendChild(tb);
  const nt = el("div","note");
  nt.innerHTML = "<b>Objetivo orientativo: 0,3-0,6 kg por semana.</b> Si hay fatiga, hambre persistente, peor rendimiento o pérdida rápida, aumenta la ingesta y consulta a un dietista-nutricionista. Si no hay cambios tras 2-3 semanas, revisa etiquetas y actividad antes de recortar.";
  s.appendChild(nt);
  v.appendChild(s);
  return v;
}

function openPesajes(){
  const ps = pesajes().slice().reverse();
  const rows = [["p","Toca la papelera para borrar un pesaje. Para corregirlo, vuelve a guardarlo con la misma fecha."]];
  openSheet("Pesajes", rows, (panel)=>{
    if(!ps.length){ panel.appendChild(el("p","small muted","Todavía no hay pesajes.")); return; }
    const t = el("table"); const tb=el("tbody");
    for(const p of ps){
      const tr=el("tr");
      tr.appendChild(el("td",null,fechaLarga(p.iso)));
      tr.appendChild(el("td","num",nf(p.kg,1)+" kg"));
      const td=el("td","num");
      const b=el("button","iconbtn","🗑"); b.style.width="30px"; b.style.height="30px"; b.style.marginLeft="auto";
      b.setAttribute("aria-label","Borrar pesaje");
      b.onclick=()=>{ delete state.weights[p.iso]; guardar(); closeSheet(); render(); };
      td.appendChild(b); tr.appendChild(td);
      tb.appendChild(tr);
    }
    t.appendChild(tb); panel.appendChild(t);
  });
}

/* ============================  GRÁFICA DE PESO  ============================ */
function chartPeso(ps, sem, pesoIni, pesoObj, modo){
  const W=560, H=240, L=38, R=10, T=12, B=26;
  const iw = W-L-R, ih = H-T-B;
  const t0 = parseISO(ps[0].iso).getTime();
  const tEnd = Math.max(parseISO(ps[ps.length-1].iso).getTime(), parseISO(todayISO()).getTime());
  const span = Math.max(86400000*7, tEnd-t0);
  const vals = ps.map(p=>p.kg);
  const conObj = modo==="objetivo";
  let ymin = (conObj ? Math.min(pesoObj, ...vals) : Math.min(...vals)) - 0.6;
  let ymax = (conObj ? Math.max(pesoIni, ...vals) : Math.max(...vals)) + 0.6;
  if(ymax-ymin < 2){ const mid=(ymax+ymin)/2; ymin=mid-1; ymax=mid+1; }
  const X = iso => L + (parseISO(iso).getTime()-t0)/span*iw;
  const Y = kg  => T + (ymax-kg)/(ymax-ymin)*ih;

  const NS="http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS,"svg");
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  svg.setAttribute("class","chart");
  svg.setAttribute("role","img");
  svg.setAttribute("aria-label","Evolución del peso. Los valores exactos están en la tabla de seguimiento semanal.");
  const mk=(n,a)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e};

  const steps = 4;
  for(let i=0;i<=steps;i++){
    const kg = ymin + (ymax-ymin)*i/steps, y = Y(kg);
    svg.appendChild(mk("line",{x1:L,x2:W-R,y1:y,y2:y,stroke:"var(--grid)","stroke-width":1}));
    const tx = mk("text",{x:L-7,y:y+3.5,"text-anchor":"end",fill:"var(--ink2)","font-size":10.5,"font-family":"system-ui, sans-serif"});
    tx.textContent = nf(kg,1); svg.appendChild(tx);
  }
  if(pesoObj>=ymin && pesoObj<=ymax){
    svg.appendChild(mk("line",{x1:L,x2:W-R,y1:Y(pesoObj),y2:Y(pesoObj),stroke:"var(--axis)","stroke-width":1.5,"stroke-dasharray":"5 4"}));
    const tg = mk("text",{x:W-R,y:Y(pesoObj)-5,"text-anchor":"end",fill:"var(--ink2)","font-size":10,"font-family":"system-ui, sans-serif"});
    tg.textContent="objetivo "+nk(pesoObj)+" kg"; svg.appendChild(tg);
  }
  const lblA = mk("text",{x:L,y:H-8,fill:"var(--ink2)","font-size":10.5,"font-family":"system-ui, sans-serif"});
  lblA.textContent=fechaCorta(ps[0].iso); svg.appendChild(lblA);
  const lblB = mk("text",{x:W-R,y:H-8,"text-anchor":"end",fill:"var(--ink2)","font-size":10.5,"font-family":"system-ui, sans-serif"});
  lblB.textContent=fechaCorta(isoOf(new Date(tEnd))); svg.appendChild(lblB);
  svg.appendChild(mk("line",{x1:L,x2:W-R,y1:T+ih,y2:T+ih,stroke:"var(--axis)","stroke-width":1}));

  if(ps.length>1){
    const d = ps.map((p,i)=>(i?"L":"M")+X(p.iso).toFixed(1)+" "+Y(p.kg).toFixed(1)).join(" ");
    svg.appendChild(mk("path",{d,fill:"none",stroke:"var(--s1)","stroke-width":2,"stroke-linejoin":"round","stroke-linecap":"round"}));
  }
  for(const p of ps){
    svg.appendChild(mk("circle",{cx:X(p.iso),cy:Y(p.kg),r:3.6,fill:"var(--s1)",stroke:"var(--surface)","stroke-width":2}));
  }
  const mids = sem.map(s=>{
    const items=s.items; const midIso = items[Math.floor(items.length/2)].iso;
    return {x:X(midIso), y:Y(s.avg), s};
  });
  if(mids.length>1){
    const d = mids.map((m,i)=>(i?"L":"M")+m.x.toFixed(1)+" "+m.y.toFixed(1)).join(" ");
    svg.appendChild(mk("path",{d,fill:"none",stroke:"var(--s2)","stroke-width":2.5,"stroke-linejoin":"round","stroke-linecap":"round"}));
  }
  for(const m of mids){
    svg.appendChild(mk("circle",{cx:m.x,cy:m.y,r:4.6,fill:"var(--s2)",stroke:"var(--surface)","stroke-width":2}));
  }
  if(ps.length){
    const lp = ps[ps.length-1];
    const lx = Math.min(X(lp.iso), W-R-34), ly = Math.max(T+10, Y(lp.kg)-10);
    const t = mk("text",{x:lx,y:ly-3,"text-anchor":"middle",fill:"var(--ink)","font-size":11.5,"font-weight":"650",
      "font-family":"system-ui, sans-serif",stroke:"var(--surface)","stroke-width":3.5,"paint-order":"stroke"});
    t.textContent=nf(lp.kg,1); svg.appendChild(t);
  }

  const cross = mk("line",{x1:0,x2:0,y1:T,y2:T+ih,stroke:"var(--axis)","stroke-width":1,opacity:0});
  const halo  = mk("circle",{cx:0,cy:0,r:7,fill:"none",stroke:"var(--s1)","stroke-width":2,opacity:0});
  svg.append(cross,halo);
  const hit = mk("rect",{x:L,y:T,width:iw,height:ih,fill:"transparent"});
  svg.appendChild(hit);

  const wrap = el("div","chartwrap");
  const tip = el("div","tip");
  wrap.append(svg,tip);
  const move = (ev)=>{
    const r = svg.getBoundingClientRect();
    const px = (ev.clientX - r.left)/r.width*W;
    let best=null, bd=1e9;
    for(const p of ps){ const d=Math.abs(X(p.iso)-px); if(d<bd){bd=d;best=p} }
    if(!best) return;
    const x=X(best.iso), y=Y(best.kg);
    cross.setAttribute("x1",x); cross.setAttribute("x2",x); cross.setAttribute("opacity",.6);
    halo.setAttribute("cx",x); halo.setAttribute("cy",y); halo.setAttribute("opacity",1);
    tip.textContent = fechaCorta(best.iso)+" · "+nf(best.kg,1)+" kg";
    tip.style.left = (x/W*100)+"%";
    tip.style.top  = (y/H*100)+"%";
    tip.style.opacity=1;
  };
  const out = ()=>{ cross.setAttribute("opacity",0); halo.setAttribute("opacity",0); tip.style.opacity=0; };
  svg.addEventListener("pointermove",move);
  svg.addEventListener("pointerdown",move);
  svg.addEventListener("pointerleave",out);
  svg.addEventListener("pointerup",out);
  return wrap;
}

/* ============================  VISTA: RECETAS  ============================ */
function viewRecetas(){
  const v = document.createDocumentFragment();
  const hoyP = planDe(todayISO());
  const actual = hoyP.semPlan || 1;
  const iniR = arranqueISO();
  for(const S of SEMANAS){
    const c = el("div","card");
    const head = el("div","between");
    head.appendChild(el("h2",null,"Menú de la semana "+S.n));
    if(S.n===actual){
      const b = hoyP.antes ? el("span","badge","empieza el "+fechaCorta(iniR)) : el("span","badge good","✓ en curso");
      head.appendChild(b);
    }
    c.appendChild(head);
    for(const key of ["dom","mie"]){
      const L = S.lotes[key];
      const sub = el("div"); sub.style.marginTop="8px";
      sub.appendChild(el("div","tiny muted",`Tanda ${key==="dom"?1:2} de la semana · 3 comidas + 3 cenas`));
      const tipos = [["Comida",L.comida],["Cena",L.cena]];
      if(L.desayuno) tipos.unshift(["Desayuno · cada día",L.desayuno]);
      if(L.merienda) tipos.splice(2,0,["Merienda · cada día",L.merienda]);
      for(const tipo of tipos){
        const r = el("div","meal");
        const body = el("div","body");
        body.appendChild(el("div","hora",tipo[0]));
        body.appendChild(el("div","nom",tipo[1].nombre));
        body.appendChild(el("div","macros",`${tipo[1].kcal} kcal`+(tipo[1].prot!=null ? ` · ${tipo[1].prot} g de proteína` : "")+(tipo[1].fresco ? "" : " por ración")));
        const bt = el("button","linkbtn","Ingredientes y preparación →");
        bt.onclick=()=>openReceta(tipo[1], S.n, L.cocina);
        body.appendChild(bt);
        r.appendChild(body); sub.appendChild(r);
      }
      if(L.totalKcal) sub.appendChild(el("div","tiny muted",`Total del día: ${L.totalKcal} kcal · ${L.totalProt} g de proteína (incluye ${L.desayuno ? "desayuno" : "café"} y merienda).`));
      c.appendChild(sub);
    }
    v.appendChild(c);
  }
  if(FIJO.cafe){
    const fx = el("div","card");
    fx.appendChild(el("h2",null,"Tomas fijas de todos los días"));
    for(const k of ["cafe","merienda"]){
      const f=FIJO[k]; const r=el("div","meal"); const body=el("div","body");
      body.appendChild(el("div","hora",f.hora));
      body.appendChild(el("div","nom",f.nombre));
      body.appendChild(el("div","macros",`${f.kcal} kcal · ${f.prot} g de proteína (estimación)`));
      r.appendChild(body); fx.appendChild(r);
    }
    fx.appendChild(el("div","note",FIJO.merienda.nota));
    v.appendChild(fx);
  } else if(COCINA.notasPlan){
    if(DOMINGO.recetas){
      const dc = el("div","card");
      dc.appendChild(el("h2",null,DOMINGO.nom));
      const tiposD = [["Desayuno",DOMINGO.desayuno],["Comida",DOMINGO.recetas[0]],["Merienda",DOMINGO.merienda],["Cena",DOMINGO.recetas[1]]];
      for(const [t,rc] of tiposD){
        const r=el("div","meal"); const body=el("div","body");
        body.appendChild(el("div","hora",t));
        body.appendChild(el("div","nom",rc.nombre));
        body.appendChild(el("div","macros",`${rc.kcal} kcal · ${rc.prot} g de proteína`));
        const bt = el("button","linkbtn","Ingredientes y preparación →");
        bt.onclick=()=>openReceta(rc, null, "Domingo");
        body.appendChild(bt);
        r.appendChild(body); dc.appendChild(r);
      }
      v.appendChild(dc);
    }
    const nx = el("div","card");
    nx.appendChild(el("h2",null,"Notas del plan"));
    const ul = el("ul","clean");
    for(const t of COCINA.notasPlan) ul.appendChild(el("li",null,t));
    nx.appendChild(ul);
    v.appendChild(nx);
  }
  return v;
}

/* ============================  VISTA: COMPRA  ============================ */
let compraSem=null, compraLote="semana", compraDia=null, compraModo="semana";
function listaCompra(usa){
  const map = new Map();
  for(const cz of usa){
    const L = SEMANAS[cz.sem-1].lotes[cz.lote];
    for(const plato of [L.comida, L.cena]){
      for(const [nm,q] of plato.ing){
        const it = map.get(nm) || {nm, q:0, parts:[]};
        it.q += q*3;                                   // 3 raciones por plato y tanda
        it.parts.push(plato.nombre+": 3 × "+qty(nm,q));
        map.set(nm, it);
      }
    }
  }
  /* desayuno y merienda de la tanda (3 días); el domingo va con la tanda del miércoles */
  const addF = (rec, n, lab) => { for(const [nm,q] of rec.ing){
    const it = map.get(nm) || {nm, q:0, parts:[]};
    it.q += q*n; it.parts.push(lab+": "+(n>1 ? n+" × " : "")+qty(nm,q)); map.set(nm, it); } };
  for(const cz of usa){
    const L = SEMANAS[cz.sem-1].lotes[cz.lote];
    if(L.desayuno) addF(L.desayuno, 3, "Desayuno");
    if(L.merienda) addF(L.merienda, 3, "Merienda");
    if(cz.real==="mie" && DOMINGO.recetas){
      addF(DOMINGO.desayuno, 1, "Desayuno del domingo"); addF(DOMINGO.merienda, 1, "Merienda del domingo");
      for(const rc of DOMINGO.recetas) addF(rc, 1, "Domingo · "+rc.nombre);
    }
  }
  if(HYROX){
    const nm = "Patata (víspera de HYROX)";
    map.set(nm, {nm, q:HYROX.extra.g*usa.length, parts: usa.map(cz=>(cz.real==="dom"?"Martes":"Jueves")+": "+HYROX.extra.g+" g")});
  }
  return [...map.values()];
}
function viewCompra(){
  const v = document.createDocumentFragment();
  /* semanas de calendario (lunes a domingo), desde la actual */
  const lunes0 = mondayOf(todayISO() < arranqueISO() ? arranqueISO() : todayISO());
  const semanas = [0,1,2,3].map(i=>addDays(lunes0, i*7));
  if(!semanas.includes(compraDia)) compraDia = semanas[0];
  if(!["semana","dom","mie"].includes(compraModo)) compraModo = "semana";
  const rango = lun => {
    const fin = addDays(lun,6), a = parseISO(lun), b = parseISO(fin);
    return a.getMonth()===b.getMonth() ? a.getDate()+"–"+b.getDate()+" "+MESES[b.getMonth()] : fechaCorta(lun)+" – "+fechaCorta(fin);
  };
  const pills = el("div","pills");
  semanas.forEach((lun,i)=>{
    const b = el("button","pill", (i===0 ? "Esta semana · " : "")+rango(lun));
    b.setAttribute("aria-pressed", lun===compraDia?"true":"false");
    b.onclick=()=>{ compraDia=lun; render(); }; pills.appendChild(b);
  });
  v.appendChild(pills);
  const pills2 = el("div","pills");
  for(const [k,lab] of [["semana","Semana completa"],["dom","Lunes a miércoles"],["mie","Jueves a sábado"]]){
    const b=el("button","pill",lab);
    b.setAttribute("aria-pressed", compraModo===k?"true":"false");
    b.onclick=()=>{ compraModo=k; render(); }; pills2.appendChild(b);
  }
  v.appendChild(pills2);
  /* lunes a miércoles = tanda que se cocina el domingo anterior; jueves a sábado = tanda del miércoles */
  const czDe = dia => { const pp = planDe(addDays(dia,1)); return pp.L ? {dia, real:pp.lote, sem:pp.semPlan, lote:pp.lotePlan, dias:pp.L.dias} : null; };
  const czDom = czDe(addDays(compraDia,-1)), czMie = czDe(addDays(compraDia,2));
  const usa = (compraModo==="semana" ? [czDom, czMie] : compraModo==="dom" ? [czDom] : [czMie]).filter(Boolean);
  compraSem = compraDia; compraLote = compraModo;
  if(!usa.length){
    v.appendChild(el("div","card", compraModo==="dom" && compraDia===mondayOf(arranqueISO())
      ? "Esos días no tienen tuppers del plan: arrancas el "+fechaLarga(arranqueISO()).toLowerCase()+". Mira «Jueves a sábado»."
      : "No hay tanda de cocina para estos días."));
    return v;
  }
  const capC = el("div","small muted"); capC.style.margin = "0 0 12px";
  for(const cz of usa) capC.appendChild(el("div",null, (cz.real==="dom" ? "Lunes a miércoles: " : "Jueves a sábado: ")+"compras y cocinas el "+fechaLarga(cz.dia).toLowerCase()+" · menú de la semana "+cz.sem+"."));
  v.appendChild(capC);

  const items = listaCompra(usa);
  /* café y merienda: se compran por días cubiertos por la(s) tanda(s) */
  const iniF = (usa[0].real==="dom" || usa[0].dia===arranqueISO()) ? usa[0].dia : addDays(usa[0].dia,1);
  const finF = addDays(usa[usa.length-1].dia, 3);
  const diasF = daysBetween(iniF, finF)+1;
  const fmtF = (n,u)=> u==="ud" ? n+" unidades" : u==="paq" ? n+(n===1?" paquete":" paquetes") : u==="ml" ? (n>=1000 ? nf(n/1000,n%1000?2:1)+" l" : n+" ml") : n+" "+u;
  for(const [nm,per,uni] of COMPRA_FIJA){
    if(typeof per!=="number") continue;
    items.push({nm, q:per*diasF, uni, parts:["Café y merienda: "+diasF+" días × "+fmtF(per,uni)+" (del "+fechaCorta(iniF)+" al "+fechaCorta(finF)+")"]});
  }
  const c = el("div","card");
  const head = el("div","between");
  head.appendChild(el("h2",null,"Ingredientes"));
  const cnt = items.filter(i=>state.shopping[`${compraSem}|${compraLote}|${i.nm}`]).length;
  head.appendChild(el("span","tiny muted", cnt+"/"+items.length));
  c.appendChild(head);
  const pbC = el("div","bar"); pbC.style.margin = "0 0 8px";
  const piC = el("i"); piC.className = "ok"; piC.style.width = (items.length ? cnt/items.length*100 : 0)+"%";
  pbC.appendChild(piC); c.appendChild(pbC);
  for(const it of items){
    const key = `${compraSem}|${compraLote}|${it.nm}`;
    const row = el("div","shop");
    row.setAttribute("role","button");
    row.tabIndex = 0;
    row.setAttribute("aria-pressed", state.shopping[key]?"true":"false");
    const tk = el("span","tick"); tk.textContent = state.shopping[key]?"✓":"";
    tk.setAttribute("aria-pressed", state.shopping[key]?"true":"false");
    row.appendChild(tk);
    const nmBox = el("span","nm");
    nmBox.appendChild(document.createTextNode(nomIng(it.nm)));
    nmBox.appendChild(el("span","det",it.parts.join(" · ")));
    row.appendChild(nmBox);
    row.appendChild(el("span","qt", it.uni ? fmtF(it.q,it.uni) : qty(it.nm,it.q)));
    row.onclick=()=>{ if(state.shopping[key]) delete state.shopping[key]; else state.shopping[key]=1;
      guardar(); render(); };
    row.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); row.click(); } };
    c.appendChild(row);
  }
  const clr = el("button","btn ghost wide","Desmarcar todo");
  clr.style.marginTop="10px";
  clr.onclick=()=>{ for(const it of items) delete state.shopping[`${compraSem}|${compraLote}|${it.nm}`];
    guardar(); render(); };
  c.appendChild(clr);
  v.appendChild(c);

  const f = el("div","card");
  f.appendChild(el("h2",null,COMPRA_TIT));
  for(const [nm,per] of COMPRA_FIJA){
    if(typeof per==="number") continue;
    const key = `fija|${compraSem}|${compraLote}|${nm}`;
    const row = el("div","shop");
    row.setAttribute("aria-pressed", state.shopping[key]?"true":"false");
    const tk=el("span","tick"); tk.textContent=state.shopping[key]?"✓":"";
    tk.setAttribute("aria-pressed", state.shopping[key]?"true":"false");
    row.append(tk, el("span","nm",nm), el("span","qt","revisar"));
    row.onclick=()=>{ if(state.shopping[key]) delete state.shopping[key]; else state.shopping[key]=1;
      guardar(); render(); };
    f.appendChild(row);
  }
  f.appendChild(el("div","note",COMPRA_NOTA));
  v.appendChild(f);
  return v;
}

/* ============================  VISTA: COCINA  ============================ */
function viewCocina(){
  const v = document.createDocumentFragment();
  const a = el("div","card");
  a.appendChild(el("h2",null,"Rutina de cocina"));
  a.appendChild(el("p","small",COCINA.rutina));
  const org = el("div","note");
  org.innerHTML = COCINA.org || "<b>Domingo:</b> 3 comidas y 3 cenas para lunes a miércoles.<br><b>Miércoles:</b> 3 comidas y 3 cenas para jueves a sábado.<br><b>Domingo de consumo:</b> una comida libre y otra planificada, no incluidas en las cantidades.";
  a.appendChild(org);
  v.appendChild(a);

  const b = el("div","card");
  b.appendChild(el("h2",null,"Nevera y congelador"));
  const ul = el("ul","clean");
  for(const t of COCINA.nevera) ul.appendChild(el("li",null,t));
  b.appendChild(ul);
  v.appendChild(b);

  const c = el("div","card");
  c.appendChild(el("h2",null,"Temperaturas seguras"));
  const tb = el("table"); const tbody=el("tbody");
  for(const [k,val] of COCINA.temps){
    const tr=el("tr"); tr.appendChild(el("td",null,k)); tr.appendChild(el("td","num",val)); tbody.appendChild(tr);
  }
  tb.appendChild(tbody); c.appendChild(tb);
  v.appendChild(c);

  const d = el("div","card");
  d.appendChild(el("h2",null,"Avisos del plan"));
  const ul2 = el("ul","clean");
  for(const t of COCINA.avisos) ul2.appendChild(el("li",null,t));
  d.appendChild(ul2);
  d.appendChild(el("div","note","Esta app solo organiza el plan del PDF. No sustituye el consejo de un dietista-nutricionista ni de un médico."));
  v.appendChild(d);
  return v;
}

/* ============================  HOJA MODAL  ============================ */
const sheet = document.getElementById("sheet");
const sheetPanel = document.getElementById("sheetPanel");
function closeSheet(){ sheet.removeAttribute("open"); sheetPanel.textContent=""; }
sheet.addEventListener("click", e=>{ if(e.target.hasAttribute("data-close")) closeSheet(); });
document.addEventListener("keydown", e=>{ if(e.key==="Escape") closeSheet(); });

function openSheet(title, rows, extra){
  sheetPanel.textContent="";
  const head = el("div","between");
  head.appendChild(el("h2",null,title));
  const x = el("button","iconbtn","✕"); x.setAttribute("aria-label","Cerrar"); x.onclick=closeSheet; head.appendChild(x);
  sheetPanel.appendChild(head);
  for(const row of (rows||[])){
    if(row[0]==="p") sheetPanel.appendChild(el("p","small",row[1]));
    else if(row[0]==="img"){ const fg=el("div","platoimg"); fg.innerHTML=row[1]; sheetPanel.appendChild(fg); }
    else if(row[0]==="h"){ const h=el("h3",null,row[1]); h.style.marginTop="14px"; sheetPanel.appendChild(h); }
    else if(row[0]==="note") sheetPanel.appendChild(el("div","note",row[1]));
    else if(row[0]==="table"){
      const t=el("table"); const th=el("thead"); const tr=el("tr");
      row[1].forEach((c,i)=>tr.appendChild(el("th", i?"num":null, c)));
      th.appendChild(tr); t.appendChild(th);
      const tb=el("tbody");
      for(const r of row[2]){ const x2=el("tr"); r.forEach((c,i)=>x2.appendChild(el("td", i?"num":null, c))); tb.appendChild(x2); }
      t.appendChild(tb); sheetPanel.appendChild(t);
    }
  }
  if(extra) extra(sheetPanel);
  sheet.setAttribute("open","");
  sheetPanel.scrollTop=0;
}

/* ---- calendario de días completados ---- */
function estadoDia(iso){
  const p = planDe(iso), r = dayRec(iso), F = fijoDe(p), PL = platosDe(p);
  const tomas = [];
  if(F.cafe) tomas.push("cafe");
  if(PL) tomas.push("comida");
  if(F.merienda) tomas.push("merienda");
  if(PL) tomas.push("cena");
  if(p.extra) tomas.push("extraHyrox");
  return {total:tomas.length, hechas:tomas.filter(k=>r[k]).length};
}
let calMes = null;
function openCalendario(){
  const hoy = todayISO();
  if(!calMes) calMes = hoy.slice(0,7);
  const [y,m] = calMes.split("-").map(Number);
  const dias = new Date(y, m, 0).getDate();
  const pad = n => String(n).padStart(2,"0");
  const ini = arranqueISO();
  openSheet("Días completados", [], panel=>{
    const nav = el("div","between calnav");
    const pv = el("button","iconbtn","‹"); pv.setAttribute("aria-label","Mes anterior");
    const nx = el("button","iconbtn","›"); nx.setAttribute("aria-label","Mes siguiente");
    const mv = d => { const dt = new Date(y, m-1+d, 1); calMes = dt.getFullYear()+"-"+pad(dt.getMonth()+1); openCalendario(); };
    pv.onclick=()=>mv(-1); nx.onclick=()=>mv(1);
    nav.append(pv, el("b",null, ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"][m-1]+" "+y), nx);
    panel.appendChild(nav);
    const grid = el("div","calgrid");
    for(const d of ["L","M","X","J","V","S","D"]) grid.appendChild(el("span","caldw",d));
    const off = (new Date(y, m-1, 1).getDay()+6)%7;
    for(let i=0;i<off;i++) grid.appendChild(el("span"));
    let completos = 0, parciales = 0;
    for(let d=1; d<=dias; d++){
      const iso = y+"-"+pad(m)+"-"+pad(d);
      const b = el("button","calday");
      b.appendChild(el("span",null,String(d)));
      const fut = iso > hoy, antes = iso < ini;
      if(iso===hoy) b.classList.add("hoy");
      if(!fut && !antes){
        const e = estadoDia(iso);
        if(e.total && e.hechas===e.total){ b.classList.add("full"); completos++; }
        else if(e.hechas>0){ b.classList.add("part"); b.style.setProperty("--p", Math.round(e.hechas/e.total*100)+"%"); parciales++; }
        b.title = e.hechas+" de "+e.total+" tomas";
      } else b.classList.add("fut");
      b.onclick=()=>{ cursor=iso; tab="hoy"; closeSheet(); render(); window.scrollTo(0,0); };
      grid.appendChild(b);
    }
    panel.appendChild(grid);
    /* racha actual */
    let racha = 0, dd = hoy;
    if(estadoDia(dd).hechas < estadoDia(dd).total) dd = addDays(dd,-1);
    while(dd >= ini){ const e = estadoDia(dd); if(e.total && e.hechas===e.total){ racha++; dd = addDays(dd,-1); } else break; }
    const st = el("div","calstats");
    for(const [n,t] of [[completos,"días completos este mes"],[parciales,"días a medias"],[racha, racha===1?"día seguido":"días seguidos"]]){
      const c = el("div"); c.appendChild(el("b",null,String(n))); c.appendChild(el("span",null,t)); st.appendChild(c);
    }
    panel.appendChild(st);
    const lg = el("div","callg");
    lg.innerHTML = `<span><i class="full"></i>Todas las tomas</span><span><i class="part"></i>Algunas tomas</span><span><i></i>Sin marcar</span>`;
    panel.appendChild(lg);
    panel.appendChild(el("div","note","Plan de "+(PERFILES[perfil]||perfil)+". Toca un día para abrirlo en Hoy."));
  });
}

/* ---- copias de seguridad ---- */
function copiaCompleta(){
  const perfiles = {};
  for(const id of Object.keys(PERFILES)){
    try{ const raw = localStorage.getItem(lsKeyDe(id)); if(raw) perfiles[id] = JSON.parse(raw); }catch(e){}
  }
  perfiles[perfil] = JSON.parse(JSON.stringify(state));
  return {app:"plan-nutricional", version:1, fecha:new Date().toISOString(), perfiles};
}
function descargarCopia(){
  const blob = new Blob([JSON.stringify(copiaCompleta(),null,1)], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "plan-nutricional-copia-"+todayISO()+".json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 2000);
  try{ localStorage.setItem("plan1800.copia", todayISO()); }catch(e){}
  setSync(textoCopia());
  toast("Copia descargada");
}
function importarTexto(txt){
  let o;
  try{ o = JSON.parse(txt); }catch(e){ toast("Ese texto no es una copia válida"); return false; }
  if(!o || typeof o!=="object"){ toast("Ese texto no es una copia válida"); return false; }
  if(o.perfiles && typeof o.perfiles==="object"){
    let n = 0;
    for(const id of Object.keys(o.perfiles)){
      if(!PERFILES[id] || typeof o.perfiles[id]!=="object") continue;
      try{ localStorage.setItem(lsKeyDe(id), JSON.stringify(o.perfiles[id])); n++; }catch(e){}
    }
    if(!n){ toast("La copia no tiene datos de Álvaro ni de Magdalena"); return false; }
  } else if(DOCS.some(k=>o[k] && typeof o[k]==="object")){
    /* datos copiados de un solo perfil (botón «Copiar mis datos») */
    const limpio = {};
    for(const k of DOCS) if(o[k] && typeof o[k]==="object") limpio[k] = o[k];
    try{ localStorage.setItem(LSKEY, JSON.stringify(limpio)); }catch(e){ toast("No se pudo guardar"); return false; }
  } else { toast("No encuentro datos del plan en ese texto"); return false; }
  cargarPerfil();
  toast("Datos importados");
  return true;
}

function openAjustes(){
  openSheet("Ajustes de "+PERFILES[perfil], [], (panel)=>{
    panel.appendChild(el("div","tiny muted","Versión de la app: "+APP_VERSION));
    const mkF=(lab,type,val,step)=>{
      const f=el("label","fld"); f.appendChild(el("span","lab",lab));
      const i=el("input"); i.type=type; if(step)i.step=step; i.value=val??""; f.appendChild(i);
      panel.appendChild(f); return i;
    };
    const ini = mkF("Día de arranque del plan","date", arranqueISO());
    const pi  = mkF("Peso inicial (kg)","number", state.settings.pesoIni??OBJETIVO.pesoIni, "0.1");
    const po  = mkF("Peso objetivo (kg)","number", state.settings.pesoObj??OBJETIVO.pesoObj, "0.1");
    const sv = el("button","btn wide","Guardar ajustes");
    sv.onclick=()=>{
      Object.assign(state.settings, arranqueDe(ini.value || INICIO_DEFECTO));
      state.settings.inicioManual = true;
      state.settings.pesoManual = true;
      state.settings.pesoIni = parseFloat(String(pi.value).replace(",","."))||OBJETIVO.pesoIni;
      state.settings.pesoObj = parseFloat(String(po.value).replace(",","."))||OBJETIVO.pesoObj;
      guardar(); closeSheet(); render(); toast("Ajustes guardados");
    };
    panel.appendChild(sv);
    const n = el("div","note");
    n.textContent = "El plan arranca en una tanda de cocina (domingo o miércoles) y sigue las comidas en orden, sin saltarse ninguna: semana 1 → 2 → 3 → 1…";
    if(AJUSTES_NOTA){ n.appendChild(document.createElement("br")); n.appendChild(document.createTextNode(AJUSTES_NOTA)); }
    panel.appendChild(n);

    const h = el("h3",null,"Copia de seguridad"); h.style.marginTop="18px"; panel.appendChild(h);
    panel.appendChild(el("p","small muted","Tus datos viven solo en este dispositivo. Descarga una copia de vez en cuando; si cambias de móvil o borras el navegador, la importas aquí y lo recuperas todo."));
    const dl = el("button","btn wide","Descargar copia (Álvaro y Magdalena)");
    dl.onclick = descargarCopia;
    panel.appendChild(dl);
    const fileIn = el("input"); fileIn.type="file"; fileIn.accept="application/json,.json"; fileIn.className="hide"; fileIn.id="importFile";
    fileIn.onchange = async ()=>{ const fl = fileIn.files && fileIn.files[0]; if(!fl) return; const ok = importarTexto(await fl.text()); if(ok) closeSheet(); };
    panel.appendChild(fileIn);
    const up = el("button","btn ghost wide","Importar copia desde un archivo");
    up.style.marginTop="8px"; up.onclick = ()=>fileIn.click();
    panel.appendChild(up);

    const lab = el("label","fld"); lab.style.marginTop="14px";
    lab.appendChild(el("span","lab","…o pega aquí los datos copiados (por ejemplo, con «Copiar mis datos» de la versión de Claude). Se cargan en el plan de "+PERFILES[perfil]+"."));
    const ta = el("textarea"); ta.placeholder = '{"settings":{…},"meals":{…},"weights":{…}}'; ta.id = "importText";
    lab.appendChild(ta); panel.appendChild(lab);
    const imp = el("button","btn ghost wide","Importar datos pegados");
    imp.onclick = ()=>{ if(!ta.value.trim()){ ta.focus(); return; } if(importarTexto(ta.value.trim())) closeSheet(); };
    panel.appendChild(imp);
  });
}

/* ============================  RENDER + TABS  ============================ */
const TITULOS = {hoy:["Hoy",""], peso:["Peso",""],
  recetas:["Recetas","Ciclo de 3 semanas · 12 tuppers"], compra:["Compra","Semana completa o por tandas"],
  cocina:["Cocina","Conservación y seguridad"]};
function render(){
  const view = document.getElementById("view");
  view.textContent="";
  const vk = perfil+"|"+tab+"|"+cursor;
  if(vk!==render.k){
    render.k = vk;
    view.classList.remove("anim"); void view.offsetWidth; view.classList.add("anim");
    clearTimeout(render.t); render.t = setTimeout(()=>view.classList.remove("anim"), 900);
  }
  const selP = document.getElementById("perfilSel"); if(selP) selP.value = perfil;
  let [t,s] = TITULOS[tab];
  if(tab==="hoy") s = "Plan de "+PERFILES[perfil];
  if(tab==="peso"){
    const a = +state.settings.pesoIni||OBJETIVO.pesoIni, b = +state.settings.pesoObj||OBJETIVO.pesoObj;
    s = (a && b) ? "Objetivo "+nk(a)+" → "+nk(b)+" kg" : "Seguimiento de "+PERFILES[perfil];
  }
  const h1 = document.getElementById("hTitle");
  h1.textContent = t; h1.appendChild(el("span","sub",s));
  view.appendChild(
    tab==="hoy"?viewHoy(): tab==="peso"?viewPeso():
    tab==="recetas"?viewRecetas(): tab==="compra"?viewCompra(): viewCocina()
  );
  for(const b of document.querySelectorAll("nav.tabs button"))
    b.setAttribute("aria-selected", b.dataset.t===tab ? "true":"false");
  if(location.hash.slice(1)!==tab) history.replaceState(null,"","#"+tab);
}
/* desliza a izquierda o derecha en Hoy para cambiar de día */
(function(){
  let x0 = null, y0 = 0;
  const vw = document.getElementById("view");
  vw.addEventListener("touchstart", e=>{ if(tab!=="hoy" || e.touches.length!==1){ x0=null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive:true});
  vw.addEventListener("touchend", e=>{
    if(x0===null) return;
    const t = e.changedTouches[0], dx = t.clientX-x0, dy = t.clientY-y0; x0 = null;
    if(Math.abs(dx)>70 && Math.abs(dy)<45){ cursor = addDays(cursor, dx<0 ? 1 : -1); render(); }
  }, {passive:true});
})();
document.getElementById("tabs").addEventListener("click", e=>{
  const b = e.target.closest("button[data-t]"); if(!b) return;
  tab = b.dataset.t; cursor = cursor||todayISO(); window.scrollTo(0,0); render();
});
function cargarPerfil(){
  usarPlan(perfil);
  LSKEY = lsKeyDe(perfil);
  state = {settings:{inicio:null, pesoIni:OBJETIVO.pesoIni, pesoObj:OBJETIVO.pesoObj}, meals:{}, weights:{}, weeknotes:{}, shopping:{}};
  loadLocal();
  if(!state.settings.inicio || !state.settings.inicioManual) state.settings.inicio = INICIO_DEFECTO;
  compraDia = null;
  migrar();
  setSync(textoCopia());
  render();
}
function setPerfil(p){
  perfil = PERFILES[p] ? p : "alvaro";
  try{ localStorage.setItem("plan1800.perfil", perfil); }catch(e){}
  closeSheet(); tab = "hoy"; cursor = todayISO(); window.scrollTo(0,0);
  cargarPerfil();
}
document.getElementById("perfilSel").onchange = e=>setPerfil(e.target.value);
document.getElementById("btnCfg").onclick = openAjustes;
document.getElementById("btnCal").onclick = ()=>{ calMes = null; openCalendario(); };
document.getElementById("btnTheme").onclick = ()=>{
  const cur = document.documentElement.getAttribute("data-theme");
  const next = cur==="dark" ? "light" : cur==="light" ? "" : "dark";
  if(next) document.documentElement.setAttribute("data-theme",next);
  else document.documentElement.removeAttribute("data-theme");
  try{ localStorage.setItem("plan1800.theme", next); }catch(e){}
};
window.addEventListener("hashchange", ()=>{
  const h = location.hash.slice(1);
  if(TITULOS[h] && h!==tab){ tab=h; render(); }
});
/* al volver a la app otro día, que Hoy muestre el día nuevo */
document.addEventListener("visibilitychange", ()=>{
  if(document.visibilityState==="visible" && render.dia && render.dia!==todayISO()){ render.dia = todayISO(); cursor = todayISO(); render(); }
});

/* ============================  ARRANQUE  ============================ */
(function boot(){
  try{ const th=localStorage.getItem("plan1800.theme"); if(th) document.documentElement.setAttribute("data-theme",th); }catch(e){}
  const h = location.hash.slice(1); if(TITULOS[h]) tab=h;
  render.dia = todayISO();
  cargarPerfil();
  if("serviceWorker" in navigator && location.hostname.endsWith("github.io")){
    navigator.serviceWorker.register("sw.js", {updateViaCache:"none"}).catch(()=>{});
  }
  /* al volver a la app (en el móvil queda abierta en segundo plano) mira si hay versión nueva y recarga */
  const buscarVersion = ()=>{
    if(!location.hostname.endsWith("github.io")) return;
    fetch("version.json?t="+Date.now(), {cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{
      if(j && j.v && j.v!==APP_VERSION){
        let ya = null; try{ ya = sessionStorage.getItem("plan.recarga"); }catch(e){}
        if(ya===j.v) return;                         // evita recargas en bucle
        try{ sessionStorage.setItem("plan.recarga", j.v); }catch(e){}
        toast("Actualizando a la última versión…");
        setTimeout(()=>location.reload(), 600);
      }
    }).catch(()=>{});
  };
  document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState==="visible") buscarVersion(); });
  buscarVersion();
})();
