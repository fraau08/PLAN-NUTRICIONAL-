/* ============================================================
   ILUSTRACIONES DE LOS PLATOS
   Se generan en SVG a partir de los ingredientes de cada receta:
   plato visto desde arriba (o bol para desayunos y meriendas).
   ============================================================ */
(function(){
  /* generador pseudoaleatorio estable por nombre de plato */
  function rng(seed){
    let h = 2166136261;
    for(const ch of seed){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t>>>15, t|1); t ^= t + Math.imul(t ^ t>>>7, t|61); return ((t ^ t>>>14)>>>0)/4294967296; };
  }
  const f = n => n.toFixed(1);

  /* qué es cada ingrediente */
  const TIPOS = [
    [/hamburguesa/i, "burger"], [/muslo/i, "muslo"],
    [/pollo|pechuga|contramuslo/i, "pollo"], [/lomo/i, "lomo"],
    [/picad/i, "picada"], [/salm[oó]n/i, "salmon"], [/at[uú]n/i, "atun"],
    [/merluza|lubina|rodaballo|bacalao/i, "pescado"], [/huevo/i, "huevo"],
    [/arroz/i, "arroz"], [/pasta/i, "pasta"], [/boniato/i, "boniato"], [/patata/i, "patata"],
    [/garbanzo/i, "garbanzo"], [/lenteja/i, "lenteja"], [/guisante/i, "guisante"],
    [/br[oó]coli/i, "brocoli"], [/espinaca/i, "espinaca"], [/jud[ií]a/i, "judia"],
    [/pimiento y cebolla/i, "pimcebolla"], [/pimiento amarillo/i, "pimA"], [/pimiento verde/i, "pimV"], [/pimiento/i, "pimR"],
    [/cebolla y zanahoria/i, "sofrito"], [/cebollino|perejil/i, "hierba"], [/cebolla/i, "cebolla"],
    [/cherry/i, "cherry"], [/tomate triturado/i, "salsaTomate"], [/tomate/i, "tomate"],
    [/aguacate/i, "aguacate"], [/crema de verduras/i, "crema"], [/teriyaki|barbacoa/i, "salsaOscura"],
    [/queso rallado/i, "rallado"], [/queso fresco batido|yogur|cottage/i, "crema_blanca"], [/queso fresco/i, "queso"],
    [/nata/i, "nata"], [/manzana/i, "manzana"], [/lim[oó]n/i, "limon"],
    [/ar[aá]ndanos rojos/i, "arandanoRojo"], [/ar[aá]ndano/i, "arandano"], [/frambuesa|fresa/i, "frambuesa"], [/mora/i, "mora"],
    [/nuez|nueces/i, "nuez"], [/almendra/i, "almendra"], [/pistacho/i, "pistacho"], [/pi[nñ]on/i, "pinon"],
    [/miel/i, "miel"], [/mermelada/i, "mermelada"]
  ];
  const tipoDe = nm => { for(const [re,t] of TIPOS) if(re.test(nm)) return t; return null; };

  /* piezas */
  function pieza(t, cx, cy, s, R, rec){
    const out = [];
    const n = (k)=>Math.max(1, Math.round(k*s*1.7));
    const rot = () => f(R()*360);
    switch(t){
      case "pollo": case "lomo": {
        const c = t==="pollo" ? ["#ecc89a","#c8935b"] : ["#e2ae86","#a8683f"];
        const k = Math.min(5, Math.max(3, Math.round(4*s))), a0 = R()*Math.PI;
        for(let i=0;i<k;i++){
          const x = cx + (i-(k-1)/2)*13*s, y = cy + Math.sin(a0+i)*3;
          out.push(`<g transform="rotate(${f(-25+R()*10)} ${f(x)} ${f(y)})"><rect x="${f(x-6*s)}" y="${f(y-17*s)}" width="${f(12*s)}" height="${f(34*s)}" rx="${f(5*s)}" fill="${c[0]}" stroke="${c[1]}" stroke-width="1"/><path d="M${f(x-5*s)} ${f(y-6*s)}h${f(10*s)}M${f(x-5*s)} ${f(y+4*s)}h${f(10*s)}" stroke="${c[1]}" stroke-width="2" opacity=".55"/></g>`);
        }
        break;
      }
      case "muslo":
        out.push(`<g transform="rotate(${rot()} ${f(cx)} ${f(cy)})"><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(22*s)}" ry="${f(15*s)}" fill="#d99a52" stroke="#a8652c"/><rect x="${f(cx+16*s)}" y="${f(cy-3*s)}" width="${f(18*s)}" height="${f(6*s)}" rx="3" fill="#f3e6cf"/><circle cx="${f(cx+34*s)}" cy="${f(cy)}" r="${f(5*s)}" fill="#f3e6cf"/><path d="M${f(cx-12*s)} ${f(cy-5*s)}q${f(10*s)} -6 ${f(22*s)} 0" stroke="#f0c07a" stroke-width="3" fill="none" opacity=".7"/></g>`);
        break;
      case "burger":
        out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(25*s)}" fill="#d9b48a" stroke="#a87a4c" stroke-width="2"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(18*s)}" fill="#c89a68" opacity=".6"/><path d="M${f(cx-14*s)} ${f(cy-6*s)}l${f(28*s)} 0M${f(cx-14*s)} ${f(cy+6*s)}l${f(28*s)} 0" stroke="#8f5f34" stroke-width="2.5" opacity=".6"/>`);
        break;
      case "picada":
        for(let i=0;i<n(6);i++){ const a=R()*6.28, d=R()*20*s; out.push(`<circle cx="${f(cx+Math.cos(a)*d)}" cy="${f(cy+Math.sin(a)*d)}" r="${f(7*s)}" fill="#8f5536" stroke="#6b3a22"/>`); }
        break;
      case "pescado": case "salmon": {
        const fill = t==="salmon" ? "#f28c5e" : "#f6efe3", st = t==="salmon" ? "#d9663a" : "#d8ccb8";
        out.push(`<g transform="rotate(${f(-20+R()*40)} ${f(cx)} ${f(cy)})"><path d="M${f(cx-30*s)} ${f(cy)}q${f(8*s)} ${f(-18*s)} ${f(32*s)} ${f(-17*s)}q${f(26*s)} ${f(2*s)} ${f(28*s)} ${f(17*s)}q${f(-2*s)} ${f(16*s)} ${f(-28*s)} ${f(17*s)}q${f(-24*s)} 0 ${f(-32*s)} ${f(-17*s)}z" fill="${fill}" stroke="${st}" stroke-width="1.5"/>`
          + [-14,-4,6,16].map(dx=>`<path d="M${f(cx+dx*s)} ${f(cy-13*s)}q${f(5*s)} ${f(13*s)} 0 ${f(26*s)}" stroke="${t==="salmon"?"#fde0cf":st}" stroke-width="${t==="salmon"?2.2:1.4}" fill="none" opacity=".8"/>`).join("") + `</g>`);
        break;
      }
      case "atun":
        for(let i=0;i<n(7);i++){ const a=R()*6.28, d=R()*18*s; out.push(`<path d="M${f(cx+Math.cos(a)*d)} ${f(cy+Math.sin(a)*d)}l${f(6*s)} ${f(-4*s)}l${f(5*s)} ${f(6*s)}l${f(-7*s)} ${f(4*s)}z" fill="#c99070" stroke="#a46d50" stroke-width=".8"/>`); }
        break;
      case "huevo":
        if(rec.tortilla) out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(36*s)}" fill="#f6cf5a" stroke="#d9a72c" stroke-width="2"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(30*s)}" fill="#f9dc7b" opacity=".6"/>`);
        else for(let i=0;i<n(6);i++){ const a=R()*6.28, d=R()*16*s; out.push(`<ellipse cx="${f(cx+Math.cos(a)*d)}" cy="${f(cy+Math.sin(a)*d)}" rx="${f(11*s)}" ry="${f(8*s)}" fill="#f8d65e" stroke="#e2b53a" transform="rotate(${rot()} ${f(cx)} ${f(cy)})"/>`); }
        break;
      case "arroz":
        out.push(`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(30*s)}" ry="${f(24*s)}" fill="#fbf8f0" stroke="#e7dfcc"/>`);
        for(let i=0;i<n(26);i++){ const a=R()*6.28, d=R()*22*s; out.push(`<ellipse cx="${f(cx+Math.cos(a)*d*1.2)}" cy="${f(cy+Math.sin(a)*d)}" rx="2.6" ry="1.2" fill="#e4dac4" transform="rotate(${rot()} ${f(cx+Math.cos(a)*d*1.2)} ${f(cy+Math.sin(a)*d)})"/>`); }
        break;
      case "pasta":
        for(let i=0;i<n(9);i++){ const x=cx+(R()-.5)*44*s, y=cy+(R()-.5)*34*s; out.push(`<path d="M${f(x-14*s)} ${f(y)}q${f(7*s)} ${f(-10*s)} ${f(14*s)} 0t${f(14*s)} 0" stroke="#f1c75a" stroke-width="4" fill="none" stroke-linecap="round"/>`); }
        break;
      case "patata": case "boniato": {
        const c = t==="patata" ? ["#f3d273","#d8ae3f"] : ["#f39a4c","#d27329"];
        for(let i=0;i<n(9);i++){ const x=cx+(R()-.5)*48*s, y=cy+(R()-.5)*38*s, z=9*s; out.push(`<rect x="${f(x-z/2)}" y="${f(y-z/2)}" width="${f(z)}" height="${f(z)}" rx="2.5" fill="${c[0]}" stroke="${c[1]}" transform="rotate(${rot()} ${f(x)} ${f(y)})"/>`); }
        break;
      }
      case "garbanzo": case "lenteja": case "guisante": case "pinon": {
        const c = {garbanzo:["#e6be7d",5.2],lenteja:["#8d6a4a",3.4],guisante:["#7cc35a",4.2],pinon:["#f2e2b8",2.8]}[t];
        for(let i=0;i<n(t==="pinon"?8:22);i++){ const a=R()*6.28, d=Math.sqrt(R())*26*s; out.push(`<circle cx="${f(cx+Math.cos(a)*d)}" cy="${f(cy+Math.sin(a)*d*.8)}" r="${c[1]}" fill="${c[0]}" stroke="rgba(0,0,0,.18)" stroke-width=".6"/>`); }
        break;
      }
      case "brocoli":
        for(let i=0;i<n(5);i++){ const x=cx+(R()-.5)*40*s, y=cy+(R()-.5)*32*s; out.push(`<rect x="${f(x-2)}" y="${f(y)}" width="4" height="${f(9*s)}" fill="#8fc46a"/><circle cx="${f(x-4*s)}" cy="${f(y)}" r="${f(6*s)}" fill="#3f8f3a"/><circle cx="${f(x+4*s)}" cy="${f(y)}" r="${f(6*s)}" fill="#4a9c42"/><circle cx="${f(x)}" cy="${f(y-5*s)}" r="${f(6.5*s)}" fill="#357f31"/>`); }
        break;
      case "espinaca":
        for(let i=0;i<n(6);i++){ const x=cx+(R()-.5)*44*s, y=cy+(R()-.5)*34*s; out.push(`<g transform="rotate(${rot()} ${f(x)} ${f(y)})"><path d="M${f(x)} ${f(y-13*s)}q${f(11*s)} ${f(9*s)} 0 ${f(26*s)}q${f(-11*s)} ${f(-17*s)} 0 ${f(-26*s)}z" fill="#2f7d3b"/><path d="M${f(x)} ${f(y-11*s)}v${f(22*s)}" stroke="#6fae5e" stroke-width="1"/></g>`); }
        break;
      case "judia":
        for(let i=0;i<n(8);i++){ const x=cx+(R()-.5)*40*s, y=cy+(R()-.5)*34*s; out.push(`<rect x="${f(x-15*s)}" y="${f(y-2.5)}" width="${f(30*s)}" height="5" rx="2.5" fill="#5aa64a" stroke="#3f7f34" stroke-width=".6" transform="rotate(${rot()} ${f(x)} ${f(y)})"/>`); }
        break;
      case "pimR": case "pimV": case "pimA": case "pimcebolla": case "cebolla": case "sofrito": {
        const cols = {pimR:["#e2452f"],pimV:["#4f9a3a"],pimA:["#f3c22f"],pimcebolla:["#e2452f","#4f9a3a","#efe0ea"],cebolla:["#efe0ea","#d9b7cf"],sofrito:["#f08a3a","#efe0ea"]}[t];
        for(let i=0;i<n(9);i++){ const x=cx+(R()-.5)*44*s, y=cy+(R()-.5)*34*s, c=cols[i%cols.length]; out.push(`<path d="M${f(x-9*s)} ${f(y)}q${f(9*s)} ${f(-6*s)} ${f(18*s)} 0" stroke="${c}" stroke-width="4.5" fill="none" stroke-linecap="round" transform="rotate(${rot()} ${f(x)} ${f(y)})"/>`); }
        break;
      }
      case "hierba":
        for(let i=0;i<n(10);i++){ const a=R()*6.28, d=R()*34*s; out.push(`<circle cx="${f(cx+Math.cos(a)*d)}" cy="${f(cy+Math.sin(a)*d)}" r="1.8" fill="#4e9a3c"/>`); }
        break;
      case "cherry":
        for(let i=0;i<n(5);i++){ const x=cx+(R()-.5)*38*s, y=cy+(R()-.5)*30*s; out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(7.5*s)}" fill="#e3392b" stroke="#b5231a"/><circle cx="${f(x-2.5)}" cy="${f(y-2.5)}" r="1.8" fill="#fff" opacity=".6"/>`); }
        break;
      case "tomate":
        for(let i=0;i<n(4);i++){ const x=cx+(R()-.5)*40*s, y=cy+(R()-.5)*30*s; out.push(`<g transform="rotate(${rot()} ${f(x)} ${f(y)})"><circle cx="${f(x)}" cy="${f(y)}" r="${f(13*s)}" fill="#e6402f" stroke="#b92a1c"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(8*s)}" fill="#f26b55"/><circle cx="${f(x-3*s)}" cy="${f(y-2*s)}" r="1.6" fill="#f8e3a0"/><circle cx="${f(x+3*s)}" cy="${f(y+2*s)}" r="1.6" fill="#f8e3a0"/></g>`); }
        break;
      case "salsaOscura":
        for(let i=0;i<3;i++) out.push(`<path d="M${f(cx-34*s)} ${f(cy-14*s+i*14*s)}c${f(12*s)} ${f(-12*s)} ${f(24*s)} ${f(12*s)} ${f(36*s)} 0s${f(18*s)} ${f(10*s)} ${f(30*s)} 0" stroke="#7a4420" stroke-width="3" fill="none" stroke-linecap="round" opacity=".75"/>`);
        break;
      case "salsaTomate": case "nata": case "crema": {
        const c = {salsaTomate:"#d8442e",nata:"#fbf6ea",crema:"#f2a24a"}[t];
        out.push(`<path d="M${f(cx-30*s)} ${f(cy)}c${f(4*s)} ${f(-22*s)} ${f(52*s)} ${f(-26*s)} ${f(58*s)} ${f(-4*s)}s${f(-20*s)} ${f(30*s)} ${f(-40*s)} ${f(24*s)}s${f(-20*s)} ${f(-6*s)} ${f(-18*s)} ${f(-20*s)}z" fill="${c}" opacity=".85"/>`);
        break;
      }
      case "aguacate":
        for(let i=0;i<4;i++){ const x=cx+(i-1.5)*10*s, y=cy; out.push(`<g transform="rotate(${f(-30+i*20)} ${f(cx)} ${f(cy)})"><path d="M${f(x)} ${f(y-20*s)}q${f(9*s)} ${f(20*s)} 0 ${f(38*s)}q${f(-7*s)} ${f(-18*s)} 0 ${f(-38*s)}z" fill="#b7d76a" stroke="#4c7a2b" stroke-width="1.6"/></g>`); }
        break;
      case "queso": case "rallado":
        for(let i=0;i<n(t==="queso"?6:14);i++){ const x=cx+(R()-.5)*40*s, y=cy+(R()-.5)*30*s, z=(t==="queso"?9:4)*s; out.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(z)}" height="${f(t==="queso"?z:z/2.5)}" rx="1.5" fill="#fbf4dc" stroke="#e6d9a8" transform="rotate(${rot()} ${f(x)} ${f(y)})"/>`); }
        break;
      case "manzana":
        for(let i=0;i<n(4);i++){ const x=cx+(R()-.5)*34*s, y=cy+(R()-.5)*28*s; out.push(`<path d="M${f(x-12*s)} ${f(y)}a${f(12*s)} ${f(8*s)} 0 0 0 ${f(24*s)} 0z" fill="#fbf3dc" stroke="#d6413a" stroke-width="2" transform="rotate(${rot()} ${f(x)} ${f(y)})"/>`); }
        break;
      case "limon":
        out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(11*s)}" fill="#f8e25a" stroke="#e2c12a" stroke-width="2"/>` + [0,60,120].map(a=>`<path d="M${f(cx)} ${f(cy)}l${f(Math.cos(a/57.3)*9*s)} ${f(Math.sin(a/57.3)*9*s)}M${f(cx)} ${f(cy)}l${f(-Math.cos(a/57.3)*9*s)} ${f(-Math.sin(a/57.3)*9*s)}" stroke="#fdf3b8" stroke-width="1.3"/>`).join(""));
        break;
      case "arandano": case "arandanoRojo": case "mora": case "frambuesa": {
        const c = {arandano:["#3b4a8c",5],arandanoRojo:["#b3243a",3.6],mora:["#3a1e3e",5.5],frambuesa:["#e0405a",5.5]}[t];
        for(let i=0;i<n(6);i++){ const a=R()*6.28, d=Math.sqrt(R())*24*s, x=cx+Math.cos(a)*d, y=cy+Math.sin(a)*d*.8;
          out.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${c[1]}" fill="${c[0]}"/>` + (t==="mora"||t==="frambuesa" ? `<circle cx="${f(x-1.6)}" cy="${f(y-1.4)}" r="1.4" fill="#fff" opacity=".25"/><circle cx="${f(x+1.8)}" cy="${f(y+1)}" r="1.4" fill="#fff" opacity=".18"/>` : `<circle cx="${f(x)}" cy="${f(y-1.5)}" r="1" fill="#9fb0e8" opacity=".7"/>`)); }
        break;
      }
      case "nuez": case "almendra": case "pistacho": {
        const c = {nuez:["#b07a45","#8a5a2e"],almendra:["#c48a56","#9a6234"],pistacho:["#9cc25a","#6b8f34"]}[t];
        for(let i=0;i<n(5);i++){ const a=R()*6.28, d=Math.sqrt(R())*22*s, x=cx+Math.cos(a)*d, y=cy+Math.sin(a)*d*.8;
          out.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${t==="nuez"?5.5:4.5}" ry="${t==="nuez"?4.2:3}" fill="${c[0]}" stroke="${c[1]}" transform="rotate(${rot()} ${f(x)} ${f(y)})"/>`); }
        break;
      }
      case "crema_blanca":
        out.push(`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(16*s)}" ry="${f(11*s)}" fill="#fbf8ef" stroke="#e8e0cc"/><circle cx="${f(cx-4*s)}" cy="${f(cy-2*s)}" r="1.5" fill="#7fae5a"/><circle cx="${f(cx+5*s)}" cy="${f(cy+2*s)}" r="1.5" fill="#7fae5a"/>`);
        break;
      case "miel": case "mermelada":
        out.push(`<path d="M${f(cx-26*s)} ${f(cy-6*s)}c${f(10*s)} ${f(-14*s)} ${f(20*s)} ${f(14*s)} ${f(30*s)} 0s${f(14*s)} ${f(12*s)} ${f(22*s)} ${f(2*s)}" stroke="${t==="miel"?"#e8a81f":"#d6334a"}" stroke-width="${t==="miel"?4:6}" fill="none" stroke-linecap="round" opacity=".85"/>`);
        break;
    }
    return out.join("");
  }

  const ORDEN = {pescado:0,salmon:0,pollo:0,lomo:0,muslo:0,burger:0,picada:0,atun:1,huevo:0,
    arroz:2,pasta:2,patata:2,boniato:2,garbanzo:2,lenteja:2,guisante:3,
    brocoli:3,espinaca:3,judia:3,pimR:3,pimV:3,pimA:3,pimcebolla:3,cebolla:4,sofrito:3,cherry:4,tomate:3,aguacate:1,manzana:4,queso:4};
  const ENCIMA = new Set(["hierba","rallado","limon","miel","mermelada","pinon","nuez","almendra","pistacho","arandanoRojo","salsaOscura","nata"]);
  const DEBAJO = new Set(["salsaTomate"]);

  window.platoSVG = function(rec){
    const R = rng(rec.nombre);
    const tipos = []; const visto = new Set();
    for(const [nm,q] of rec.ing){ const t = tipoDe(nm); if(t && !visto.has(t)){ visto.add(t); tipos.push({t,q}); } }
    const bol = rec.fresco && tipos.some(x=>x.t==="crema_blanca");
    const ctx = {tortilla:/tortilla/i.test(rec.nombre)};
    const W=340, H=220, cx=170, cy=110;
    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustración: ${rec.nombre.replace(/"/g,"")}">`;
    s += `<defs><radialGradient id="fondo" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#f4efe6"/><stop offset="1" stop-color="#d9d2c4"/></radialGradient>
      <radialGradient id="loza" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9e6e0"/></radialGradient>
      <filter id="somb" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#3a3020" flood-opacity=".28"/></filter></defs>`;
    s += `<rect width="${W}" height="${H}" fill="url(#fondo)"/>`;
    /* mantel: líneas suaves */
    for(let i=0;i<7;i++) s += `<path d="M0 ${18+i*32}H${W}" stroke="#cbbfa9" stroke-width="1" opacity=".35"/>`;
    /* tenedor */
    s += `<g opacity=".55" fill="#9a958c"><rect x="28" y="40" width="5" height="140" rx="2.5"/><rect x="22" y="36" width="17" height="28" rx="4"/></g>`;
    if(bol){
      s += `<g filter="url(#somb)"><circle cx="${cx}" cy="${cy}" r="92" fill="#6f8aa8"/><circle cx="${cx}" cy="${cy}" r="84" fill="#87a2bf"/></g>`;
      const cottage = rec.ing.some(([nm])=>/cottage/i.test(nm));
      s += `<circle cx="${cx}" cy="${cy}" r="76" fill="#fbf8f1"/>`;
      if(cottage) for(let i=0;i<70;i++){ const a=R()*6.28, d=Math.sqrt(R())*70; s += `<circle cx="${f(cx+Math.cos(a)*d)}" cy="${f(cy+Math.sin(a)*d)}" r="${f(3+R()*3)}" fill="#f1ebdd"/>`; }
      else s += `<path d="M${cx-50} ${cy+10}q50 -40 100 0" stroke="#efe9dc" stroke-width="6" fill="none"/>`;
      if(rec.ing.some(([nm])=>/fresa|frambuesa/i.test(nm)) && rec.ing.some(([nm])=>/leche/i.test(nm)))
        s += `<path d="M${cx-58} ${cy+20}a64 64 0 0 0 116 0q-58 22 -116 0z" fill="#7a2f4a" opacity=".85"/>`;
      const tops = tipos.filter(x=>x.t!=="crema_blanca");
      tops.forEach((x,i)=>{ const a = -1.2 + i*(6.28/Math.max(1,tops.length)), d = tops.length>1 ? 30 : 0;
        s += pieza(x.t, cx+Math.cos(a)*d, cy+Math.sin(a)*d*.85, 1.25, R, ctx); });
    } else {
      s += `<g filter="url(#somb)"><circle cx="${cx}" cy="${cy}" r="98" fill="url(#loza)"/></g><circle cx="${cx}" cy="${cy}" r="78" fill="none" stroke="#e1ddd4" stroke-width="2"/>`;
      if(/ensalada/i.test(rec.nombre) && !visto.has("espinaca")){
        for(let i=0;i<10;i++){ const a=R()*6.28, d=R()*55; s += `<ellipse cx="${f(cx+Math.cos(a)*d)}" cy="${f(cy+Math.sin(a)*d)}" rx="18" ry="10" fill="${i%2?"#8cc265":"#6fae4f"}" opacity=".55" transform="rotate(${f(R()*180)} ${f(cx+Math.cos(a)*d)} ${f(cy+Math.sin(a)*d)})"/>`; }
      }
      for(const x of tipos.filter(x=>DEBAJO.has(x.t))) s += pieza(x.t, cx, cy, 1.5, R, ctx);
      const base = tipos.filter(x=>!ENCIMA.has(x.t) && !DEBAJO.has(x.t)).sort((a,b)=>(ORDEN[a.t]??5)-(ORDEN[b.t]??5) || b.q-a.q).slice(0,6);
      const k = base.length;
      const a0 = R()*6.28;
      base.forEach((x,i)=>{
        const solo = k===1 || (ctx.tortilla && x.t==="huevo");
        const a = a0 + i*6.28/k, d = solo ? 0 : (k===2 ? 34 : 44);
        const esc = solo ? 1.35 : (k<=3 ? 1.3 : 1.1);
        s += pieza(x.t, cx+Math.cos(a)*d, cy+Math.sin(a)*d*.9, esc, R, ctx);
      });
      for(const x of tipos.filter(x=>ENCIMA.has(x.t))) s += pieza(x.t, cx + (x.t==="limon" ? 46 : 0), cy + (x.t==="limon" ? -42 : 0), x.t==="limon" ? 1 : 1.3, R, ctx);
    }
    s += `</svg>`;
    return s;
  };
})();
