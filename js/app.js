"use strict";
/* ======================= RÉFÉRENTIELS ======================= */
const CATS=[ // [code, libellé, sens] – ordre d'origine ; l'ordre de présentation est paramétrable par dossier (D.plan.cats)
 ['CA',"Chiffre d'affaires",'p'],['AP',"Autres produits d'exploitation",'p'],['CESS_P',"Produits de cession d'immobilisations",'p'],['FIN_P','Produits financiers','p'],['EXC_P','Produits exceptionnels','p'],
 ['ACH','Achats (marchandises, matières, variation de stocks)','c'],['EXT','Charges de fonctionnement (achats et charges externes)','c'],['IMP','Impôts et taxes','c'],['PERS','Charges de personnel','c'],['GEST','Redevances et autres charges de gestion','c'],['DOT','Dotations aux amortissements et provisions','c'],
 ['CESS_C','Valeur nette comptable des immobilisations cédées','c'],['FIN_C','Charges financières','c'],['EXC_C','Charges exceptionnelles','c'],['IS',"Impôt sur les sociétés et crédits d'impôt",'c']];
const CAT_LBL=Object.fromEntries(CATS.map(c=>[c[0],c[1]])), CAT_CH=Object.fromEntries(CATS.map(c=>[c[0],c[2]==='c']));
const RUB_DEF = {1:"CA 1",2:"CA 2",3:"CA 3",4:"CA 4",5:"CA 5",6:"CA 6",
7:"Subventions",8:"Produits divers",9:"Produits de cession d'immobilisation",10:"Produits financiers",11:"Produits exceptionnels",
12:"Fournitures, petits matériels",13:"Electricité, gaz, eau, carburant",14:"Prestations extérieures",15:"Location immobilière, charges locatives",16:"Locations mobilières",17:"Entretiens et maintenance",18:"Assurances et garanties",19:"Commissions agents commerciaux",20:"Autres apports d'affaires",21:"Personnel extérieur",22:"Honoraires",23:"Publicité, cadeaux clients",24:"Service multimédia",25:"Déplacements, réceptions",26:"Formations et séminaires",27:"Frais postaux et télécoms",28:"Autres charges d'exploitation",29:"Cotisations",30:"Frais bancaires",
31:"Impôts et taxes",32:"Frais de personnel",33:"Rémunération du dirigeant",34:"Charges du dirigeant",35:"Management fees",36:"Redevances",37:"Créances irrécouvrables",38:"Charges diverses de gestion",39:"Pénalités",40:"Dotations aux amortissements et provisions",41:"VNC éléments d'immo cédés",42:"Charges financières",43:"Charges exceptionnelles",44:"Charge d'IS",45:"Crédits d'impôt"};
const rubDefCat=n=>n<=6?'CA':n<=8?'AP':n===9?'CESS_P':n===10?'FIN_P':n===11?'EXC_P':n<=30?'EXT':n===31?'IMP':n<=35?'PERS':n<=39?'GEST':n===40?'DOT':n===41?'CESS_C':n===42?'FIN_C':n===43?'EXC_C':'IS';
const BTYPES={IMMO:"Immobilisations (actif)",STOCK:"Stocks (actif)",CLI:"Créances clients (créditeur : autres dettes)",DIV:"Autres créances / autres dettes (selon le sens)",FOUR:"Dettes fournisseurs (débiteur : autres créances)",ASSO:"Comptes courants d'associés (débiteur : autres créances)",CP:"Capitaux propres",PROV:"Provisions, subventions",EMP:"Dettes financières",TRESO:"Trésorerie (créditeur : concours bancaires)",GESTLOC:"Gestion locative (actif / passif selon le sens)",SEQ:"Séquestres (actif / passif selon le sens)"};
const BIL_DEF=[['IMMO_INC','Immobilisations incorporelles','IMMO'],['IMMO_CORP','Immobilisations corporelles','IMMO'],['IMMO_FIN','Immobilisations financières','IMMO'],['IMMO_AUT','Autres immobilisations','IMMO'],['CP','Capitaux propres','CP'],['PROV','Provisions, subventions','PROV'],['EMP','Emprunts','EMP'],['STOCK','Stocks','STOCK'],['FOUR','Fournisseurs','FOUR'],['CLI','Clients','CLI'],['SOC','Salariés et organismes','DIV'],['ETAT','Etat','DIV'],['ASSO','Actionnaires, groupe','ASSO'],['TIERS','Tiers divers','DIV'],['TRESO','Trésorerie','TRESO'],['GESTLOC','Gestion locative (mandants)','GESTLOC'],['SEQ','Séquestre','SEQ']];
const SPECIAL = {MANUEL:"AJUSTEMENT MANUEL",EXCLU:"Exclu de l'analyse"};
const LOCK_CAT=new Set(['32','33','34']), NOMAP=new Set(['33','34']); // traitement du dirigeant inchangé
/* Règles d'imputation d'origine – reprises de la formule IFS de « A - Synthèse » (onglet mapping) et de la matrice « Normalisation CR » (ajout 611 et 626). Le préfixe le plus long l'emporte. */
const RULES_DEF = [
["20","IMMO_INC"],["280","IMMO_INC"],["290","IMMO_INC"],["21","IMMO_CORP"],["281","IMMO_CORP"],["291","IMMO_CORP"],["26","IMMO_FIN"],["27","IMMO_FIN"],["296","IMMO_FIN"],["2","IMMO_AUT"],
["10","CP"],["11","CP"],["12","CP"],["13","PROV"],["14","PROV"],["15","PROV"],["16","EMP"],["17","EMP"],["1","CP"],["3","STOCK"],
["40","FOUR"],["41","CLI"],["42","SOC"],["43","SOC"],["44","ETAT"],["45","ASSO"],["4","TIERS"],["5","TRESO"],
["62624","24"],["6137","24"],["6135","16"],["612","16"],["6132","15"],["614","15"],["615","17"],["616","18"],["621","21"],["611","21"],["626","27"],["623","23"],["625","25"],["6185","26"],["627","30"],["6281","29"],["6227","22"],["622","MANUEL"],
["604","14"],["6061","13"],["6062","13"],["6063","12"],["6064","12"],["61","28"],["62","28"],["63","31"],["64","32"],["651","36"],["6582","39"],["654","37"],["657","41"],["65","38"],["66","42"],["67","43"],["68","40"],["695","44"],["699","45"],["6","MANUEL"],
["74","7"],["757","9"],["75","8"],["76","10"],["77","11"],["7","MANUEL"]];
/* Ordre des catégories : produits puis charges (chacun réordonnable), « Impôt sur les sociétés » toujours en dernier */
const CAT_FIX='IS';
function normCats(a){ const seen=new Set(), o=[]; (Array.isArray(a)?a:[]).forEach(k=>{k=String(k); if(CAT_LBL[k]&&!seen.has(k)){seen.add(k);o.push(k);}});
  CATS.forEach(([k],i)=>{ if(seen.has(k)) return; seen.add(k); let j=i-1; while(j>=0&&!o.includes(CATS[j][0])) j--; o.splice(j<0?0:o.indexOf(CATS[j][0])+1,0,k); }); // catégorie absente d'un dossier existant : à sa place d'origine
  return [...o.filter(k=>!CAT_CH[k]), ...o.filter(k=>CAT_CH[k]&&k!==CAT_FIX), CAT_FIX]; }
/* Structure de restitution du compte de résultat (layout) : null = présentation par défaut (déduite de l'ordre des catégories et des rubriques).
   Éléments : rub (rubrique), cum (cumul signé de rubriques et/ou d'autres cumuls, en valeur « naturelle » : produits et charges positifs),
   ttl (titre), blank (espace, sz = 1 ou 0,5), fix (ligne calculée « Charges d'exploitation fixes »). */
const LAY_T=['rub','cum','ttl','blank','fix'];
const lid=()=>'L'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function defaultLayout(byCat,cats){
  const ord=cats.map(c=>c[0]), all=ks=>ks.flatMap(k=>byCat[k]||[]), L=[]; let nb=0;
  const PROD=ord.filter(k=>!CAT_CH[k]), CHG=ord.filter(k=>CAT_CH[k]&&k!==CAT_FIX);
  const cum=(id,l,codes,st,sg=1,extra=[])=>({id,t:'cum',l,st,comp:extra.concat(codes.map(c=>['r:'+c,sg]))});
  const blank=sz=>({id:'d_b'+(++nb),t:'blank',sz});
  // sous-totaux et espacements rattachés à chaque catégorie : ils la suivent quel que soit l'ordre paramétré (identique à la présentation historique)
  const AFTER={CA:()=>[cum('d_ca',"Total chiffre d'affaires net",all(['CA']),'tot')],
    EXT:()=>[cum('d_ext',"Charges d'exploitation",all(['EXT']),'tot'),{id:'d_fix',t:'fix'},blank(1)],
    IMP:()=>[blank(.5)], PERS:()=>[cum('d_pers','Total charges de personnel (y.c. dirigeant & fees)',all(['PERS']),'tot'),blank(1)],
    GEST:()=>[blank(.5)], CESS_C:()=>[blank(.5)], EXC_C:()=>[blank(1)]};
  const blk=k=>{ (byCat[k]||[]).forEach(c=>L.push({id:'R'+c,t:'rub',c})); if(AFTER[k]) L.push(...AFTER[k]()); };
  L.push({id:'d_hp',t:'ttl',l:'PRODUITS'}); PROD.forEach(blk); L.push(cum('d_prod','Total produits',all(PROD),'tot'),blank(1));
  L.push({id:'d_hc',t:'ttl',l:"CHARGES D'EXPLOITATION"}); CHG.forEach(blk); L.push(blank(1));
  L.push({id:'d_rai',t:'cum',l:'Résultat avant impôt',st:'res',comp:all(PROD).map(c=>['r:'+c,1]).concat(all(CHG).map(c=>['r:'+c,-1]))});
  (byCat[CAT_FIX]||[]).forEach(c=>L.push({id:'R'+c,t:'rub',c}));
  L.push(cum('d_rnet','Résultat net',all([CAT_FIX]),'res',-1,[['k:d_rai',1]]));
  return L; }
/* Insère une rubrique absente d'une structure personnalisée : après la dernière rubrique de la même catégorie, sinon avant le premier résultat */
function layInsertRub(layout,rubList,c,cats){ const cat=(rubList.find(r=>r.c===c)||{}).cat; let at=-1;
  const catAt=k=>{ let a=-1; layout.forEach((x,i)=>{ if(x.t==='rub'){ const r=rubList.find(y=>y.c===x.c); if(r&&r.c!==c&&r.cat===k) a=i; } }); return a; };
  at=catAt(cat);
  if(at<0&&cats){ const o=cats.filter(k=>CAT_CH[k]===CAT_CH[cat]), i=o.indexOf(cat); // catégorie vide : après la catégorie précédente de même nature, sinon avant la suivante
    for(let j=i-1;j>=0&&at<0;j--) at=catAt(o[j]);
    if(at<0) for(let j=i+1;j<o.length&&at<0;j++){ const f=layout.findIndex(x=>x.t==='rub'&&(rubList.find(y=>y.c===x.c)||{}).cat===o[j]); if(f>=0) at=f-1; } }
  if(at<0){ at=layout.findIndex(x=>x.t==='cum'&&x.st==='res')-1; if(at<-1) at=layout.length-1; }
  layout.splice(at+1,0,{id:lid(),t:'rub',c}); }
function normLayout(a,rub,cats){
  if(!Array.isArray(a)) return null; const rs=new Set(rub.map(r=>r.c)), ids=new Set(), seenR=new Set(), L=[];
  a.slice(0,600).forEach(x=>{ if(!x||typeof x!=='object'||!LAY_T.includes(x.t)) return;
    let id=String(x.id??''); if(!/^[A-Za-z0-9_\-]{1,40}$/.test(id)||ids.has(id)) id=lid(); ids.add(id);
    const lbl=v=>String(v??'').replace(/[\u0000-\u001F]/g,' ').trim().slice(0,200);
    if(x.t==='rub'){ const c=String(x.c??''); if(!rs.has(c)||seenR.has(c)) return; seenR.add(c); L.push({id,t:'rub',c}); }
    else if(x.t==='cum') L.push({id,t:'cum',l:lbl(x.l)||'Cumul',st:(x.st==='res'||x.hl===true)?'res':'tot',comp:Array.isArray(x.comp)?x.comp.filter(y=>Array.isArray(y)&&typeof y[0]==='string').slice(0,300).map(y=>[y[0],+y[1]<0?-1:1]):[]});
    else if(x.t==='ttl') L.push({id,t:'ttl',l:lbl(x.l)});
    else if(x.t==='blank') L.push({id,t:'blank',sz:+x.sz===0.5?0.5:1});
    else if(!L.some(y=>y.t==='fix')) L.push({id,t:'fix'}); });
  rub.forEach(r=>{ if(!seenR.has(r.c)) layInsertRub(L,rub,r.c,cats); }); // toute rubrique figure dans la structure
  const cum=new Set(L.filter(x=>x.t==='cum').map(x=>x.id));
  L.forEach(x=>{ if(x.t!=='cum') return; const s=new Set(); x.comp=x.comp.filter(([k])=>{ if(s.has(k)) return false; s.add(k); return k.startsWith('r:')?rs.has(k.slice(2)):(k.startsWith('k:')&&cum.has(k.slice(2))&&k.slice(2)!==x.id); }); });
  return L; }
function defaultPlan(){return {cats:normCats(),rub:Array.from({length:45},(_,i)=>({c:String(i+1),l:RUB_DEF[i+1],cat:rubDefCat(i+1)})),bil:BIL_DEF.map(([c,l,t])=>({c,l,t})),rules:RULES_DEF.map(r=>r.slice()),layout:null};}
function normalizePlan(p){
  if(!p||!Array.isArray(p.rub)||!Array.isArray(p.bil)||!Array.isArray(p.rules)) return null;
  const def=defaultPlan(), seen=new Set(), rub=[];
  p.rub.forEach(r=>{ if(!r) return; const c=String(r.c??'').trim(); if(!/^\d+$/.test(c)||seen.has(c)) return; seen.add(c); rub.push({c,l:String(r.l??'').trim()||('Rubrique '+c),cat:CAT_LBL[r.cat]?r.cat:'EXT'}); });
  ['32','33','34'].forEach(c=>{ const x=rub.find(r=>r.c===c); if(x) x.cat='PERS'; else rub.push(def.rub.find(r=>r.c===c)); });
  const bs=new Set(), bil=[];
  p.bil.forEach(b=>{ if(!b) return; const c=String(b.c??'').trim(); if(!c||/^\d+$/.test(c)||c in SPECIAL||bs.has(c)) return; bs.add(c); bil.push({c,l:String(b.l??'').trim().replace(/^Bilan – /,'')||c,t:BTYPES[b.t]?b.t:'DIV'}); });
  const ps=new Set(), rules=[];
  p.rules.forEach(x=>{ if(!Array.isArray(x)) return; const px=String(x[0]??'').trim(), c=String(x[1]??'').trim(); if(!/^\d+$/.test(px)||!c||NOMAP.has(c)||ps.has(px)) return; ps.add(px); rules.push([px,c]); });
  return {cats:normCats(p.cats),rub,bil,rules,layout:normLayout(p.layout,rub,normCats(p.cats))};
}
/* Index du paramétrage du dossier courant (recalculé après chaque modification) */
let PL=null;
const CATC=new Map(); // imputations des comptes mémorisées jusqu'à la prochaine modification (invalidate)
function pl(){ if(PL) return PL; const p=D.plan; if(!Array.isArray(p.cats)||p.cats.length!==CATS.length) p.cats=normCats(p.cats); const rub={}, byCat={}, bil={}; CATS.forEach(c=>byCat[c[0]]=[]);
  p.rub.forEach(r=>{rub[r.c]=r; byCat[r.cat].push(r.c);}); p.bil.forEach(b=>bil[b.c]=b);
  const rules=p.rules.filter(([px,c])=>rub[c]||bil[c]||c in SPECIAL).sort((a,b)=>b[0].length-a[0].length);
  const cats=p.cats.map(k=>CATS.find(c=>c[0]===k)); // catégories dans l'ordre paramétré [code, libellé, sens]
  const layout=Array.isArray(p.layout)?p.layout:defaultLayout(byCat,cats), lay={}; layout.forEach(x=>lay[x.id]=x);
  return PL={rub,byCat,bil,rules,cats,layout,lay,coefs:{}}; }
/* Coefficients effectifs (cumuls imbriqués développés) des rubriques d'un cumul, en valeur naturelle */
function cumCoefs(id){ const P=pl(); if(P.coefs[id]) return P.coefs[id]; const co={};
  const go=(ref,m,busy)=>{ if(ref.startsWith('r:')){ const c=ref.slice(2); if(P.rub[c]) co[c]=(co[c]||0)+m; return; }
    const k=ref.slice(2), x=P.lay[k]; if(!x||x.t!=='cum'||busy.has(k)) return; busy.add(k); (x.comp||[]).forEach(([r,s])=>go(r,m*s,busy)); busy.delete(k); };
  go('k:'+id,1,new Set()); return P.coefs[id]=co; }
const natSign=c=>{ const r=pl().rub[c]; return r&&CAT_CH[r.cat]?-1:1; }; // valeur naturelle : produits et charges positifs
/* Lignes du compte de résultat dans l'ordre de la structure : r (rubrique), tot / res (cumul), h (titre), sp (espace), fix */
function crStructure(){ const P=pl();
  return P.layout.map(x=>{
    if(x.t==='rub') return P.rub[x.c]?{t:'r',c:x.c,ch:CAT_CH[P.rub[x.c].cat]?1:0}:null;
    if(x.t==='cum'){ const co=cumCoefs(x.id); let f=0; for(const c in co) f+=co[c]*natSign(c); return {t:x.st==='res'?'res':'tot',l:x.l,co,ch:f<0?1:0}; }
    if(x.t==='ttl') return {t:'h',l:x.l};
    if(x.t==='blank') return {t:'sp',sz:x.sz};
    return {t:'fix'}; }).filter(Boolean); }
/* Valeur d'une ligne du compte de résultat pour un exercice calculé (valeur naturelle pour rubriques et cumuls) */
function crVal(c,row){ if(row.t==='r') return natSign(row.c)*(c.v[row.c]||0); let v=0; for(const k in row.co) v+=row.co[k]*natSign(k)*(c.v[k]||0); return v; }
const RUBL=c=>(pl().rub[c]||{}).l||'';
const isCA=c=>{const r=pl().rub[c]; return !!r&&r.cat==='CA';};
const commL=()=>RUBL('19')||'Commissions agents commerciaux';
function validCat(c){const P=pl(); return !!(P.rub[c]||P.bil[c]||c in SPECIAL);}
function catLabel(c){ const P=pl(); if(P.bil[c]) return 'Bilan – '+P.bil[c].l; if(c in SPECIAL) return SPECIAL[c]; return P.rub[c]? c+' – '+P.rub[c].l : c; }
const SLOTS = ['N','N1','N2']; const SLOTLBL = {N:'N',N1:'N-1',N2:'N-2'};
const SLIDES = [
 ['cover','Couverture'],['kpi','Votre société en quelques chiffres'],['bilan','Bilan N / N-1'],['ca','Chiffre d\'affaires global'],['camois','Chiffre d\'affaires mensuel'],['treso','Trésorerie quotidienne'],
 ['sig','Ratios d\'activité (SIG N / N-1)'],['fonct','Charges de fonctionnement'],['ext','Charges externes (détail)'],['perso','Charges de personnel'],['exploit','Charges d\'exploitation'],['caf','Capacité d\'autofinancement'],
 ['trend','Évolution pluriannuelle (N-2 → N)'],
 ['suspens','Points en suspens'],['remarques','Remarques et améliorations'],['nouveautes','Nouveautés'],['projets','Projets']];
/* Ratios libres : opérations, types d'opérandes, formats et graphiques des tuiles */
const TOPS={'+':'Plus','-':'Moins','*':'Multiplier','/':'Diviser'}, TOPS_S={'+':'+','-':'−','*':'×','/':'÷'};
const TTYPES={r:'Rubrique',k:'Cumul',sum:'Somme',a:'Compte',i:'Indicateur',c:'Constante'};
const TFMT={pct:'Pourcentage (%)',eur:'Montant (€)',dec:'Coefficient (2 décimales)',days:'Nombre de jours'};
const TCHART={auto:'Automatique',years:'Comparaison des exercices',comp:'Composantes du calcul par exercice',weights:"Poids relatifs des composantes d'une somme",none:'Aucun graphique'};
const TILE_MAX=60, TERM_MAX=20;
/* ======================= ÉTAT & PERSISTANCE ======================= */
/* Sections du graphique de bilan (couleurs personnalisables par dossier : donnée client) */
const BCOL_DEF={immo:'#4A5568',stock:'#6D7482',clients:'#929395',autresCre:'#BEC0C2',treso:'#969AA1',glA:'#DDDEE0',seqA:'#E4E5E6',cp:'#4A5568',prov:'#5C6575',emp:'#6D7482',cca:'#848991',four:'#929395',autresDet:'#BEC0C2',glP:'#DDDEE0',seqP:'#E4E5E6'};
const BCOL_LBL={immo:'Immobilisations',stock:'Stocks',clients:'Créances clients',autresCre:'Autres créances',treso:'Trésorerie',glA:'Gestion locative (actif)',seqA:'Séquestres (actif)',cp:'Capitaux propres',prov:'Provisions',emp:'Dettes financières',cca:'Comptes courants',four:'Dettes fournisseurs',autresDet:'Autres dettes',glP:'Gestion locative (passif)',seqP:'Séquestres (passif)'};
const BCOL_A=['immo','stock','clients','autresCre','treso','glA','seqA'], BCOL_P=['cp','prov','emp','cca','four','autresDet','glP','seqP'];
const K_DATA='bi_autdos_data_v1', K_IDX='bi_autdos_index_v1', K_DOS='bi_autdos_dos_';
function blankData(){return {company:{name:'',forme:'',activite:'',adresse:'',cpville:'',franchise:'',creation:'',premiereCloture:'',presentateur:'',dateEntretien:'',suspens:'',remarques:'',nouveautes:'',projets:'',logo:''},
  dirEx:{}, exercises:[], overrides:{}, accepted:{},
  options:{suggest:true,slides:Object.fromEntries(SLIDES.map(s=>[s[0],true])),slideOrder:null,varCh:{19:true,20:true},tvaFour:20}, comments:{}, plan:defaultPlan(), bcol:{}, tiles:[]};}
function normalize(x){ const d=Object.assign(blankData(),x||{}); const b=blankData();
  d.options=Object.assign(b.options,d.options||{}); d.options.slides=Object.assign(b.options.slides,d.options.slides||{});
  d.company=Object.assign(b.company,d.company||{});
  // Rémunération du dirigeant rattachée à la date de clôture de l'exercice (et non plus au rang N / N-1 / N-2) ; reprise des anciennes saisies par rang
  if(!x||!x.dirEx||typeof x.dirEx!=='object'){ d.dirEx={}; const old=d.dir||{}; (d.exercises||[]).forEach(e=>{const o=e.slot&&old[e.slot]; if(e.end&&o&&((+o.rem||0)||(+o.ch||0))) d.dirEx[e.end]={rem:+o.rem||0,ch:+o.ch||0};}); }
  delete d.dir;
  d.plan=normalizePlan(d.plan)||defaultPlan(); delete d.options.population; delete d.options.tranche; delete d.options.slot; delete d.options.cntJx;
  // contrôle des exercices et du logo client issus d'un fichier importé (dates AAAAMMJJ, balance sous forme d'objet, image en data URL)
  d.exercises=(Array.isArray(d.exercises)?d.exercises:[]).filter(e=>e&&typeof e==='object'&&/^\d{8}$/.test(e.start)&&/^\d{8}$/.test(e.end)&&e.acc&&typeof e.acc==='object'&&!Array.isArray(e.acc));
  d.exercises.forEach(e=>{delete e.cnt706; delete e.ecrNum; e.id=String(e.id??newId()).replace(/[^\w.\-]/g,'').slice(0,60)||newId(); e.file=String(e.file??''); if(!SLOTS.includes(e.slot)) e.slot=null; if(!e.monthly||typeof e.monthly!=='object') e.monthly={};});
  if(typeof d.company.logo!=='string'||(d.company.logo&&!/^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/]+=*$/.test(d.company.logo))) d.company.logo='';
  const bc0=(x&&x.bcol&&typeof x.bcol==='object')?x.bcol:{}; d.bcol={}; for(const k in BCOL_DEF){const v=bc0[k]; if(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)) d.bcol[k]=v.toLowerCase();}
  d.tiles=normTiles(x&&x.tiles);
  const so=d.options.slideOrder; d.options.slideOrder=Array.isArray(so)?[...new Set(so.filter(v=>typeof v==='string'&&v.length<=40))].slice(0,200):null;
  return d; }
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let IDX=null; try{IDX=JSON.parse(localStorage.getItem(K_IDX)||'null');}catch(e){}
if(!IDX||!Array.isArray(IDX.list)||!IDX.list.length){ // création / migration de l'ancien dossier unique
  const id=newId(); let old=null; try{old=localStorage.getItem(K_DATA);}catch(e){}
  const d=normalize(old?JSON.parse(old):null); IDX={cur:id,list:[{id,name:d.company.name||''}]};
  try{localStorage.setItem(K_DOS+id,JSON.stringify(d)); localStorage.setItem(K_IDX,JSON.stringify(IDX)); if(old) localStorage.removeItem(K_DATA);}catch(e){}
}
if(!IDX.list.some(x=>x.id===IDX.cur)) IDX.cur=IDX.list[0].id;
function loadDos(id){ let d=null; try{d=JSON.parse(localStorage.getItem(K_DOS+id)||'null');}catch(e){} return normalize(d); }
let D = loadDos(IDX.cur);
/* Couleurs du bilan : seules les couleurs personnalisées du dossier (D.bcol) sont conservées ; elles priment sur la palette de l'onglet Style.
   Les sections non personnalisées suivent la palette (déclinaison de la couleur principale de la restitution). */
function bcPal(k){ return recolor(BCOL_DEF[k],ST_DEF.s_pri,ST.s_pri); }
function bc(k){ return (D.bcol||{})[k]||bcPal(k); }
function hexRgb(h){const m=/^#?([0-9a-f]{6})$/i.exec(h||''); if(!m) return null; const n=parseInt(m[1],16); return [n>>16&255,n>>8&255,n&255];}
function inkOn(h){const c=hexRgb(h); if(!c) return '#fff'; const L=c.map(x=>{x/=255; return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4);}); const y=0.2126*L[0]+0.7152*L[1]+0.0722*L[2]; return y>0.45?'#1A171B':'#fff';}
function saveIdx(){try{localStorage.setItem(K_IDX,JSON.stringify(IDX));}catch(e){}}
function save(){const it=IDX.list.find(x=>x.id===IDX.cur); if(it&&it.name!==(D.company.name||'')){it.name=D.company.name||''; saveIdx(); renderDosSel();}
  try{localStorage.setItem(K_DOS+IDX.cur,JSON.stringify(D));}catch(e){alert("Sauvegarde impossible dans le navigateur ("+e.message+"). Exportez le dossier (.json) et supprimez les dossiers inutilisés pour libérer de l'espace.");}}

/* ======================= OUTILS ======================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf0=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0});
const eur=v=>(v==null||isNaN(v))?'–':nf0.format(Math.round(v)||0)+' €';
const keur=v=>(v==null||isNaN(v))?'–':(Math.round(v/100)/10).toLocaleString('fr-FR',{minimumFractionDigits:1})+' k€';
const pct=(v,d=1)=>(v==null||!isFinite(v))?'–':((Math.abs(v)<0.5*Math.pow(10,-d-2))?0:v*100).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d})+' %';
const pts=v=>(v==null||!isFinite(v))?'–':(Math.abs(v)<0.0005?'0,0 pt':(v>0?'+':'')+(v*100).toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})+' pt');
const sgn=v=>(v>0?'+':'')+eur(v);
const div=(a,b)=>b?a/b:null;
const fmtDate=s=>s?esc(s.slice(6,8)+'/'+s.slice(4,6)+'/'+s.slice(0,4)):'';
const isoToFr=s=>s?s.split('-').reverse().join('/'):'';

/* ======================= MAPPING ======================= */
function suggest(num,lib){
  const l=(lib||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const ok=c=>pl().rub[c]?c:null; // suggestion uniquement si la rubrique existe dans le paramétrage
  if(num.startsWith('622')){
    if(/agent|commerciaux|mandataire|negociat|retroc/.test(l)) return ok('19');
    if(/apport/.test(l)) return ok('20');
    if(/fee|management|holding|redevance de gestion/.test(l)) return ok('35');
    if(/honor|avocat|expert|comptab|juridi|conseil|notaire|huissier|commissaire/.test(l)) return ok('22');
    if(/commission|courtage/.test(l)) return ok('19');
    return null;
  }
  return null;
}
function autoCat(num,lib){
  if(!/^[1-7]/.test(num)) return {cat:'EXCLU',st:'auto'};
  for(const [p,c] of pl().rules){ if(num.startsWith(p)){
      if(c==='MANUEL' && D.options.suggest){const s=suggest(num,lib); if(s) return {cat:s,st:D.accepted[num]?'auto':'sug'};}
      return {cat:c,st:c==='MANUEL'?'man':'auto'};}}
  return {cat:'MANUEL',st:'man'};
}
function catOf(num,lib){ const k=num+'\u0001'+(lib||''); let r=CATC.get(k); if(!r){ const o=D.overrides[num]; r=(o&&validCat(o))?{cat:o,st:'force'}:autoCat(num,lib); CATC.set(k,r); } return r; }

/* ======================= FEC ======================= */
function decode(buf){ try{return new TextDecoder('utf-8',{fatal:true}).decode(buf);}catch(e){return new TextDecoder('windows-1252').decode(buf);} }
function parseNum(s){ if(s==null) return 0; s=String(s).trim().replace(/\s| /g,''); if(!s) return 0; if(s.includes(',')&&s.includes('.')) s=s.replace(/\./g,''); s=s.replace(',','.'); const v=parseFloat(s); return isNaN(v)?0:v; }
function dayNum(d){return Math.round(Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8))/86400000);}
function parseFEC(text,fileName){
  text=text.replace(/^﻿/,'');
  const lines=text.split(/\r?\n/); let h=lines[0]||'';
  const sep=[ '\t','|',';'].map(s=>[s,h.split(s).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const H=h.split(sep).map(x=>x.trim().toLowerCase().replace(/"/g,''));
  const ix=n=>H.indexOf(n.toLowerCase());
  const iNum=ix('CompteNum'),iLib=ix('CompteLib'),iDate=ix('EcritureDate'),iD=ix('Debit'),iC=ix('Credit'),iM=ix('Montant'),iS=ix('Sens'),iJ=ix('JournalCode'),iE=ix('EcritureNum');
  if(iNum<0||iDate<0||((iD<0||iC<0)&&(iM<0||iS<0))) throw new Error("En-tête FEC non reconnu (colonnes CompteNum, EcritureDate, Debit/Credit ou Montant/Sens attendues).");
  const acc={},monthly={}; let dmin='99999999',dmax='00000000',n=0,td=0,tc=0;
  const rows=[], trows=[];
  for(let k=1;k<lines.length;k++){
    const L=lines[k]; if(!L.trim()) continue; const f=L.split(sep).map(x=>x.replace(/^"|"$/g,''));
    const num=(f[iNum]||'').trim(); if(!num) continue;
    let d,c; if(iD>=0&&iC>=0){d=parseNum(f[iD]);c=parseNum(f[iC]);} else {const m=parseNum(f[iM]);const s=(f[iS]||'').trim().toUpperCase(); if(s==='D'||s==='+1'||s==='1'){d=m;c=0;}else{d=0;c=m;}}
    const dt=(f[iDate]||'').trim().replace(/-/g,'').slice(0,8);
    if(/^\d{8}$/.test(dt)){ if(dt<dmin)dmin=dt; if(dt>dmax)dmax=dt; }
    const a=acc[num]||(acc[num]={l:(f[iLib]||'').trim(),d:0,c:0}); a.d+=d; a.c+=c; if(!a.l&&f[iLib]) a.l=f[iLib].trim();
    if(num[0]==='7'||num[0]==='6') rows.push([num,dt,d-c]);
    else if(num[0]==='5') trows.push([num,dt,d-c]);
    n++; td+=d; tc+=c;
  }
  if(!n) throw new Error("Aucune écriture lue.");
  const y0=+dmin.slice(0,4), m0=+dmin.slice(4,6);
  const daily={}; const t0=dayNum(dmin);
  for(const [num,dt,s] of trows){ if(!/^\d{8}$/.test(dt)) continue; const k=dayNum(dt)-t0; const o=daily[num]||(daily[num]={}); o[k]=Math.round(((o[k]||0)+s)*100)/100; }
  for(const [num,dt,s] of rows){ if(!/^\d{8}$/.test(dt)) continue; let i=(+dt.slice(0,4)-y0)*12+(+dt.slice(4,6)-m0); i=Math.max(0,Math.min(23,i)); (monthly[num]||(monthly[num]=new Array(24).fill(0)))[i]+=s; }
  for(const k in acc){acc[k].d=Math.round(acc[k].d*100)/100;acc[k].c=Math.round(acc[k].c*100)/100;}
  for(const k in monthly){ const m=monthly[k].map(x=>Math.round(x*100)/100); if(m.every(x=>!x)) delete monthly[k]; else monthly[k]=m; }
  return {id:Date.now()+'_'+Math.random().toString(36).slice(2,7),file:fileName,start:dmin,end:dmax,n,td:Math.round(td*100)/100,tc:Math.round(tc*100)/100,acc,monthly,daily,slot:null};
}
function reassignSlots(){
  const ex=[...D.exercises].sort((a,b)=>b.end.localeCompare(a.end));
  const used=new Set(ex.filter(e=>e.manualSlot).map(e=>e.slot));
  let free=SLOTS.filter(s=>!used.has(s));
  ex.forEach(e=>{ if(!e.manualSlot){ e.slot=free.shift()||null; } });
}
function exOf(slot){ return D.exercises.find(e=>e.slot===slot)||null; }
function yearLbl(slot){ const e=exOf(slot); return e? e.end.slice(0,4) : SLOTLBL[slot]; } // date contrôlée à l'import (AAAAMMJJ)

/* ======================= CALCULS ======================= */
const cache=new Map();
function invalidate(){cache.clear(); CATC.clear(); PL=null;}
function compute(slot){
  if(cache.has(slot)) return cache.get(slot);
  const e=exOf(slot); if(!e){cache.set(slot,null);return null;}
  const P=pl(); const v={}; D.plan.rub.forEach(r=>v[r.c]=0);
  const accRows={}; let manuel=0, manuelN=0, resBal=0, resultBil=0;
  for(const num in e.acc){
    const a=e.acc[num]; const s=a.d-a.c; if(Math.abs(s)<0.005) continue;
    const {cat}=catOf(num,a.l);
    if(/^[67]/.test(num)) resBal+=-s;
    (accRows[cat]||(accRows[cat]=[])).push({num,l:a.l,s});
    if(P.bil[cat]){}
    else if(cat==='EXCLU'){}
    else if(cat==='MANUEL'){ manuel+=-s; manuelN++; resultBil+=-s; }
    else { v[cat]=(v[cat]||0)-s; resultBil+=-s; }
  }
  // Retraitement du dirigeant : montants saisis en 2. Import FEC pour l'exercice (date de clôture), soustraits des frais de personnel
  const dr=D.dirEx[e.end]||{rem:0,ch:0}; const rem=+dr.rem||0, ch=+dr.ch||0;
  v['32']=(v['32']||0)+rem+ch; v['33']=-rem; v['34']=-ch;
  const g=c=>v[c]||0;
  const k=Object.fromEntries(CATS.map(([c])=>[c,(P.byCat[c]||[]).reduce((t,x)=>t+g(x),0)]));
  const ca=k.CA; // CA net : rubriques de la catégorie « Chiffre d'affaires »
  const r={ca};
  r.pers=-k.PERS; r.dir=-(g('33')+g('34')+g('35')); r.comm=-g('19');
  r.achats=-(k.ACH+k.EXT-(P.rub['19']&&P.rub['19'].cat==='EXT'?g('19'):0)); r.impots=-k.IMP; r.is=-k.IS; r.dot=-k.DOT; r.redev=-g('36');
  r.rex=ca+k.AP+k.ACH+k.EXT+k.IMP+k.PERS+k.GEST+k.DOT; r.rnet=CATS.reduce((t,[c])=>t+k[c],0); r.caf=r.rnet-(k.CESS_P+k.CESS_C)-k.DOT;
  const sig={ca, autresProd:k.AP, ach:-k.ACH, fonct:-k.EXT, impots:r.impots, pers:r.pers, gestion:-k.GEST, dot:r.dot, rex:r.rex,
    rfin:k.FIN_P+k.FIN_C, rexc:k.CESS_P+k.EXC_P+k.CESS_C+k.EXC_C, is:r.is, rnet:r.rnet};
  sig.rcour=sig.rex+sig.rfin; sig.chExpl=sig.ach+sig.fonct+sig.impots+sig.pers+sig.gestion+sig.dot;
  // Bilan (classement compte par compte selon le traitement du poste, détail conservé pour l'onglet Bilan comparé)
  const B={immo:0,stock:0,clients:0,autresCre:0,treso:0,glA:0,seqA:0,cp:0,prov:0,emp:0,cca:0,four:0,autresDet:0,glP:0,seqP:0,tresoNette:0,empOnly:0}; const Bd={};
  const add=(key,o,val)=>{B[key]+=val; (Bd[key]||(Bd[key]=[])).push({num:o.num,l:o.l,v:val});};
  for(const b of D.plan.bil){ (accRows[b.c]||[]).forEach(o=>{const s=o.s, pos=s>0;
    switch(b.t){
      case 'IMMO': add('immo',o,s); break;
      case 'STOCK': add('stock',o,s); break;
      case 'CP': add('cp',o,-s); break;
      case 'PROV': add('prov',o,-s); break;
      case 'EMP': add('emp',o,-s); B.empOnly+=-s; break;
      case 'CLI': pos?add('clients',o,s):add('autresDet',o,-s); break;
      case 'FOUR': pos?add('autresCre',o,s):add('four',o,-s); break;
      case 'ASSO': pos?add('autresCre',o,s):add('cca',o,-s); break;
      case 'TRESO': pos?add('treso',o,s):add('emp',o,-s); B.tresoNette+=s; break;
      case 'GESTLOC': pos?add('glA',o,s):add('glP',o,-s); break;
      case 'SEQ': pos?add('seqA',o,s):add('seqP',o,-s); break;
      default: pos?add('autresCre',o,s):add('autresDet',o,-s);
    }});}
  B.resultat=resultBil; B.cp+=resultBil; (Bd.cp||(Bd.cp=[])).push({num:'',l:"Résultat de l'exercice (comptes de gestion)",v:resultBil});
  B.actif=B.immo+B.stock+B.clients+B.autresCre+B.treso+B.glA+B.seqA;
  B.passif=B.cp+B.prov+B.emp+B.cca+B.four+B.autresDet+B.glP+B.seqP;
  const res={slot,e,v,k,r,sig,B,Bd,accRows,manuel,manuelN,resBal,ecart:resBal-r.rnet-manuel};
  cache.set(slot,res); return res;
}
/* Charges variables / fixes et point mort (coches « charge variable » du compte de résultat) */
const pmCodes=()=>{const P=pl(); return ['ACH','EXT','IMP','PERS','GEST','DOT','FIN_C'].flatMap(c=>P.byCat[c]||[]);}; // charges courantes
const varCodes=()=>pl().byCat.EXT||[]; // charges de fonctionnement (ligne « charges fixes », diapositive « Charges externes »)
const vcCodes=()=>[...(pl().byCat.ACH||[]),...varCodes()]; // coche « charge variable » (point mort) : achats et charges de fonctionnement
function isVar(code){const o=D.options.varCh||{}; const r=pl().rub[code]; return !!(r&&(r.cat==='EXT'||r.cat==='ACH')&&o[code]);}
function pmOf(c){ if(!c) return null; let cv=0,cf=0; pmCodes().forEach(k=>{const x=-(c.v[k]||0); if(isVar(k)) cv+=x; else cf+=x;});
  const ca=c.r.ca, ap=c.k.AP+c.k.FIN_P; const mcv=ca-cv, t=div(mcv,ca), cfn=cf-ap;
  let pm=null; if(t!=null&&t>0) pm=Math.max(0,cfn/t);
  const len=dayNum(c.e.end)-dayNum(c.e.start)+1; const j=(pm!=null&&ca>0)?pm/ca*len:null;
  return {cv,cf,ap,mcv,t,cfn,pm,j,len,ca,poids:div(cf,cv+cf),poidsCA:div(cf,ca),marge:pm!=null?ca-pm:null};}
/* ======================= SVG CHARTS ======================= */
function svgBars(items,{w=520,h=300,fmt=keur,pad=34}={}){
  const max=Math.max(1,...items.map(i=>Math.abs(i.v||0)));
  const bw=Math.min(90,(w-pad*2)/items.length*0.55), gap=(w-pad*2)/items.length;
  let s=`<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" font-family="Segoe UI,Arial">`;
  const base=h-28;
  items.forEach((it,i)=>{const bh=(Math.abs(it.v||0)/max)*(base-30); const x=pad+gap*i+(gap-bw)/2;
    s+=`<rect x="${x}" y="${base-bh}" width="${bw}" height="${bh}" rx="3" fill="${it.c}"${it.s?` stroke="${it.s}" stroke-width="1.5"`:''}/>`;
    s+=`<text x="${x+bw/2}" y="${base-bh-7}" text-anchor="middle" font-size="12" fill="#929395">${esc(fmt(it.v))}</text>`;
    s+=`<text x="${x+bw/2}" y="${h-10}" text-anchor="middle" font-size="12" fill="#929395">${esc(it.l)}</text>`;});
  s+=`<line x1="${pad/2}" y1="${base}" x2="${w-pad/2}" y2="${base}" stroke="#444" stroke-width="1"/></svg>`; return s;
}
function svgSmooth(series,{w=1100,h=360,xMax=365,xTicks=[],fmt=keur}={}){
  const pad={l:70,r:20,t:30,b:34}; const all=series.flatMap(se=>se.pts.map(p=>p[1])); if(!all.length) return '';
  let lo=Math.min(0,...all), hi=Math.max(0,...all); if(hi===lo) hi=lo+1; const span=hi-lo; lo-=span*0.05; hi+=span*0.05;
  const X=x=>pad.l+x/xMax*(w-pad.l-pad.r), Y=y=>pad.t+(hi-y)/(hi-lo)*(h-pad.t-pad.b);
  let s=`<svg viewBox="0 0 ${w} ${h}" width="100%" preserveAspectRatio="xMidYMid meet" font-family="Segoe UI,Arial">`;
  for(let g=0;g<=5;g++){const v=lo+(hi-lo)*g/5; s+=`<line x1="${pad.l}" x2="${w-pad.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E9EAEA"/><text x="${pad.l-8}" y="${Y(v)+4}" font-size="11" text-anchor="end" fill="#909192">${esc(fmt(v))}</text>`;}
  if(lo<0&&hi>0) s+=`<line x1="${pad.l}" x2="${w-pad.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#1A171B" stroke-width="1"/>`;
  xTicks.forEach(([x,l])=>{s+=`<line x1="${X(x)}" x2="${X(x)}" y1="${pad.t}" y2="${h-pad.b}" stroke="#F1F2F2"/><text x="${X(x)+4}" y="${h-pad.b+18}" font-size="11" fill="#909192">${esc(l)}</text>`;});
  [...series].reverse().forEach(se=>{ const P=se.pts.map(([x,y])=>[X(x),Y(y)]); const n=P.length; if(n<2) return;
    // Interpolation cubique monotone (Fritsch-Carlson) : courbe lissée sans dépassement des valeurs réelles
    const dl=[],m=new Array(n).fill(0); for(let i=0;i<n-1;i++) dl.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]||1));
    m[0]=dl[0]; m[n-1]=dl[n-2]; for(let i=1;i<n-1;i++) m[i]=dl[i-1]*dl[i]<=0?0:(dl[i-1]+dl[i])/2;
    for(let i=0;i<n-1;i++){ if(dl[i]===0){m[i]=0;m[i+1]=0;continue;} const a=m[i]/dl[i], b=m[i+1]/dl[i], t=a*a+b*b; if(t>9){const k=3/Math.sqrt(t); m[i]=k*a*dl[i]; m[i+1]=k*b*dl[i];} }
    let d=`M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
    for(let i=0;i<n-1;i++){const hx=(P[i+1][0]-P[i][0])/3; d+=` C${(P[i][0]+hx).toFixed(1)},${(P[i][1]+m[i]*hx).toFixed(1)} ${(P[i+1][0]-hx).toFixed(1)},${(P[i+1][1]-m[i+1]*hx).toFixed(1)} ${P[i+1][0].toFixed(1)},${P[i+1][1].toFixed(1)}`;}
    s+=`<path d="${d}" fill="none" stroke="${se.c}" stroke-width="${se.wd||2.2}"${se.dash?` stroke-dasharray="${se.dash}"`:''} stroke-linejoin="round" stroke-linecap="round"/>`;});
  let lx=pad.l; series.forEach(se=>{s+=`<rect x="${lx}" y="6" width="22" height="4" rx="2" fill="${se.c}"/><text x="${lx+28}" y="12" font-size="12" fill="#1A171B">${esc(se.n)}</text>`; lx+=140;});
  return s+`</svg>`;
}
function tresoDaily(slot){
  const e=exOf(slot); if(!e) return null; if(!e.daily) return {missing:true};
  const len=dayNum(e.end)-dayNum(e.start); const mv=new Array(len+1).fill(0); let accs=0;
  for(const num in e.daily){ const a=e.acc[num]; {const b=pl().bil[catOf(num,a?a.l:'').cat]; if(!b||b.t!=='TRESO') continue;} accs++; for(const k in e.daily[num]){const i=+k; if(i>=0&&i<=len) mv[i]+=e.daily[num][k];} }
  let c=0; const pts=mv.map((m,i)=>{c+=m; return [i,Math.round(c*100)/100];});
  const forced=Object.keys(D.overrides).filter(n=>{const b=pl().bil[D.overrides[n]]; return b&&b.t==='TRESO'&&!/^5/.test(n)&&e.acc[n];}).length;
  return {pts,len,accs,forced};
}
function svgGrouped(labels,series,{w=1100,h=300,fmt=keur}={}){
  const all=series.flatMap(s=>s.vals); const max=Math.max(1,...all.map(Math.abs));
  const pad=40, gw=(w-pad*2)/labels.length, bw=Math.min(26,gw*0.8/series.length), base=h-30;
  let s=`<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" font-family="Segoe UI,Arial">`;
  for(let g=0;g<=4;g++){const y=base-(base-20)*g/4; s+=`<line x1="${pad}" x2="${w-10}" y1="${y}" y2="${y}" stroke="#E4E5E6"/><text x="${pad-6}" y="${y+4}" font-size="10" text-anchor="end" fill="#929395">${esc(keur(max*g/4))}</text>`;}
  labels.forEach((lb,i)=>{const x0=pad+gw*i+(gw-bw*series.length)/2;
    series.forEach((se,j)=>{const v=se.vals[i]||0; const bh=Math.abs(v)/max*(base-20); s+=`<rect x="${x0+j*bw}" y="${v>=0?base-bh:base}" width="${bw-2}" height="${bh}" rx="2" fill="${se.c}"${se.s?` stroke="${se.s}" stroke-width="1"`:''}><title>${esc(se.n+' '+lb+' : '+eur(v))}</title></rect>`;});
    s+=`<text x="${pad+gw*i+gw/2}" y="${h-12}" text-anchor="middle" font-size="11" fill="#838485">${esc(lb)}</text>`;});
  let lx=pad; series.forEach(se=>{s+=`<rect x="${lx}" y="2" width="12" height="12" fill="${se.c}" rx="2"/><text x="${lx+16}" y="12" font-size="12" fill="#1A171B">${esc(se.n)}</text>`; lx+=110;});
  return s+`</svg>`;
}
/* CA mensuel : colonnes N / N-1 subdivisées par rubrique de la catégorie « Chiffre d'affaires » */
function svgStackedMonthly(labels,series,cats,{w=1100,h=300,fmt=keur}={}){
  const lgW=Math.max(150,Math.min(260,(w-200)/Math.max(1,cats.length)));
  const leg=series.length*20+4, top=leg+8, pad=56, base=h-30;
  let mx=1, mn=0; series.forEach(se=>labels.forEach((_,i)=>{let p=0,n=0; cats.forEach(c=>{const v=se.data[c][i]||0; if(v>=0)p+=v; else n+=v;}); mx=Math.max(mx,p); mn=Math.min(mn,n);}));
  const span=mx-mn, ph=base-top, y0=top+ph*mx/span, sc=ph/span;
  const gw=(w-pad-10)/labels.length, bw=Math.min(34,gw*0.82/series.length);
  let s=`<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" font-family="Segoe UI,Arial">`;
  const step=span/4; for(let g=0;g<=4;g++){const v=mn+step*g; const y=y0-v*sc; s+=`<line x1="${pad}" x2="${w-10}" y1="${y}" y2="${y}" stroke="#E4E5E6"/><text x="${pad-6}" y="${y+4}" font-size="10" text-anchor="end" fill="#929395">${esc(fmt(v))}</text>`;}
  labels.forEach((lb,i)=>{const x0=pad+gw*i+(gw-bw*series.length)/2;
    series.forEach((se,j)=>{let up=0,dn=0; const x=x0+j*bw; let tot=0;
      cats.forEach((c,k)=>{const v=se.data[c][i]||0; if(!v) return; tot+=v; const bh=Math.abs(v)*sc; let y; if(v>=0){y=y0-(up+v)*sc; up+=v;} else {y=y0-dn*sc; dn+=v;}
        s+=`<rect x="${x}" y="${y}" width="${bw-3}" height="${bh}" fill="${se.cols[k]}" stroke="#fff" stroke-width="0.6"><title>${esc(se.n+' – '+lb+' – '+RUBL(c)+' : '+eur(v))}</title></rect>`;});
      s+=`<rect x="${x}" y="${y0-up*sc}" width="${bw-3}" height="${(up-dn)*sc}" fill="none"${se.s?` stroke="${se.s}" stroke-width="1"`:''} pointer-events="none"><title>${esc(se.n+' '+lb+' : '+eur(tot))}</title></rect>`;});
    s+=`<text x="${pad+gw*i+gw/2}" y="${h-12}" text-anchor="middle" font-size="11" fill="#838485">${esc(lb)}</text>`;});
  s+=`<line x1="${pad}" x2="${w-10}" y1="${y0}" y2="${y0}" stroke="#ACADAE"/>`;
  // Légende : une ligne par exercice, une pastille par rubrique
  series.forEach((se,j)=>{const y=4+j*20; s+=`<text x="${pad}" y="${y+11}" font-size="12" font-weight="600" fill="#1A171B">${esc(se.n)}</text>`;
    let lx=pad+(series.length>2||series.some(x=>x.n.length>6)?110:60); cats.forEach((c,k)=>{s+=`<rect x="${lx}" y="${y}" width="12" height="12" rx="2" fill="${se.cols[k]}"${se.s?` stroke="${se.s}" stroke-width="0.8"`:''}/>`; if(j===0){ const l=RUBL(c), mxc=Math.floor((lgW-22)/6); s+=`<text x="${lx+16}" y="${y+10}" font-size="11" fill="#1A171B">${esc(l.length>mxc?l.slice(0,mxc-1)+'…':l)}<title>${esc(l)}</title></text>`; } lx+=lgW;});});
  return s+`</svg>`;
}
function svgDonut(parts,{size=220,th=36,center=''}={}){
  const tot=parts.reduce((t,p)=>t+Math.max(0,p.v),0)||1; let a0=-Math.PI/2; const r=size/2-4, cx=size/2, cy=size/2;
  let s=`<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" font-family="Segoe UI,Arial">`;
  parts.forEach(p=>{const a=Math.max(0,p.v)/tot*Math.PI*2; if(a<=0)return; const a1=a0+a; const large=a>Math.PI?1:0;
    if(a>=Math.PI*2-1e-6){s+=`<circle cx="${cx}" cy="${cy}" r="${r-th/2}" fill="none" stroke="${p.c}" stroke-width="${th}"/>`;}
    else s+=`<path d="M${cx+r*Math.cos(a0)},${cy+r*Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx+r*Math.cos(a1)},${cy+r*Math.sin(a1)} L${cx+(r-th)*Math.cos(a1)},${cy+(r-th)*Math.sin(a1)} A${r-th},${r-th} 0 ${large} 0 ${cx+(r-th)*Math.cos(a0)},${cy+(r-th)*Math.sin(a0)} Z" fill="${p.c}"/>`;
    a0=a1;});
  if(center) s+=`<text x="${cx}" y="${cy+6}" text-anchor="middle" font-size="18" font-weight="700" fill="${ST.s_pri}">${esc(center)}</text>`;
  return s+`</svg>`;
}
function svgBilan(B,{w=540,h=420,title=''}={}){
  const UP={immo:'IMMOBILISATIONS',stock:'STOCKS',clients:'CRÉANCES CLIENTS',autresCre:'AUTRES CRÉANCES',treso:'TRÉSORERIE',glA:'GESTION LOCATIVE',seqA:'SÉQUESTRES',cp:'CAPITAUX PROPRES',prov:'PROVISIONS',emp:'DETTES FINANCIÈRES',cca:'COMPTES COURANTS',four:'DETTES FOURNISSEURS',autresDet:'AUTRES DETTES',glP:'GESTION LOCATIVE',seqP:'SÉQUESTRES'};
  const A=BCOL_A.map(k=>[UP[k],B[k]||0,bc(k)]).filter(x=>x[1]>0.5);
  const P=BCOL_P.map(k=>[UP[k],B[k]||0,bc(k)]).filter(x=>Math.abs(x[1])>0.5);
  const tot=Math.max(B.actif,B.passif,1); const top=46, H=h-top-6, colW=80, xA=w/2-colW-1, xP=w/2+1;
  let s=`<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" font-family="Segoe UI,Arial">`;
  s+=`<text x="${xA+colW/2}" y="16" text-anchor="middle" font-size="13" fill="#929395">ACTIF</text><text x="${xA+colW/2}" y="33" text-anchor="middle" font-size="13" fill="#929395">${esc(eur(B.actif))}</text>`;
  s+=`<text x="${xP+colW/2}" y="16" text-anchor="middle" font-size="13" fill="#929395">PASSIF</text><text x="${xP+colW/2}" y="33" text-anchor="middle" font-size="13" fill="#929395">${esc(eur(B.passif))}</text>`;
  // Placement des étiquettes sans chevauchement : position idéale = milieu du segment, puis écartement minimal et filet de rappel
  const GAP=15, yMin=top+5, yMax=top+H-3;
  const col=(arr,x,side)=>{let y=top; const lab=[];
    arr.forEach(([l,v,c])=>{const hh=Math.max(0,v)/tot*H; s+=`<rect x="${x}" y="${y}" width="${colW}" height="${hh}" fill="${c}" stroke="#fff" stroke-width="1"/>`;
      const inside=hh>=16; if(inside) s+=`<text x="${x+colW/2}" y="${y+hh/2+4}" text-anchor="middle" font-size="10.5" fill="${inkOn(c)}">${esc(eur(v))}</text>`;
      lab.push({l,v,inside,cy:Math.min(yMax,Math.max(yMin,y+hh/2)),ty:0}); y+=hh;});
    lab.forEach((o,k)=>{o.ty=Math.max(o.cy,k?lab[k-1].ty+GAP:yMin);});
    for(let k=lab.length-1;k>=0;k--){ const lim=k===lab.length-1?yMax:lab[k+1].ty-GAP; if(lab[k].ty>lim) lab[k].ty=lim; }
    if(lab.length&&lab[0].ty<yMin){ lab[0].ty=yMin; for(let k=1;k<lab.length;k++) lab[k].ty=Math.max(lab[k].ty,lab[k-1].ty+GAP); }
    const x0=side<0?x:x+colW, xe=side<0?x-12:x+colW+12, xt=side<0?x-30:x+colW+30;
    lab.forEach(o=>{ const moved=Math.abs(o.ty-o.cy)>1.5;
      s+=moved?`<polyline points="${x0},${o.cy} ${xe},${o.cy} ${xt+(side<0?4:-4)},${o.ty}" fill="none" stroke="#C4C5C6" stroke-width="1"/>`:`<line x1="${x0}" y1="${o.cy}" x2="${xt+(side<0?4:-4)}" y2="${o.ty}" stroke="#DEDFE0" stroke-width="1"/>`;
      s+=`<text x="${xt}" y="${o.ty+3.5}" text-anchor="${side<0?'end':'start'}" font-size="10.5" fill="#78797B">${esc(o.l)}${o.inside?'':` <tspan font-weight="700" fill="#1A171B">${esc(eur(o.v))}</tspan>`}</text>`;});
  };
  col(A,xA,-1); col(P,xP,1);
  return s+`</svg>`;
}

/* ======================= UI : SOCIÉTÉ ======================= */
const CO_FIELDS=[['name','Dénomination sociale'],['forme','Forme juridique (SASU, SARL…)'],['activite','Activité'],['franchise','Réseau / franchise'],['adresse','Adresse'],['cpville','Code postal & ville'],['creation','Date de création','date'],['premiereCloture','Date de 1ère clôture','date'],['presentateur','Présenté par'],['dateEntretien','Date de l\'entretien','date']];
function renderCo(){
  $('#coForm').innerHTML=CO_FIELDS.map(([k,l,t])=>`<label class="f">${l}<input type="${t||'text'}" data-co="${k}" value="${esc(D.company[k])}"></label>`).join('');
  document.querySelectorAll('[data-co]').forEach(el=>{ if(el.tagName==='TEXTAREA') el.value=D.company[el.dataset.co]||'';
    el.oninput=()=>{D.company[el.dataset.co]=el.value; save(); hdr();}; el.onchange=()=>{refreshAll();};});
  renderDir();
}
function renderDir(){
  // Une ligne par FEC chargé (date de clôture) ; les montants suivent l'exercice si son rang N / N-1 / N-2 change
  const ex=[...D.exercises].sort((a,b)=>b.end.localeCompare(a.end)); const ends=new Set(ex.map(e=>e.end));
  const orph=Object.keys(D.dirEx).filter(k=>!ends.has(k)&&((+D.dirEx[k].rem||0)||(+D.dirEx[k].ch||0))).sort().reverse();
  if(!ex.length&&!orph.length){ $('#dirForm').innerHTML='<p class="muted">Chargez au moins un FEC pour saisir le retraitement.</p>'; return; }
  let h='<table class="t" style="max-width:900px"><tr><th>Exercice clos le</th><th>Rang</th><th>Rémunération du dirigeant (€)</th><th>Charges du dirigeant (€)</th><th>Total retraité</th></tr>';
  ex.forEach(e=>{const d=D.dirEx[e.end]||{}; h+=`<tr><td>${fmtDate(e.end)}</td><td>${e.slot?SLOTLBL[e.slot]:'<span class="muted">non analysé</span>'}</td>
   <td><input type="number" step="1" data-dir="${esc(e.end)}" data-k="rem" value="${d.rem||''}" style="width:150px"></td><td><input type="number" step="1" data-dir="${esc(e.end)}" data-k="ch" value="${d.ch||''}" style="width:150px"></td><td>${eur((+d.rem||0)+(+d.ch||0))}</td></tr>`;});
  orph.forEach(k=>{const d=D.dirEx[k]; h+=`<tr class="sub"><td>${fmtDate(k)}</td><td><span class="muted">FEC non chargé</span></td><td>${eur(+d.rem||0)}</td><td>${eur(+d.ch||0)}</td><td>${eur((+d.rem||0)+(+d.ch||0))} <button data-dirdel="${esc(k)}" style="padding:2px 8px;margin-left:6px">Effacer</button></td></tr>`;});
  $('#dirForm').innerHTML=h+'</table>'+(orph.length?'<p class="muted">Les montants des exercices dont le FEC n\'est plus chargé sont conservés et réappliqués si le FEC est rechargé.</p>':'');
  document.querySelectorAll('[data-dir]').forEach(el=>el.onchange=()=>{const k=el.dataset.dir; const o=D.dirEx[k]||(D.dirEx[k]={rem:0,ch:0}); o[el.dataset.k]=parseFloat(el.value)||0; save(); invalidate(); setTimeout(()=>{renderDir(); refreshAll(true);},0);}); // rendu différé : évite un re-rendu imbriqué lors de la perte de focus
  document.querySelectorAll('[data-dirdel]').forEach(el=>el.onclick=()=>{delete D.dirEx[el.dataset.dirdel]; save(); renderDir();});
}
function hdr(){ $('#hdrCo').textContent=''; const im=$('#hdrLogo'); if(D.company.logo){im.src=D.company.logo;im.hidden=false;}else{im.hidden=true;im.removeAttribute('src');}
  const pv=$('#clientLogoPrev'); if(pv) pv.innerHTML=D.company.logo?`<img src="${D.company.logo}" alt="Logo client">`:'Aucun logo'; }
function loadClientLogo(file){
  if(!file) return; if(!/^image\//.test(file.type)){alert('Format non reconnu : choisissez une image PNG, JPG ou SVG.');return;}
  const rd=new FileReader();
  rd.onload=()=>{ const url=rd.result;
    if(file.type==='image/svg+xml'){ D.company.logo=url; save(); hdr(); refreshAll(true); return; }
    const img=new Image(); img.onload=()=>{ const max=800; const k=Math.min(1,max/Math.max(img.width,img.height)); const c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height); D.company.logo=c.toDataURL(file.type==='image/jpeg'?'image/jpeg':'image/png',0.92); save(); hdr(); refreshAll(true); };
    img.onerror=()=>alert('Image illisible.'); img.src=url; };
  rd.readAsDataURL(file);
}

/* ======================= UI : FEC ======================= */
async function handleFecFiles(files){
  const msgs=[];
  for(const f of files){
    try{ const buf=await f.arrayBuffer(); const ex=parseFEC(decode(buf),f.name);
      const dup=D.exercises.find(e=>e.end===ex.end);
      if(dup){ if(!confirm(`Un exercice clos le ${fmtDate(ex.end)} existe déjà (${dup.file}). Le remplacer ?`)) continue; D.exercises=D.exercises.filter(e=>e!==dup); }
      D.exercises.push(ex); msgs.push(`<div class="ok">${esc(f.name)} : ${ex.n.toLocaleString('fr-FR')} lignes, exercice du ${fmtDate(ex.start)} au ${fmtDate(ex.end)}, ${Object.keys(ex.acc).length} comptes. ${Math.abs(ex.td-ex.tc)>1?'<b>Attention : FEC non équilibré ('+eur(ex.td-ex.tc)+')</b>':'Équilibré.'}</div>`);
    }catch(err){ msgs.push(`<div class="warn">${esc(f.name)} : ${esc(err.message)}</div>`); }
  }
  if(D.exercises.length>3) msgs.push('<div class="warn">Plus de 3 exercices chargés : seuls ceux affectés à N, N-1, N-2 sont analysés.</div>');
  reassignSlots(); save(); invalidate(); $('#fecMsg').innerHTML=msgs.join(''); refreshAll();
}
function renderFecList(){
  if(!D.exercises.length){$('#fecList').innerHTML='<p class="muted">Aucun FEC chargé.</p>';return;}
  const ex=[...D.exercises].sort((a,b)=>b.end.localeCompare(a.end));
  let h='<table class="t"><tr><th>Fichier</th><th>Période</th><th>Lignes</th><th>Comptes</th><th>Total débit</th><th>Total crédit</th><th>Résultat (classes 6-7)</th><th>Affectation</th><th></th></tr>';
  ex.forEach(e=>{let res=0; for(const k in e.acc) if(/^[67]/.test(k)) res+=-(e.acc[k].d-e.acc[k].c);
    h+=`<tr><td class="l">${esc(e.file)}</td><td>${fmtDate(e.start)} – ${fmtDate(e.end)}</td><td>${e.n.toLocaleString('fr-FR')}</td><td>${Object.keys(e.acc).length}</td><td>${eur(e.td)}</td><td>${eur(e.tc)}</td><td>${eur(res)}</td>
    <td><select data-slot="${esc(e.id)}"><option value="">— non analysé —</option>${SLOTS.map(s=>`<option value="${s}" ${e.slot===s?'selected':''}>${SLOTLBL[s]}</option>`).join('')}</select></td>
    <td><button class="danger" data-del="${esc(e.id)}">Supprimer</button></td></tr>`;});
  $('#fecList').innerHTML=h+'</table><p class="muted">L\'affectation N / N-1 / N-2 est automatique (date de clôture la plus récente = N) et peut être forcée.</p>';
  document.querySelectorAll('[data-slot]').forEach(el=>el.onchange=()=>{const e=D.exercises.find(x=>x.id===el.dataset.slot); const v=el.value||null;
    D.exercises.forEach(o=>{if(o!==e&&o.slot===v&&v){o.slot=null;o.manualSlot=false;}}); e.slot=v; e.manualSlot=true; reassignSlots(); save(); invalidate(); refreshAll();});
  document.querySelectorAll('[data-del]').forEach(el=>el.onclick=()=>{ if(!confirm('Supprimer cet exercice ?'))return; D.exercises=D.exercises.filter(x=>x.id!==el.dataset.del); reassignSlots(); save(); invalidate(); refreshAll();});
}

/* ======================= UI : MAPPING ======================= */
let catOptionsHtml='';
function buildCatOptions(){
  const P=pl(); let h='<option value="">— auto —</option>';
  P.cats.forEach(([k,l])=>{const codes=(P.byCat[k]||[]).filter(c=>!NOMAP.has(c)); if(!codes.length) return; h+=`<optgroup label="${esc(l)}">`+codes.map(c=>`<option value="${esc(c)}">${esc(c)} – ${esc(P.rub[c].l)}</option>`).join('')+'</optgroup>';});
  h+='<optgroup label="Bilan">'+D.plan.bil.map(b=>`<option value="${esc(b.c)}">Bilan – ${esc(b.l)}</option>`).join('')+'</optgroup>';
  h+=`<optgroup label="Autres"><option value="MANUEL">AJUSTEMENT MANUEL</option><option value="EXCLU">Exclu de l'analyse</option></optgroup>`;
  catOptionsHtml=h;
  const bc=document.getElementById('bulkCat'); if(bc){const v=bc.value; bc.innerHTML=h.replace('<option value="">— auto —</option>','<option value="">— choisir —</option>'); bc.value=v;}
}
function allAccounts(){
  const m={}; SLOTS.forEach(s=>{const e=exOf(s); if(!e) return; for(const k in e.acc){ (m[k]||(m[k]={num:k,l:e.acc[k].l,s:{}})).s[s]=e.acc[k].d-e.acc[k].c; if(!m[k].l) m[k].l=e.acc[k].l; }});
  return Object.values(m).sort((a,b)=>a.num.localeCompare(b.num));
}
const mapSel=new Set();
function updBulk(){ $('#mapSelN').textContent=mapSel.size; $('#mapBulk').classList.toggle('on',mapSel.size>0); }
function bulkSet(val){ if(!mapSel.size){alert('Cochez au moins une ligne.');return;}
  mapSel.forEach(n=>{ if(val) D.overrides[n]=val; else delete D.overrides[n]; }); save(); invalidate(); renderMapping(); refreshAll(true); }
function renderMapping(){
  $('#optSuggest').checked=!!D.options.suggest;
  const q=($('#mapSearch').value||'').toLowerCase(), f=$('#mapFilter').value;
  const accs=allAccounts(); let todo=0,sug=0,forced=0;
  const rows=[];
  accs.forEach(a=>{const c=catOf(a.num,a.l); const nz=SLOTS.some(s=>Math.abs(a.s[s]||0)>0.005);
    if(c.cat==='MANUEL'&&nz) todo++; if(c.st==='sug') sug++; if(c.st==='force') forced++;
    if(q && !(a.num.includes(q)||(a.l||'').toLowerCase().includes(q))) return;
    if(f==='todo'&&!(c.cat==='MANUEL'&&nz)) return; if(f==='sug'&&c.st!=='sug') return; if(f==='force'&&c.st!=='force') return;
    if(f==='cr'&&!/^[67]/.test(a.num)) return; if(f==='bil'&&!/^[1-5]/.test(a.num)) return;
    rows.push([a,c]);});
  const exs=SLOTS.filter(s=>exOf(s));
  let ctl=`<div class="kpis" style="margin-top:10px"><div class="kpi">Comptes<b>${accs.length}</b></div><div class="kpi">Ajustements manuels restants<b style="color:${todo?'var(--red)':'var(--green)'}">${todo}</b></div><div class="kpi">Suggestions à valider<b style="color:#946200">${sug}</b></div><div class="kpi">Imputations forcées<b>${forced}</b></div>`;
  exs.forEach(s=>{const c=compute(s); ctl+=`<div class="kpi">Contrôle ${SLOTLBL[s]}<span class="muted" style="display:block">Résultat balance ${eur(c.resBal)} · CR analytique ${eur(c.r.rnet)}</span><b style="color:${Math.abs(c.resBal-c.r.rnet)>1?'var(--red)':'var(--green)'}">Écart ${eur(c.resBal-c.r.rnet)}</b></div>`;});
  $('#mapCtl').innerHTML=ctl+'</div>'+(todo?'<div class="warn">Les comptes en « AJUSTEMENT MANUEL » (622x, 70x…) ne sont pas intégrés au compte de résultat analytique : imputez-les pour annuler l\'écart de contrôle.</div>':'');
  const cap=600; const vis=rows.slice(0,cap).map(r=>r[0].num); const allOn=vis.length&&vis.every(n=>mapSel.has(n));
  let h=`<tr><th class="ck"><input type="checkbox" id="mapAll" title="Cocher / décocher les lignes affichées" ${allOn?'checked':''}></th><th>Compte</th><th style="text-align:left">Libellé</th>${exs.map(s=>`<th>Solde ${SLOTLBL[s]}</th>`).join('')}<th style="text-align:left">Imputation retenue</th><th>Statut</th><th style="text-align:left">Forcer l'imputation</th></tr>`;
  rows.slice(0,cap).forEach(([a,c])=>{const st={auto:'<span class="badge b-auto">auto</span>',sug:'<span class="badge b-sug">suggéré</span>',man:'<span class="badge b-man">à imputer</span>',force:'<span class="badge b-force">forcé</span>'}[c.st];
    h+=`<tr><td class="ck"><input type="checkbox" data-sel="${esc(a.num)}" ${mapSel.has(a.num)?'checked':''}></td><td>${esc(a.num)}</td><td class="l">${esc(a.l)}</td>${exs.map(s=>`<td>${a.s[s]!=null?eur(a.s[s]):''}</td>`).join('')}<td class="l">${esc(catLabel(c.cat))}</td><td>${st}</td><td class="l"><select data-acc="${esc(a.num)}" style="max-width:300px">${catOptionsHtml}</select></td></tr>`;});
  if(rows.length>cap) h+=`<tr><td colspan="9" class="l muted">${rows.length-cap} lignes supplémentaires : affinez la recherche.</td></tr>`;
  $('#mapTable').innerHTML=h;
  $('#mapTable').querySelectorAll('input[data-sel]').forEach(el=>el.onchange=()=>{el.checked?mapSel.add(el.dataset.sel):mapSel.delete(el.dataset.sel); updBulk();});
  const ma=$('#mapAll'); if(ma) ma.onchange=()=>{vis.forEach(n=>ma.checked?mapSel.add(n):mapSel.delete(n)); renderMapping();};
  updBulk();
  $('#mapTable').querySelectorAll('select[data-acc]').forEach(el=>{el.value=D.overrides[el.dataset.acc]||''; el.onchange=()=>{const k=el.dataset.acc; if(el.value) D.overrides[k]=el.value; else delete D.overrides[k]; save(); invalidate(); renderMapping(); refreshAll(true);};});
}

/* ======================= UI : COMPTE DE RÉSULTAT ======================= */
const openRub=new Set();
function renderCR(){
  const exs=['N','N1','N2'].filter(s=>exOf(s)); if(!exs.length){$('#crTable').innerHTML='<tr><td class="l muted">Chargez au moins un FEC.</td></tr>';$('#sigTable').innerHTML='';$('#crCtl').innerHTML='';return;}
  const C=Object.fromEntries(exs.map(s=>[s,compute(s)])); const hideZero=$('#crHideZero').checked, allAcc=$('#crAllAcc').checked;
  const hasN1=C.N&&C.N1, hasN2=C.N1&&C.N2; const VC_OK=new Set(vcCodes());
  const nc=2+exs.length*2+(hasN1?2:0)+(hasN2?2:0);
  let h=`<tr><th class="vc" title="Charge variable (calcul du point mort – onglet Bilan comparé)">Ch.<br>var.</th><th class="rl">Rubrique</th>${exs.map(s=>`<th>${SLOTLBL[s]} (${esc(yearLbl(s))})</th><th>% CA</th>`).join('')}${hasN1?'<th>Var. N/N-1</th><th>%</th>':''}${hasN2?'<th>Var. N-1/N-2</th><th>%</th>':''}</tr>`;
  const val=(s,row)=>crVal(C[s],row);
  const varCells=(a,b,ch)=>{const d=a-b; const p=div(d,Math.abs(b)); const good=ch? d<=0 : d>=0; const cls=Math.abs(d)<0.5?'':(good?'pos':'neg'); return `<td class="${cls}">${sgn(d)}</td><td class="${cls}">${p==null?'–':pct(p)}</td>`;};
  const fixV=s=>-varCodes().filter(k=>!isVar(k)).reduce((t,k)=>t+(C[s].v[k]||0),0); // charges de fonctionnement fixes (non cochées)
  crStructure().forEach(row=>{
    if(row.t==='sp') return;
    if(row.t==='fix'){h+=`<tr class="tot"><td class="vc"></td><td class="rl">Charges d'exploitation fixes <span class="muted" style="font-weight:400">(non cochées)</span></td>${exs.map(s=>`<td>${eur(fixV(s))}</td><td class="muted">${pct(div(fixV(s),C[s].r.ca))}</td>`).join('')}${hasN1?varCells(fixV('N'),fixV('N1'),true):''}${hasN2?varCells(fixV('N1'),fixV('N2'),true):''}</tr>`;return;}
    if(row.t==='h'){h+=`<tr><td class="l" colspan="${nc}" style="font-weight:700;color:var(--blue);background:#FAFAFA">${esc(row.l)}</td></tr>`;return;}
    const vals=exs.map(s=>val(s,row)); if(hideZero&&row.t==='r'&&vals.every(x=>Math.abs(x)<0.5)) return;
    const lbl=row.l||RUBL(row.c); const key=row.t==='r'?row.c:''; const canOpen=row.t==='r'&&!NOMAP.has(row.c);
    const open=allAcc||openRub.has(key);
    const vcell=(row.t==='r'&&VC_OK.has(row.c))?`<input type="checkbox" data-vc="${esc(row.c)}" ${isVar(row.c)?'checked':''} title="Charge variable">`:'';
    h+=`<tr class="${row.t==='tot'?'tot':row.t==='res'?'res':''} ${canOpen?'clk':''} ${open&&canOpen?'open':''}" data-rub="${canOpen?esc(key):''}"><td class="vc">${vcell}</td><td class="rl">${esc(lbl)}${row.t==='r'?` <span class="muted">(${esc(row.c)})</span>`:''}</td>`;
    exs.forEach((s,i)=>{h+=`<td>${eur(vals[i])}</td><td class="muted">${pct(div(vals[i],C[s].r.ca))}</td>`;});
    if(hasN1) h+=varCells(val('N',row),val('N1',row),!!row.ch);
    if(hasN2) h+=varCells(val('N1',row),val('N2',row),!!row.ch);
    h+='</tr>';
    if(canOpen&&open){ const accs={}; exs.forEach(s=>(C[s].accRows[row.c]||[]).forEach(a=>{(accs[a.num]||(accs[a.num]={l:a.l,s:{}})).s[s]=a.s;}));
      Object.keys(accs).sort().forEach(n=>{h+=`<tr class="sub"><td></td><td class="rl">${esc(n)} ${esc(accs[n].l)}</td>${exs.map(s=>`<td>${accs[n].s[s]!=null?eur(row.ch?accs[n].s[s]:-accs[n].s[s]):''}</td><td></td>`).join('')}${hasN1?'<td></td><td></td>':''}${hasN2?'<td></td><td></td>':''}</tr>`;});}
  });
  $('#crTable').innerHTML=h;
  $('#crTable').querySelectorAll('tr[data-rub]').forEach(tr=>{ if(!tr.dataset.rub) return; tr.onclick=e=>{ if(e.target.closest('td.vc')) return; const k=tr.dataset.rub; openRub.has(k)?openRub.delete(k):openRub.add(k); renderCR();};});
  $('#crTable').querySelectorAll('input[data-vc]').forEach(el=>{ el.onclick=e=>e.stopPropagation(); el.onchange=()=>{ D.options.varCh=Object.assign({},D.options.varCh||{},{[el.dataset.vc]:el.checked}); save(); renderCR(); }; });
  const man=exs.filter(s=>C[s].manuelN);
  const lc=D.plan.layout?layControl():null;
  $('#crCtl').innerHTML=(man.length?`<div class="warn">Comptes non imputés (ajustement manuel) : ${man.map(s=>SLOTLBL[s]+' : '+C[s].manuelN+' compte(s), '+eur(C[s].manuel)).join(' · ')} – non inclus ci-dessous.</div>`:'')
    +(lc&&lc.tg&&lc.miss.length?`<div class="warn">Structure personnalisée : la ligne « ${esc(lc.tg.l)} » ne correspond pas à produits − charges (${lc.miss.length} rubrique(s) concernée(s)) – voir l'onglet ⚙ Paramétrage, « Structure de la restitution ».</div>`:'');
  // SIG
  const SIG=sigRows(); let g=`<table class="t"><tr><th>Solde</th>${exs.map(s=>`<th>${SLOTLBL[s]}</th><th>% CA</th>`).join('')}${hasN1?'<th>Var. N/N-1</th><th>%</th>':''}</tr>`;
  SIG.forEach(([k,l,ch,cls])=>{ if(k==='ach'&&exs.every(s=>Math.abs(C[s].sig.ach)<0.5)) return; g+=`<tr class="${cls||''}"><td>${l}</td>${exs.map(s=>`<td>${eur(C[s].sig[k])}</td><td class="muted">${pct(div(C[s].sig[k],C[s].r.ca))}</td>`).join('')}${hasN1?varCells(C.N.sig[k],C.N1.sig[k],ch):''}</tr>`;});
  $('#sigTable').innerHTML=g+'</table>';
}
/* ---- PDF du compte de résultat (A4 portrait, rubriques non dépliées) ---- */
function crPdfHtml(fs){
  const co=D.company; const exs=['N','N1'].filter(s=>exOf(s)); const C=Object.fromEntries(exs.map(s=>[s,compute(s)])); const hasN1=!!C.N1;
  const hideZero=$('#crHideZero').checked, allAcc=$('#crAllAcc').checked;
  const val=(s,row)=>crVal(C[s],row);
  const am=v=>(v==null||isNaN(v))?'–':nf0.format(Math.round(v)||0); // montants sans sigle €
  const vc=(a,b,ch)=>{const d=a-b; const p=div(d,Math.abs(b)); const good=ch?d<=0:d>=0; const cls=Math.abs(d)<0.5?'':(good?'pos':'neg'); return `<td class="vr ${cls}">${(d>0?'+':'')+am(d)}</td><td class="vr ${cls}">${p==null?'–':pct(p)}</td>`;};
  const fixV=s=>-varCodes().filter(k=>!isVar(k)).reduce((t,k)=>t+(C[s].v[k]||0),0);
  const nc=hasN1?7:3; let spk=0, nrow=0; const spRow=k=>`<tr class="sp"><td style="height:${k*1.45}em"></td>${'<td></td>'.repeat(nc-1)}</tr>`;
  const line=(cls,lbl,vals,ch)=>`<tr class="${cls}"><td>${lbl}</td>${exs.map((s,i)=>`<td class="${s==='N'?'m':'m v1'}">${am(vals[i])}</td><td class="p">${pct(div(vals[i],C[s].r.ca))}</td>`).join('')}${hasN1?vc(vals[0],vals[1],ch):''}</tr>`;
  let t=`<table><thead><tr><th>Rubrique</th>${exs.map(s=>`<th>${SLOTLBL[s]} (${esc(yearLbl(s))})</th><th>% CA</th>`).join('')}${hasN1?'<th>Var. N/N-1</th><th>%</th>':''}</tr></thead><tbody>`;
  crStructure().forEach(row=>{
    if(row.t==='sp'){ spk=Math.max(spk,row.sz); return; } // espacements consécutifs (rubriques masquées) : le plus grand est retenu
    const vals=(row.t==='h'||row.t==='fix')?null:exs.map(s=>val(s,row)); if(hideZero&&row.t==='r'&&vals.every(x=>Math.abs(x)<0.5)) return;
    if(spk&&nrow) t+=spRow(spk); spk=0; nrow++;
    if(row.t==='h'){t+=`<tr class="h"><td colspan="${nc}">${esc(row.l)}</td></tr>`;return;}
    if(row.t==='fix'){t+=line('tot',"Charges d'exploitation fixes",exs.map(fixV),true);return;}
    t+=line(row.t==='tot'?'tot':row.t==='res'?'res':'',esc(row.l||RUBL(row.c)),vals,!!row.ch);
    // Comptes dépliés (mêmes règles que l'écran : rubrique ouverte ou « Déplier tous les comptes »)
    const key=row.t==='r'?row.c:''; const canOpen=row.t==='r'&&!NOMAP.has(row.c);
    if(canOpen&&(allAcc||openRub.has(key))){ const accs={}; exs.forEach(s=>(C[s].accRows[row.c]||[]).forEach(a=>{(accs[a.num]||(accs[a.num]={l:a.l,s:{}})).s[s]=a.s;}));
      Object.keys(accs).sort().forEach(n=>{const o=accs[n]; const v=s=>o.s[s]!=null?(row.ch?o.s[s]:-o.s[s]):null;
        t+=`<tr class="acc"><td>${esc(n)} ${esc(o.l)}</td>${exs.map(s=>`<td class="${s==='N'?'m':'m v1'}">${v(s)!=null?am(v(s)):''}</td><td class="p"></td>`).join('')}${hasN1?'<td class="vr"></td><td class="vr"></td>':''}</tr>`;});
      if(!Object.keys(accs).length) t+=`<tr class="acc"><td colspan="${nc}">Aucun compte</td></tr>`; }
  });
  const man=exs.filter(s=>C[s].manuelN);
  const nm=(co.forme?co.forme+' ':'')+(co.name||'Société');
  return `<div class="a4"${fs?` style="font-size:${fs}px"`:''}><div class="ah">${LOGO?`<img class="cab" src="${LOGO}" alt="Cabinet">`:''}${co.logo?`${LOGO?'<span class="sep"></span>':''}<img class="cl" src="${co.logo}" alt="">`:''}<div class="nm">${esc(nm)}<small>${esc(co.activite||'')}${co.franchise?' – '+esc(co.franchise):''}</small></div><div class="y">Exercice<b>${esc(yearLbl('N'))}</b>clos le ${fmtDate(C.N.e.end)}</div></div>
  <h1>Compte de résultat analytique comparé${hasN1?' N / N-1':''}</h1>${t}</tbody></table>
  <div class="nt">Montants en euros. Chiffre d'affaires net : rubriques de la catégorie « Chiffre d'affaires ». Rémunération et charges du dirigeant reclassées hors frais de personnel. ${hasN1?'Variations : vert = favorable, rouge = défavorable. ':''}${man.length?'Comptes non imputés exclus : '+man.map(s=>SLOTLBL[s]+' '+eur(C[s].manuel)).join(', ')+'.':''}</div>
  <div class="af"><span>${esc(CAB_NM)}</span><span>Édité le ${new Date().toLocaleDateString('fr-FR')}</span></div></div>`;
}
function genPdfCR(){
  if(!exOf('N')){ alert("Chargez au moins le FEC de l'exercice N."); return; }
  // Ajustement de la taille de police pour tenir sur une page A4 (190 × 277 mm utiles) ; si des comptes dépliés l'empêchent, impression sur plusieurs pages (en-tête de tableau répété)
  const m=document.createElement('div'); m.style.cssText='position:absolute;left:-10000px;top:0;visibility:hidden'; document.body.appendChild(m);
  let fs=9.6; m.innerHTML=crPdfHtml(fs); let el=m.firstElementChild; const pxmm=el.offsetWidth/190, hMax=272*pxmm;
  while(el.offsetHeight>hMax&&fs>6.4){ fs=Math.round((fs-0.2)*10)/10; m.innerHTML=crPdfHtml(fs); el=m.firstElementChild; }
  if(el.offsetHeight>hMax) fs=7.6; // plusieurs pages : taille de police lisible
  m.remove();
  $('#printRoot').innerHTML=crPdfHtml(fs);
  let st=document.getElementById('pgCR'); if(!st){st=document.createElement('style'); st.id='pgCR'; document.head.appendChild(st);} st.textContent='@media print{@page{size:A4 portrait;margin:10mm}}';
  document.body.classList.add('printing');
  const t=document.title; document.title=(D.company.name||'Societe').replace(/[^\w\- ]+/g,'')+' - '+yearLbl('N')+' - Compte de resultat';
  setTimeout(()=>{window.print(); setTimeout(()=>{endPrintCR(); document.title=t;},300);},150);
}
function endPrintCR(){ const st=document.getElementById('pgCR'); if(st) st.remove(); document.body.classList.remove('printing'); }
function sigRows(){return [['ca',"Chiffre d'affaires",0,'res'],['autresProd',"Autres produits d'exploitation",0],['ach','Achats (marchandises, matières, variation de stocks)',1],['fonct','Charges de fonctionnement',1],['impots','Impôts et taxes',1],['pers','Charges de personnel',1],['gestion','Redevances et autres charges de gestion',1],['dot','Dotations aux amortissements et provisions',1],['rex',"Résultat d'exploitation",0,'res'],['rfin','Résultat financier',0],['rcour','Résultat courant',0,'tot'],['rexc','Résultat exceptionnel (y.c. cessions)',0],['is','Impôt sur les sociétés',1],['rnet',"Résultat de l'exercice",0,'res']];}

/* ======================= UI : BILAN ======================= */
const BIL_ROWS=[['A','ACTIF'],['immo','Immobilisations nettes'],['stock','Stocks'],['clients','Créances clients'],['autresCre','Autres créances'],['treso','Trésorerie active'],['glA','Gestion locative (actif)'],['seqA','Fonds séquestres (actif)'],['actif','TOTAL ACTIF','tot'],
 ['P','PASSIF'],['cp',"Capitaux propres (y.c. résultat)"],['resultat','dont résultat de l\'exercice','sub'],['prov','Provisions, subventions'],['emp','Dettes financières (y.c. concours bancaires)'],['cca','Comptes courants d\'associés / groupe'],['four','Dettes fournisseurs'],['autresDet','Autres dettes (fiscales, sociales, diverses)'],['glP','Gestion locative (passif)'],['seqP','Séquestres (passif)'],['passif','TOTAL PASSIF','tot']];
const openBil=new Set();
function renderBilan(){
  renderBilCol();
  const exs=['N','N1','N2'].filter(s=>exOf(s)); if(!exs.length){$('#bilanTable').innerHTML='<p class="muted">Chargez au moins un FEC.</p>';$('#bilanRatios').innerHTML='';return;}
  const C=Object.fromEntries(exs.map(s=>[s,compute(s)]));
  let h=`<table class="t"><tr><th>Poste</th>${exs.map(s=>`<th>${SLOTLBL[s]} (${fmtDate(exOf(s).end)})</th>`).join('')}${C.N&&C.N1?'<th>Var. N/N-1</th>':''}</tr>`;
  const allB=$('#bilAllAcc').checked, hz=$('#bilHideZero').checked;
  BIL_ROWS.forEach(([k,l,cls])=>{ if(k==='A'||k==='P'){h+=`<tr><td class="l" colspan="9" style="font-weight:700;color:var(--blue);background:#FAFAFA">${l}</td></tr>`;return;}
    if(hz&&!cls&&exs.every(s=>Math.abs(C[s].B[k])<0.5)) return;
    const can=!cls&&k!=='resultat'; const open=can&&(allB||openBil.has(k));
    h+=`<tr class="${cls||''} ${can?'clk':''} ${open?'open':''}" data-bil="${can?k:''}"><td>${BCOL_DEF[k]?`<span class="sw" data-sw="${k}" style="background:${bc(k)}"></span>`:''}${l}</td>${exs.map(s=>`<td>${eur(C[s].B[k])}</td>`).join('')}${C.N&&C.N1?`<td>${sgn(C.N.B[k]-C.N1.B[k])}</td>`:''}</tr>`;
    if(open){ const acc={}; exs.forEach(s=>(C[s].Bd[k]||[]).forEach(o=>{const id=o.num||'~'+o.l; (acc[id]||(acc[id]={num:o.num,l:o.l,v:{}})).v[s]=(acc[id].v[s]||0)+o.v;}));
      Object.keys(acc).sort().forEach(id=>{const o=acc[id]; h+=`<tr class="sub"><td>${esc(o.num)} ${esc(o.l)}</td>${exs.map(s=>`<td>${o.v[s]!=null?eur(o.v[s]):''}</td>`).join('')}${C.N&&C.N1?`<td>${(o.v.N!=null||o.v.N1!=null)?sgn((o.v.N||0)-(o.v.N1||0)):''}</td>`:''}</tr>`;});
      if(!Object.keys(acc).length) h+=`<tr class="sub"><td colspan="5">Aucun compte</td></tr>`; }
  });
  h+='</table>'; exs.forEach(s=>{const d=C[s].B.actif-C[s].B.passif; if(Math.abs(d)>1) h+=`<div class="warn">${SLOTLBL[s]} : écart actif/passif ${eur(d)} (vérifiez les comptes exclus ou le FEC).</div>`;});
  $('#bilanTable').innerHTML=h;
  $('#bilanTable').querySelectorAll('tr[data-bil]').forEach(tr=>{ if(!tr.dataset.bil) return; tr.onclick=()=>{const k=tr.dataset.bil; openBil.has(k)?openBil.delete(k):openBil.add(k); renderBilan();};});
  let r=`<table class="t"><tr><th>Indicateur</th>${exs.map(s=>`<th>${SLOTLBL[s]}</th>`).join('')}</tr>`;
  const RR=[["Trésorerie nette",c=>eur(c.B.tresoNette)],["Capacité d'autofinancement",c=>eur(c.r.caf)],["Ratio d'endettement : emprunts / capitaux propres",c=>pct(div(c.B.empOnly,c.B.cp))],["Capacité de remboursement : emprunts / CAF (années)",c=>{const x=div(c.B.empOnly,c.r.caf);return x==null?'–':x.toLocaleString('fr-FR',{maximumFractionDigits:1})}],
   ["Résultat net hors rémunération dirigeant & fees",c=>eur(c.r.rnet+c.r.dir)],["(Résultat net + rém. chargée dirigeant + fees) / CA",c=>pct(div(c.r.rnet+c.r.dir,c.r.ca))],["Ratio de forces vives : (personnel + "+esc(commL().toLowerCase())+") / CA",c=>pct(div(c.r.pers+c.r.comm,c.r.ca))],
   ["Capitaux propres < ½ capital social ?",c=>{const e=c.e; let cs=0; for(const k in e.acc) if(k.startsWith('101')) cs+=-(e.acc[k].d-e.acc[k].c); return cs? (c.B.cp<cs/2?'<b class="neg">OUI</b>':'Non'):'–';}]];
  RR.forEach(([l,f])=>{r+=`<tr><td>${l}</td>${exs.map(s=>`<td>${f(C[s])}</td>`).join('')}</tr>`;});
  // Poids des charges fixes et point mort (qualification variable / fixe : coches de l'onglet Compte de résultat)
  const pdt=(c,j)=>new Date((dayNum(c.e.start)+Math.max(0,Math.ceil(j)-1))*86400000).toLocaleDateString('fr-FR',{timeZone:'UTC'});
  const PMR=[["Chiffre d'affaires net",(p)=>eur(p.ca)],["Charges variables (cochées au compte de résultat)",p=>eur(p.cv)],["Marge sur coûts variables",p=>eur(p.mcv)],["Taux de marge sur coûts variables",p=>pct(p.t)],
   ["Charges fixes",p=>eur(p.cf)],["Autres produits courants (subventions, produits divers, financiers)",p=>eur(p.ap)],
   ["<b>Point mort</b> (chiffre d'affaires de seuil de rentabilité)",p=>p.pm==null?'<span class="neg">non calculable (marge sur coûts variables ≤ 0)</span>':`<b>${eur(p.pm)}</b>`],
   ["Point mort atteint le",(p,c)=>p.j==null?'–':(p.j>p.len?`<b class="neg">non atteint</b> <span class="muted">(${Math.round(p.j)} j / ${p.len} j)</span>`:`${pdt(c,p.j)} <span class="muted">(${Math.round(p.j)}e jour / ${p.len})</span>`)],
   ["Marge de sécurité (CA net − point mort)",p=>p.marge==null?'–':`<span class="${p.marge<0?'neg':''}">${eur(p.marge)}</span> <span class="muted">(${pct(div(p.marge,p.ca))} du CA)</span>`]];
  r+=`<tr><td class="l" colspan="${exs.length+1}" style="font-weight:700;color:var(--blue);background:#FAFAFA">Point mort</td></tr>`;
  PMR.forEach(([l,f])=>{r+=`<tr><td>${l}</td>${exs.map(s=>{const p=pmOf(C[s]); return `<td>${f(p,C[s])}</td>`;}).join('')}</tr>`;});
  const vl=pmCodes().filter(isVar).map(RUBL);
  $('#bilanRatios').innerHTML=r+`</table><p class="muted">Charges courantes = catégories « Charges de fonctionnement », « Impôts et taxes », « Charges de personnel », « Redevances et autres charges de gestion », « Dotations » et « Charges financières » (paramétrage) ; charges exceptionnelles, VNC des cessions et IS exclues. Charges variables retenues : ${vl.length?esc(vl.join(', ')):'aucune'} (coches « Ch. var. » de l'onglet Compte de résultat) ; les autres charges courantes sont considérées comme fixes. Autres produits courants = autres produits d'exploitation et produits financiers. Point mort = (charges fixes − autres produits courants) / taux de marge sur coûts variables ; sa date est estimée en supposant un chiffre d'affaires réparti uniformément sur l'exercice.</p>`;
}

function renderBilCol(){
  const row=k=>{const c=bc(k); return `<div class="bcrow"><input type="color" data-bc="${k}" value="${c}" title="Sélecteur RVB"><input type="text" data-bch="${k}" value="${c.toUpperCase()}" maxlength="7" spellcheck="false"><span class="rgb" data-bcr="${k}">RVB ${(hexRgb(c)||[]).join(', ')}</span><span class="nm">${esc(BCOL_LBL[k])} <span class="tag" data-bct="${k}" ${(D.bcol||{})[k]?'':'hidden'}>personnalisée</span></span></div>`;};
  $('#bilCol').innerHTML=`<div><h3>Actif</h3>${BCOL_A.map(row).join('')}</div><div><h3>Passif</h3>${BCOL_P.map(row).join('')}</div>`;
  const setC=(k,v,src)=>{ v=v.toLowerCase(); (D.bcol||(D.bcol={}))[k]=v; save(); const tg=document.querySelector(`[data-bct="${k}"]`); if(tg) tg.hidden=false;
    const t=document.querySelector(`[data-bch="${k}"]`), p=document.querySelector(`[data-bc="${k}"]`), r=document.querySelector(`[data-bcr="${k}"]`);
    if(t&&src!=='t') t.value=v.toUpperCase(); if(p&&src!=='p') p.value=v; if(r) r.textContent='RVB '+hexRgb(v).join(', ');
    document.querySelectorAll(`.sw[data-sw="${k}"]`).forEach(x=>x.style.background=v); prevBilCol(); };
  document.querySelectorAll('[data-bc]').forEach(el=>el.oninput=()=>setC(el.dataset.bc,el.value,'p'));
  document.querySelectorAll('[data-bch]').forEach(el=>{ el.oninput=()=>{ let v=el.value.trim(); if(!v.startsWith('#')) v='#'+v; if(/^#[0-9a-f]{6}$/i.test(v)){el.style.borderColor=''; setC(el.dataset.bch,v,'t');} else el.style.borderColor='var(--red)'; };
    el.onchange=()=>{ el.value=bc(el.dataset.bch).toUpperCase(); el.style.borderColor=''; }; });
  prevBilCol();
}
function prevBilCol(){
  const exs=['N','N1'].filter(s=>exOf(s));
  if(exs.length){ $('#bilColPrev').innerHTML=exs.map(s=>{const c=compute(s); return `<div><b>${SLOTLBL[s]} – Bilan au ${fmtDate(c.e.end)}</b><div style="height:400px">${svgBilan(c.B,{w:560,h:400})}</div></div>`;}).join(''); return; }
  const B={immo:30e3,stock:5e3,clients:15e3,autresCre:10e3,treso:25e3,glA:10e3,seqA:5e3,cp:30e3,prov:5e3,emp:15e3,cca:10e3,four:15e3,autresDet:10e3,glP:10e3,seqP:5e3}; B.actif=B.passif=1e5;
  $('#bilColPrev').innerHTML=`<div><b>Aperçu (valeurs fictives)</b><div style="height:400px">${svgBilan(B,{w:560,h:400})}</div></div>`;
}

/* ======================= UI : GRAPHIQUES ======================= */
function monthly(slot){const e=exOf(slot); if(!e) return null; const m=new Array(24).fill(0); for(const num in e.monthly){const {cat}=catOf(num,(e.acc[num]||{}).l); if(isCA(cat)) e.monthly[num].forEach((x,i)=>m[i]+=-x);} return m.slice(0,12);}
function monthlyByCat(slot,cats){const e=exOf(slot); if(!e) return null; const R={}; cats.forEach(c=>R[c]=new Array(24).fill(0)); for(const num in e.monthly){const {cat}=catOf(num,(e.acc[num]||{}).l); if(R[cat]) e.monthly[num].forEach((x,i)=>R[cat][i]+=-x);} cats.forEach(c=>R[c]=R[c].slice(0,12)); return R;}
function caCatsUsed(slots){ const cats=pl().byCat.CA||[]; const R=slots.map(s=>monthlyByCat(s,cats)).filter(Boolean); // rubriques de CA mouvementées sur les exercices affichés
  const u=cats.filter(c=>R.some(r=>r[c].some(x=>Math.abs(x)>0.5))); return u.length?u:cats.slice(0,1); }
function monthLabels(slot){const e=exOf(slot); const y=+e.start.slice(0,4), mo=+e.start.slice(4,6)-1; const n=['janv','févr','mars','avr','mai','juin','juil','août','sept','oct','nov','déc']; return Array.from({length:12},(_,i)=>n[(mo+i)%12]);}
function tresoHtml(exs,col,{h=380,w=1100,stats=true,dash=null}={}){
  const T=Object.fromEntries(exs.map(s=>[s,tresoDaily(s)]));
  const miss=exs.filter(s=>T[s]&&T[s].missing); const ok=exs.filter(s=>T[s]&&!T[s].missing);
  if(!ok.length) return '<div class="warn">Données quotidiennes indisponibles : rechargez les FEC (les fichiers importés avant cette version ne contiennent que la balance).</div>';
  const xMax=Math.max(...ok.map(s=>T[s].len),364);
  const e0=exOf(ok[0]); const d0=dayNum(e0.start); const mn=['janv','févr','mars','avr','mai','juin','juil','août','sept','oct','nov','déc'];
  const ticks=[]; let y=+e0.start.slice(0,4), m=+e0.start.slice(4,6)-1; if(+e0.start.slice(6,8)>1){m++; if(m>11){m=0;y++;}}
  for(let k=0;k<14;k++){const dn=Math.round(Date.UTC(y,m,1)/86400000)-d0; if(dn>xMax) break; if(dn>=0) ticks.push([dn,mn[m]]); m++; if(m>11){m=0;y++;}}
  let out=svgSmooth(ok.map(s=>({n:SLOTLBL[s]+' '+yearLbl(s),c:col[s],wd:s==='N'?3:2,dash:dash&&dash[s],pts:T[s].pts})),{w,h,xMax,xTicks:ticks});
  if(stats){ out+=`<table class="t" style="margin-top:8px"><tr><th>Exercice</th><th>Solde d'ouverture</th><th>Solde de clôture</th><th>Solde moyen</th><th>Point bas</th><th>Point haut</th><th>Jours en solde négatif</th><th>Comptes</th></tr>`;
    ok.forEach(s=>{const p=T[s].pts.map(x=>x[1]); const e=exOf(s); const iMin=p.indexOf(Math.min(...p)), iMax=p.indexOf(Math.max(...p)); const dt=i=>new Date((dayNum(e.start)+i)*86400000).toLocaleDateString('fr-FR',{timeZone:'UTC'});
      out+=`<tr><td>${SLOTLBL[s]} (${yearLbl(s)})</td><td>${eur(p[0])}</td><td>${eur(p[p.length-1])}</td><td>${eur(p.reduce((a,b)=>a+b,0)/p.length)}</td><td>${eur(p[iMin])} <span class="muted">(${dt(iMin)})</span></td><td>${eur(p[iMax])} <span class="muted">(${dt(iMax)})</span></td><td>${p.filter(x=>x<0).length}</td><td>${T[s].accs}</td></tr>`;});
    out+='</table><p class="muted">Solde de fin de journée = cumul des mouvements (y compris à-nouveaux) des comptes de classe 5 imputés en « Bilan – Trésorerie » ; les comptes affectés en « Gestion locative » sont exclus. Axe horizontal : jours depuis l\'ouverture de chaque exercice, pour superposer les années.</p>';
    if(ok.some(s=>T[s].forced)) out+='<div class="warn">Des comptes hors classe 5 sont forcés en « Bilan – Trésorerie » : leurs mouvements quotidiens ne sont pas suivis et ne figurent pas sur la courbe.</div>'; }
  if(miss.length) out+=`<div class="warn">${miss.map(s=>SLOTLBL[s]).join(', ')} : rechargez le FEC pour disposer du détail quotidien.</div>`;
  return out;
}
function renderGraph(){
  const exs=['N','N1','N2'].filter(s=>exOf(s)); if(!exs.length){['#gTreso','#gMonthly','#gTrend','#gStruct','#gCa'].forEach(s=>$(s).innerHTML='<p class="muted">Chargez au moins un FEC.</p>');return;}
  const col={N:ST.s_yN,N1:ST.s_yN1s,N2:ST.s_yN2};
  $('#gTreso').innerHTML=tresoHtml(exs,col,{h:380});
  const miss6=exs.filter(s=>{const e=exOf(s); return Object.keys(e.acc).some(n=>/^6/.test(n)&&isCA(catOf(n,e.acc[n].l).cat)&&Math.abs(e.acc[n].d-e.acc[n].c)>0.5&&!e.monthly[n]);});
  const caCats=caCatsUsed(exs);
  $('#gMonthly').innerHTML=svgStackedMonthly(monthLabels(exs[0]),exs.map(s=>({n:SLOTLBL[s]+' '+yearLbl(s),cols:camCols(s,caCats.length),s:YS[s],data:monthlyByCat(s,caCats)})),caCats,{h:380})+'<p class="muted">Chiffre d\'affaires par rubrique de la catégorie « Chiffre d\'affaires » (paramétrage), à l\'instar de la répartition du CA.</p>'+(miss6.length?`<div class="warn">${miss6.map(s=>SLOTLBL[s]).join(', ')} : le détail mensuel des comptes de classe 6 imputés en chiffre d'affaires n'est pas disponible – rechargez le FEC pour l'intégrer.</div>`:'');
  const C=Object.fromEntries(exs.map(s=>[s,compute(s)]));
  const T=[['ca',"CA"],['pers','Personnel*'],['comm',commL()],['achats','Achats & ch. ext.'],['rex','Rés. exploitation'],['rnet','Résultat net'],['caf','CAF']];
  $('#gTrend').innerHTML=svgGrouped(T.map(t=>t[1]),exs.map(s=>({n:SLOTLBL[s]+' '+yearLbl(s),c:col[s],vals:T.map(t=>C[s].r[t[0]])})),{h:320});
  const STR=[['achats','Achats & charges externes'],['pers','Charges de personnel*'],['comm',commL()],['impots','Impôts et taxes'],['redev',RUBL('36')||'Redevances'],['dot','Dotations']];
  let h=`<table class="t"><tr><th>Poste</th>${exs.map(s=>`<th>${SLOTLBL[s]}</th>`).join('')}<th style="width:45%"></th></tr>`;
  STR.forEach(([k,l])=>{const vals=exs.map(s=>div(C[s].r[k],C[s].r.ca)||0); h+=`<tr><td>${l}</td>${vals.map(v=>`<td>${pct(v)}</td>`).join('')}<td class="l">${exs.map((s,i)=>`<div style="height:8px;margin:2px 0;border-radius:4px;background:${col[s]};width:${Math.min(100,Math.max(0,vals[i])*100/0.7)}%"></div>`).join('')}</td></tr>`;});
  $('#gStruct').innerHTML=h+'</table>';
  const cc=catCols();
  $('#gCa').innerHTML='<div class="row" style="gap:40px">'+exs.map(s=>{const parts=(pl().byCat.CA||[]).map((i,j)=>({v:C[s].v[i]||0,c:cc[j%cc.length],l:RUBL(i)})); return `<div style="text-align:center"><b>${SLOTLBL[s]} (${yearLbl(s)})</b><br>${svgDonut(parts,{size:200,th:34,center:keur(C[s].r.ca)})}<div style="text-align:left;font-size:12px">${parts.filter(p=>Math.abs(p.v)>0.5).map(p=>`<div><span style="display:inline-block;width:10px;height:10px;background:${p.c};border-radius:2px"></span> ${esc(p.l)} : ${eur(p.v)} (${pct(div(p.v,C[s].r.ca))})</div>`).join('')}</div></div>`;}).join('')+'</div>';
}

/* ======================= UI : RATIOS LIBRES =======================
   Tuiles conservées avec le dossier (D.tiles, incluses dans l'export) : titre, calcul (opérandes enchaînés de gauche à droite),
   format, graphique automatique et commentaire. Chaque tuile peut être ajoutée au diaporama (onglet Restitution / PDF). */
function indList(){ // indicateurs calculés : soldes intermédiaires, CAF, postes du bilan, durée de l'exercice
  return [...sigRows().map(([k,l])=>['sig:'+k,l,'Soldes intermédiaires']),['sig:chExpl',"Charges d'exploitation (total)",'Soldes intermédiaires'],['r:caf',"Capacité d'autofinancement",'Soldes intermédiaires'],['r:dir','Rémunération chargée du dirigeant et management fees','Soldes intermédiaires'],
    ...BIL_ROWS.filter(r=>r[0]!=='A'&&r[0]!=='P').map(([k,l])=>['B:'+k,l,'Bilan']),['B:tresoNette','Trésorerie nette','Bilan'],['B:empOnly','Emprunts (hors concours bancaires)','Bilan'],['e:len',"Durée de l'exercice (jours)",'Exercice']]; }
function indVal(c,key){ const i=key.indexOf(':'), g=key.slice(0,i), k=key.slice(i+1);
  const v=g==='sig'?c.sig[k]:g==='r'?c.r[k]:g==='B'?c.B[k]:g==='e'&&k==='len'?dayNum(c.e.end)-dayNum(c.e.start)+1:undefined; return typeof v==='number'&&isFinite(v)?v:null; }
function refVal(c,ref){ const P=pl(); if(ref.startsWith('r:')){ const k=ref.slice(2); return P.rub[k]?natSign(k)*(c.v[k]||0):null; }
  const id=ref.slice(2), x=P.lay[id]; if(!x||x.t!=='cum') return null; const co=cumCoefs(id); let v=0; for(const k in co) v+=co[k]*natSign(k)*(c.v[k]||0); return v; }
function refLbl(ref){ const P=pl(); if(ref.startsWith('r:')){ const r=P.rub[ref.slice(2)]; return r?r.c+' – '+r.l:'référence introuvable'; } const x=P.lay[ref.slice(2)]; return x&&x.t==='cum'?'Cumul – '+x.l:'référence introuvable'; }
/* Comptes du FEC (opérande « Compte ») : solde de l'exercice, créditeur positif pour les classes 1 et 7, débiteur positif pour les autres classes */
function accIndex(){ const m=new Map(); ['N2','N1','N'].forEach(s=>{ const e=exOf(s); if(e) for(const k in e.acc) m.set(k,e.acc[k].l||m.get(k)||''); }); return m; }
function accVal(c,num){ const a=c.e&&c.e.acc[num]; if(!a) return 0; const s=a.d-a.c; return /^[17]/.test(num)?-s:s; }
function accLbl(x,num,idx){ const l=((idx||accIndex()).get(num))||''; const p=[]; if(x.num!==false) p.push(num); if(x.lib!==false&&l) p.push(l); return p.length?p.join(' – '):num; }
function termVal(c,x){ if(x.t==='c') return +x.v||0; if(x.t==='a'){ let v=0; x.refs.forEach(n=>v+=accVal(c,n)); return v; } if(x.t==='i') return indVal(c,x.ref); if(x.t==='r') return refVal(c,'r:'+x.ref); if(x.t==='k') return refVal(c,'k:'+x.ref);
  let v=0; for(const r of x.refs){ const y=refVal(c,r); if(y!=null) v+=y; } return v; }
function termLbl(x){ if(x.t==='c') return (+x.v||0).toLocaleString('fr-FR',{maximumFractionDigits:6}); if(x.t==='r') return refLbl('r:'+x.ref); if(x.t==='k') return refLbl('k:'+x.ref);
  if(x.t==='i'){ const f=indList().find(y=>y[0]===x.ref); return f?f[1]:'indicateur inconnu'; }
  if(x.t==='a'){ const ix=accIndex(); return x.refs.length===1?accLbl(x,x.refs[0],ix):x.refs.length?'Comptes ('+x.refs.map(n=>accLbl(x,n,ix)).join(' + ')+')':'Comptes (aucun)'; } return x.refs.length?'Somme ('+x.refs.map(refLbl).join(' + ')+')':'Somme (vide)'; }
/* Ordre des opérations : chaque opération porte une priorité (1 = effectuée en premier) ; à priorité égale, de gauche à droite.
   Ex. A (1)+ B (2)÷ C (1)+ D = (A + B) ÷ (C + D). Une tuile sans priorité (ancienne version) est calculée de gauche à droite (priorités 1, 2, 3…). */
const termPri=(x,i)=>Math.max(1,Math.round(+x.p)||i);
function tileReduce(t,vals,comb){ const V=vals.slice(), O=t.terms.slice(1).map((x,i)=>({op:x.op,p:termPri(x,i+1)}));
  [...new Set(O.map(o=>o.p))].sort((a,b)=>a-b).forEach(lv=>{ let i=0; while(i<O.length){ if(O[i].p!==lv){ i++; continue; } V[i]=comb(V[i],O[i].op,V[i+1]); V.splice(i+1,1); O.splice(i,1); } });
  return V[0]; }
function tileCalc(t,c){ if(!c) return null; const parts=[];
  for(const x of t.terms){ const y=termVal(c,x); parts.push(y); if(y==null) return {v:null,err:'Référence introuvable : '+termLbl(x),parts}; }
  if(!t.terms.length) return {v:null,err:'Aucune opération',parts}; let div0=false;
  const v=tileReduce(t,parts,(a,o,b)=>{ if(a==null||b==null) return null; if(o==='+') return a+b; if(o==='-') return a-b; if(o==='*') return a*b; if(!b){ div0=true; return null; } return a/b; });
  return div0?{v:null,err:'Division par zéro',parts}:{v,err:'',parts}; }
function tileFmt(f,v){ if(v==null||!isFinite(v)) return '–'; if(f==='pct') return pct(v); if(f==='eur') return eur(v); if(f==='days') return Math.round(v).toLocaleString('fr-FR')+' j'; return v.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function tileVar(f,a,b){ if(a==null||b==null) return ''; if(f==='pct') return pts(a-b); const d=a-b; return (d>0?'+':d<0?'−':'')+tileFmt(f,Math.abs(d)).replace(/^-/,'')+(b?' ('+(d>0?'+':'')+pct(d/Math.abs(b))+')':''); }
function tileFormula(t){ if(!t.terms.length) return '—'; // parenthèses selon l'ordre réel des opérations
  const r=tileReduce(t,t.terms.map(x=>({s:'['+termLbl(x)+']',g:false})),(a,o,b)=>({s:'('+a.s+' '+TOPS_S[o]+' '+b.s+')',g:true}));
  return r.g?r.s.slice(1,-1):r.s; }
const tileSlots=()=>['N','N1','N2'].filter(s=>exOf(s));
function tileChartType(t){ if(t.chart!=='auto') return t.chart; return t.terms.some(x=>(x.t==='sum'||x.t==='a')&&x.refs.length>=2)?'weights':'years'; }
/* Composantes pondérables : 1re somme (ou 1re sélection de comptes) d'au moins 2 éléments, sinon chaîne additive en tête du calcul */
function tileWeights(t,c){ const sm=t.terms.find(x=>(x.t==='sum'||x.t==='a')&&x.refs.length>=2);
  if(sm&&sm.t==='a'){ const ix=accIndex(); return sm.refs.map(n=>({l:accLbl(sm,n,ix),v:accVal(c,n)})); }
  if(sm) return sm.refs.map(r=>({l:refLbl(r).replace(/^Cumul – /,'Σ '),v:refVal(c,r)})).filter(p=>p.v!=null);
  const out=[]; for(let i=0;i<t.terms.length;i++){ const x=t.terms[i]; if(i&&(x.op==='*'||x.op==='/')) break; const v=termVal(c,x); if(v!=null) out.push({l:termLbl(x),v:i&&x.op==='-'?-v:v}); }
  return out.length>=2?out:[]; }
/* Histogramme groupé admettant des valeurs négatives (axe zéro) */
function svgVBars(cats,series,{w=760,h=320,fmt=keur,legend=true}={}){
  const all=series.flatMap(s=>s.vals.filter(v=>v!=null)); if(!all.length) return '<p class="muted">Aucune valeur à représenter.</p>';
  let hi=Math.max(0,...all), lo=Math.min(0,...all); if(hi===lo) hi=lo+1; const top=legend&&series.length>1?46:22, bot=h-34, pad=Math.min(130,Math.max(56,12+6.2*Math.max(...[0,1,2,3,4].map(g=>fmt(lo+(hi-lo)*g/4).length))));
  const Y=v=>top+(hi-v)/(hi-lo)*(bot-top), gw=(w-pad-10)/cats.length, bw=Math.min(70,gw*0.78/series.length), nb=cats.length*series.length;
  let s=`<svg viewBox="0 0 ${w} ${h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" font-family="Segoe UI,Arial">`;
  for(let g=0;g<=4;g++){ const v=lo+(hi-lo)*g/4; s+=`<line x1="${pad}" x2="${w-10}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E9EAEA"/><text x="${pad-6}" y="${Y(v)+4}" font-size="10.5" text-anchor="end" fill="#909192">${esc(fmt(v))}</text>`; }
  cats.forEach((cl,i)=>{ const x0=pad+gw*i+(gw-bw*series.length)/2;
    series.forEach((se,j)=>{ const v=se.vals[i]; if(v==null) return; const y1=Y(Math.max(0,v)), y2=Y(Math.min(0,v)), c=Array.isArray(se.c)?se.c[i]:se.c;
      s+=`<rect x="${x0+j*bw}" y="${y1}" width="${Math.max(1,bw-3)}" height="${Math.max(0.5,y2-y1)}" rx="2" fill="${c}"${se.s?` stroke="${se.s}" stroke-width="1"`:''}><title>${esc(se.n+' – '+cl+' : '+fmt(v))}</title></rect>`;
      if(nb<=12) s+=`<text x="${x0+j*bw+(bw-3)/2}" y="${v>=0?y1-5:y2+13}" text-anchor="middle" font-size="11" fill="#5d5e60">${esc(fmt(v))}</text>`; });
    const mx=Math.max(6,Math.floor(gw/6.2)); s+=`<text x="${pad+gw*i+gw/2}" y="${h-12}" text-anchor="middle" font-size="11" fill="#838485">${esc(cl.length>mx?cl.slice(0,mx-1)+'…':cl)}<title>${esc(cl)}</title></text>`; });
  s+=`<line x1="${pad}" x2="${w-10}" y1="${Y(0)}" y2="${Y(0)}" stroke="#77787a"/>`;
  if(legend&&series.length>1){ let lx=pad; series.forEach(se=>{ const c=Array.isArray(se.c)?se.c[0]:se.c; s+=`<rect x="${lx}" y="4" width="12" height="12" rx="2" fill="${c}"${se.s?` stroke="${se.s}"`:''}/><text x="${lx+16}" y="14" font-size="12" fill="#1A171B">${esc(se.n)}</text>`; lx+=Math.max(90,se.n.length*7+30); }); }
  return s+'</svg>'; }
function tileChart(t,{w=760,h=320,slide=false}={}){
  const ty=tileChartType(t); if(ty==='none') return ''; const ss=tileSlots(); if(!ss.length) return '<p class="muted">Chargez au moins un FEC.</p>';
  const col={N:YC.N,N1:YC.N1,N2:YC.N2}, f=v=>tileFmt(t.fmt,v);
  if(ty==='years'){ const ch=[...ss].reverse(), R=ch.map(s=>tileCalc(t,compute(s)));
    return svgVBars(ch.map(s=>SLOTLBL[s]+' '+yearLbl(s)),[{n:t.title||'Ratio',vals:R.map(r=>r&&r.v),c:ch.map(s=>col[s]),s:null}],{w,h,fmt:f,legend:false}); }
  if(ty==='comp'){ const T=t.terms.filter(x=>x.t!=='c'); if(!T.length) return '<p class="muted">Aucune composante (seules des constantes).</p>';
    return svgVBars(T.map(termLbl),ss.map(s=>({n:SLOTLBL[s]+' '+yearLbl(s),c:col[s],s:YS[s],vals:T.map(x=>termVal(compute(s),x))})),{w,h,fmt:keur}); }
  const pc=catCols(), show=ss.slice(0,2), sz=slide?Math.max(110,Math.min(220,h-150)):Math.min(190,h-70);
  const blocks=show.map(s=>{ const W=tileWeights(t,compute(s)); if(!W.length) return ''; const pos=W.filter(p=>p.v>0), tot=pos.reduce((a,p)=>a+p.v,0);
    const parts=W.map((p,j)=>({...p,c:pc[j%pc.length]}));
    return `<div class="tw"><b>${esc(SLOTLBL[s]+' '+yearLbl(s))}</b>${svgDonut(parts,{size:sz,th:Math.round(sz/6),center:keur(tot)})}<div class="twl">${parts.filter(p=>Math.abs(p.v)>=0.5).map(p=>`<div><span class="sw" style="background:${p.c}"></span>${esc(p.l)} : <b>${p.v>0&&tot?pct(p.v/tot):'–'}</b> <span class="muted">${eur(p.v)}</span></div>`).join('')}</div></div>`; }).filter(Boolean);
  return blocks.length?`<div class="tws">${blocks.join('')}</div>`:'<p class="muted">Poids relatifs : ajoutez une opération « Somme » d\'au moins deux éléments (ou enchaînez au moins deux opérandes par + / −).</p>'; }
const TILE_PRESETS={
  blank:{l:'Tuile vierge',t:{title:'',terms:[{t:'r',ref:'22'}],fmt:'pct',chart:'auto'}},
  hono:{l:'Poids des honoraires en % du CA',t:{title:'Poids des honoraires en % du chiffre d\'affaires',terms:[{t:'r',ref:'22'},{op:'/',t:'k',ref:'d_ca'}],fmt:'pct',chart:'years'}},
  fonct:{l:'Charges de fonctionnement : poids et composantes',t:{title:'Charges de fonctionnement en % du chiffre d\'affaires',terms:[{t:'sum',refs:['r:12','r:13','r:14','r:15','r:16','r:17']},{op:'/',t:'i',ref:'sig:ca'}],fmt:'pct',chart:'weights'}},
  pers:{l:'Charges de personnel en % du CA',t:{title:'Charges de personnel en % du chiffre d\'affaires',terms:[{t:'i',ref:'sig:pers'},{op:'/',t:'i',ref:'sig:ca'}],fmt:'pct',chart:'years'}},
  dso:{l:'Délai de règlement clients (jours)',t:{title:'Délai moyen de règlement clients',terms:[{t:'i',ref:'B:clients'},{op:'/',t:'i',ref:'sig:ca'},{op:'*',t:'i',ref:'e:len'}],fmt:'days',chart:'years'}},
  marge:{l:'Marge commerciale : total CA − achats',t:{title:'Marge commerciale',terms:[{t:'k',ref:'d_ca'},{op:'-',t:'i',ref:'sig:ach'}],fmt:'eur',chart:'comp'}},
  tmarge:{l:'Taux de marge commerciale : (total CA − achats) ÷ total CA',t:{title:'Taux de marge commerciale',terms:[{t:'k',ref:'d_ca'},{op:'-',t:'i',ref:'sig:ach'},{op:'/',t:'k',ref:'d_ca'}],fmt:'pct',chart:'years'}},
  endet:{l:'Endettement : emprunts / capitaux propres',t:{title:"Taux d'endettement",terms:[{t:'i',ref:'B:empOnly'},{op:'/',t:'i',ref:'B:cp'}],fmt:'pct',chart:'comp'}}};
function normTerm(x,i){ if(!x||typeof x!=='object'||!TTYPES[x.t]) return null; const o={t:x.t}; if(i){ o.op=TOPS[x.op]?x.op:'+'; const pv=Math.round(+x.p); o.p=pv>=1&&pv<=TERM_MAX?pv:Math.min(i,TERM_MAX); }
  if(x.t==='c'){ const v=+x.v; o.v=isFinite(v)?v:0; }
  else if(x.t==='a'){ o.refs=Array.isArray(x.refs)?[...new Set(x.refs.filter(r=>typeof r==='string'&&/^[A-Za-z0-9]{1,30}$/.test(r)))].slice(0,300):[]; o.num=x.num!==false; o.lib=x.lib!==false; }
  else if(x.t==='sum') o.refs=Array.isArray(x.refs)?[...new Set(x.refs.filter(r=>typeof r==='string'&&/^[rk]:[A-Za-z0-9_\-]{1,40}$/.test(r)))].slice(0,200):[];
  else o.ref=String(x.ref??'').slice(0,60);
  return o; }
function normTiles(a){ if(!Array.isArray(a)) return []; const ids=new Set(), out=[];
  a.slice(0,TILE_MAX).forEach(t=>{ if(!t||typeof t!=='object') return; let id=String(t.id??''); if(!/^[a-z0-9]{4,24}$/i.test(id)||ids.has(id)) id=newId(); ids.add(id);
    const terms=(Array.isArray(t.terms)?t.terms:[]).slice(0,TERM_MAX).map((x,i)=>normTerm(x,i)).filter(Boolean); if(terms[0]){ delete terms[0].op; delete terms[0].p; } terms.forEach((x,i)=>{ if(i&&!x.op) x.op='+'; if(i&&!x.p) x.p=Math.min(i,TERM_MAX); });
    out.push({id,title:String(t.title??'').replace(/[\u0000-\u001F]/g,' ').slice(0,200),terms,fmt:TFMT[t.fmt]?t.fmt:'pct',chart:TCHART[t.chart]?t.chart:'auto',comment:String(t.comment??'').slice(0,5000)}); });
  return out; }
function tileRefOpts(sel,kind){ const P=pl();
  if(kind==='r') return P.cats.map(([k,l])=>{ const cs=P.byCat[k]||[]; return cs.length?`<optgroup label="${esc(l)}">${cs.map(c=>`<option value="${esc(c)}" ${c===sel?'selected':''}>${esc(c+' – '+P.rub[c].l)}</option>`).join('')}</optgroup>`:''; }).join('')+(sel&&!P.rub[sel]?`<option value="${esc(sel)}" selected>⚠ rubrique ${esc(sel)} introuvable</option>`:'');
  if(kind==='k'){ const L=P.layout.filter(x=>x.t==='cum'); return L.map(x=>`<option value="${esc(x.id)}" ${x.id===sel?'selected':''}>${esc(x.l)}</option>`).join('')+(sel&&!P.lay[sel]?`<option value="${esc(sel)}" selected>⚠ cumul introuvable</option>`:'')+(!L.length?'<option value="">(aucun cumul)</option>':''); }
  let g='', h=''; indList().forEach(([k,l,gr])=>{ if(gr!==g){ if(g) h+='</optgroup>'; g=gr; h+=`<optgroup label="${esc(gr)}">`; } h+=`<option value="${esc(k)}" ${k===sel?'selected':''}>${esc(l)}</option>`; }); return h+'</optgroup>'; }
function tileTermHtml(t,x,i){ const P=pl(), d=`data-ti="${i}"`;
  let ctl;
  if(x.t==='c') ctl=`<input type="text" class="tc" ${d} data-tf="v" value="${esc(String(x.v).replace('.',','))}" inputmode="decimal" style="width:120px">`;
  else if(x.t==='sum'){ const on=new Set(x.refs);
    const items=[...P.layout.filter(y=>y.t==='rub'&&P.rub[y.c]).map(y=>['r:'+y.c,y.c+' – '+P.rub[y.c].l]),...P.layout.filter(y=>y.t==='cum').map(y=>['k:'+y.id,'Σ '+y.l])];
    ctl=`<details class="tsum"><summary>${x.refs.length?esc(x.refs.length+' élément(s) : '+x.refs.map(r=>refLbl(r).replace(/^Cumul – /,'Σ ')).join(' + ')):'Choisir les éléments à additionner…'}</summary><div class="comp">${items.map(([r,l])=>`<label><input type="checkbox" ${d} data-tsr="${esc(r)}" ${on.has(r)?'checked':''}>${esc(l)}</label>`).join('')}</div></details>`; }
  else if(x.t==='a'){ const ix=accIndex(), on=new Set(x.refs), all=[...ix.keys()].sort((p,q)=>p.localeCompare(q));
    const sel=x.refs.filter(n=>!ix.has(n)); // comptes choisis absents des FEC chargés
    const row=n=>`<label data-an="${esc((n+' '+(ix.get(n)||'')).toLowerCase())}"><input type="checkbox" ${d} data-tacc="${esc(n)}" ${on.has(n)?'checked':''}><b>${esc(n)}</b> ${esc(ix.get(n)||'(absent des FEC chargés)')}</label>`;
    ctl=`<div class="tacc"><details class="tsum"><summary>${x.refs.length?esc(x.refs.length+' compte(s) : '+x.refs.map(n=>accLbl({},n,ix)).join(' + ')):'Choisir un ou plusieurs comptes…'}</summary>
      <input type="search" ${d} data-tas="1" placeholder="Rechercher par numéro ou libellé (ex. 6226, honoraires)…" style="width:100%;margin-top:4px">
      <div class="comp tacl">${all.length||sel.length?[...x.refs.filter(n=>ix.has(n)),...sel].map(row).join('')+all.filter(n=>!on.has(n)).map(row).join(''):'<span class="muted">Chargez au moins un FEC.</span>'}</div>
      <div class="muted" style="margin-top:4px">Solde de chaque exercice : créditeur positif pour les classes 1 et 7, débiteur positif pour les autres classes (charges et actif).</div></details>
      <span class="muted">Légende :</span><label class="row muted"><input type="checkbox" ${d} data-tf="num" ${x.num!==false?'checked':''}> numéro</label><label class="row muted"><input type="checkbox" ${d} data-tf="lib" ${x.lib!==false?'checked':''}> libellé</label></div>`; }
  else ctl=`<select ${d} data-tf="ref" style="max-width:420px">${tileRefOpts(x.ref,x.t)}</select>`;
  const np=Math.max(t.terms.length-1,termPri(x,i)), pri=i?`<select ${d} data-tf="p" class="tpri" title="Ordre de priorité : les opérations (1) sont effectuées en premier, puis (2), etc. ; à priorité égale, de gauche à droite">${Array.from({length:np},(_,k)=>`<option value="${k+1}" ${termPri(x,i)===k+1?'selected':''}>(${k+1})</option>`).join('')}</select>`:'';
  return `<div class="tterm">${pri}${i?`<select ${d} data-tf="op" class="top">${Object.entries(TOPS).map(([k,l])=>`<option value="${k}" ${x.op===k?'selected':''}>${TOPS_S[k]} ${l}</option>`).join('')}</select>`:'<span class="tpri0"></span><span class="top0">=</span>'}<select ${d} data-tf="t">${Object.entries(TTYPES).map(([k,l])=>`<option value="${k}" ${x.t===k?'selected':''}>${l}</option>`).join('')}</select>${ctl}<button class="mini danger" ${d} data-tdel="1" title="Retirer l'opération">✕</button></div>`; }
function tileHtml(t,idx,n){ const ss=tileSlots(), R=ss.map(s=>({s,r:tileCalc(t,compute(s))})), err=R.find(x=>x.r&&x.r.err);
  return `<div class="card tile" data-tile="${esc(t.id)}"><div class="row"><input type="text" class="ttl" data-tf="title" value="${esc(t.title)}" placeholder="Titre de la tuile"><button class="mini" data-tmv="-1" ${idx?'':'disabled'} title="Monter">▲</button><button class="mini" data-tmv="1" ${idx<n-1?'':'disabled'} title="Descendre">▼</button><button class="mini" data-tdup="1">Dupliquer</button><button class="mini danger" data-tdelt="1">Supprimer</button></div>
   <div class="tcalc"><h3>Calcul <span class="muted" style="font-weight:400">(priorité (1) effectuée en premier, puis (2)… ; à priorité égale, de gauche à droite)</span></h3>${t.terms.map((x,i)=>tileTermHtml(t,x,i)).join('')}<button class="mini" data-tadd="1">+ Ajouter une opération</button>
   <div class="row" style="margin-top:8px"><label class="row muted">Format <select data-tf="fmt">${Object.entries(TFMT).map(([k,l])=>`<option value="${k}" ${t.fmt===k?'selected':''}>${l}</option>`).join('')}</select></label><label class="row muted">Graphique <select data-tf="chart">${Object.entries(TCHART).map(([k,l])=>`<option value="${k}" ${t.chart===k?'selected':''}>${l}${k==='auto'?' ('+TCHART[tileChartType(Object.assign({},t,{chart:'auto'}))].toLowerCase()+')':''}</option>`).join('')}</select></label></div>
   <div class="tform muted">${esc(tileFormula(t))}</div></div>
   ${ss.length?`<table class="t tres"><tr><th>Exercice</th>${R.map(x=>`<th>${SLOTLBL[x.s]} (${esc(yearLbl(x.s))})</th>`).join('')}${R.length>1?'<th>Var. N/N-1</th>':''}</tr><tr><td>Résultat</td>${R.map(x=>`<td><b>${tileFmt(t.fmt,x.r.v)}</b></td>`).join('')}${R.length>1?`<td>${tileVar(t.fmt,R[0].r.v,R[1].r.v)||'–'}</td>`:''}</tr></table>`:'<p class="muted">Chargez au moins un FEC pour calculer la tuile.</p>'}
   ${err?`<div class="warn">${esc(err.r.err)}</div>`:''}
   <div class="tchart">${tileChart(t)}</div>
   <label class="f">Commentaire (repris sur la diapositive)<textarea data-tf="comment" rows="3">${esc(t.comment)}</textarea></label></div>`; }
function renderRatios(){
  const g=$('#tileGrid'); if(!g) return; const T=D.tiles;
  $('#tileCount').textContent=T.length?`${T.length} tuile(s)`:'Aucune tuile : créez-en une à partir d\'un modèle.';
  g.innerHTML=T.map((t,i)=>tileHtml(t,i,T.length)).join(''); }
/* Filtre de la liste des comptes d'une opération « Compte » (numéro ou libellé, plusieurs mots possibles) */
function tileAccFilter(inp){ const w=inp.value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/\s+/).filter(Boolean);
  inp.closest('.tacc').querySelectorAll('[data-an]').forEach(l=>{ const t=l.dataset.an.normalize('NFD').replace(/[\u0300-\u036f]/g,''); l.hidden=!!w.length&&!l.querySelector('input').checked&&!w.every(x=>t.includes(x)); }); }
function tileOf(el){ const c=el.closest('[data-tile]'); return c?D.tiles.find(t=>t.id===c.dataset.tile):null; }
/* Rendu différé d'une tuile : évite un re-rendu imbriqué lorsque le champ modifié perd le focus pendant son remplacement */
function tileRefresh(t,after){ clearTimeout(tileRefresh.h[t.id]); tileRefresh.h[t.id]=setTimeout(()=>{ delete tileRefresh.h[t.id];
  const el=document.querySelector(`#tileGrid [data-tile="${CSS.escape(t.id)}"]`); if(!el||!D.tiles.includes(t)) return renderRatios(); el.outerHTML=tileHtml(t,D.tiles.indexOf(t),D.tiles.length); if(after) after(); },0); }
tileRefresh.h={};
function ratiosEvents(){ const g=$('#tileGrid');
  g.addEventListener('input',e=>{ const el=e.target, t=tileOf(el); if(!t) return; const f=el.dataset.tf; if(el.dataset.tas){ tileAccFilter(el); return; }
    if(f==='title'||f==='comment'){ t[f]=el.value.slice(0,f==='title'?200:5000); save(); } });
  g.addEventListener('change',e=>{ const el=e.target, t=tileOf(el); if(!t) return; const f=el.dataset.tf, i=+el.dataset.ti;
    if(f==='title'||f==='comment') return;
    if(f==='fmt'||f==='chart') t[f]=el.value;
    else if(el.dataset.tsr){ const x=t.terms[i]; x.refs=x.refs.filter(r=>r!==el.dataset.tsr); if(el.checked) x.refs.push(el.dataset.tsr); save(); const keep=el.closest('details').open; tileRefresh(t,()=>{ if(!keep) return; const d=document.querySelector(`#tileGrid [data-tile="${CSS.escape(t.id)}"] [data-ti="${i}"]`); const det=d&&d.closest('.tterm')?.querySelector('details'); if(det) det.open=true; }); return; }
    else if(el.dataset.tacc){ const x=t.terms[i], n=el.dataset.tacc, q=(el.closest('.tacc').querySelector('[data-tas]')||{}).value||''; x.refs=x.refs.filter(r=>r!==n); if(el.checked) x.refs.push(n); save();
      tileRefresh(t,()=>{ const d=document.querySelector(`#tileGrid [data-tile="${CSS.escape(t.id)}"] [data-tas][data-ti="${i}"]`); if(!d) return; d.closest('details').open=true; d.value=q; tileAccFilter(d); }); return; }
    else if(el.dataset.tas) return;
    else if(f==='num'||f==='lib') t.terms[i][f]=el.checked;
    else if(f==='op') t.terms[i].op=el.value;
    else if(f==='p') t.terms[i].p=Math.max(1,Math.min(TERM_MAX,+el.value||1));
    else if(f==='ref') t.terms[i].ref=el.value;
    else if(f==='v'){ const v=parseNum(el.value); t.terms[i].v=v; }
    else if(f==='t'){ const o=t.terms[i], ty=el.value, n={t:ty}; if(i){ n.op=o.op||'+'; n.p=termPri(o,i); }
      if(ty==='c') n.v=ty===o.t?o.v:0; else if(ty==='a'){ n.refs=[]; n.num=true; n.lib=true; } else if(ty==='sum') n.refs=o.t==='r'?['r:'+o.ref]:o.t==='k'?['k:'+o.ref]:[];
      else if(ty==='r') n.ref=o.t==='sum'&&o.refs[0]&&o.refs[0].startsWith('r:')?o.refs[0].slice(2):(pl().byCat.CA||[])[0]||D.plan.rub[0].c;
      else if(ty==='k') n.ref=(pl().layout.find(x=>x.t==='cum')||{}).id||''; else n.ref='sig:ca';
      t.terms[i]=n; }
    save(); tileRefresh(t); });
  g.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const t=tileOf(b); if(!t) return; const T=D.tiles, i=T.indexOf(t);
    if(b.dataset.tadd){ if(t.terms.length>=TERM_MAX) return alert(`${TERM_MAX} opérations au plus par tuile.`); t.terms.push(t.terms.length?{op:'/',p:Math.min(TERM_MAX,Math.max(0,...t.terms.slice(1).map((x,k)=>termPri(x,k+1)))+1),t:'i',ref:'sig:ca'}:{t:'i',ref:'sig:ca'}); save(); tileRefresh(t); }
    else if(b.dataset.tdel){ const k=+b.dataset.ti; t.terms.splice(k,1); if(t.terms[0]){ delete t.terms[0].op; delete t.terms[0].p; } save(); tileRefresh(t); }
    else if(b.dataset.tmv){ const j=i+(+b.dataset.tmv); if(j<0||j>=T.length) return; T[i]=T[j]; T[j]=t; save(); renderRatios(); }
    else if(b.dataset.tdup){ if(T.length>=TILE_MAX) return alert(`${TILE_MAX} tuiles au plus par dossier.`); const c=JSON.parse(JSON.stringify(t)); c.id=newId(); c.title=(t.title||'Ratio')+' (copie)'; T.splice(i+1,0,c); save(); renderRatios(); }
    else if(b.dataset.tdelt){ if(!confirm(`Supprimer la tuile « ${t.title||'sans titre'} » ?`)) return; T.splice(i,1); delete D.options.slides['tile:'+t.id]; save(); renderRatios(); } });
  $('#tileAdd').onclick=()=>{ if(D.tiles.length>=TILE_MAX) return alert(`${TILE_MAX} tuiles au plus par dossier.`); const p=TILE_PRESETS[$('#tileModel').value]||TILE_PRESETS.blank, t=normTiles([JSON.parse(JSON.stringify(p.t))])[0];
    t.terms.forEach((x,i)=>{ if(x.t==='sum') x.refs=x.refs.filter(r=>refVal({v:{}},r)!=null); if(x.t==='k'&&!pl().lay[x.ref]) t.terms[i]=Object.assign(i?{op:x.op}:{},{t:'i',ref:'sig:ca'}); }); D.tiles.push(t); save(); renderRatios(); // cumul absent de la structure : remplacé par le chiffre d'affaires
    setTimeout(()=>{ const el=document.querySelector(`#tileGrid [data-tile="${CSS.escape(t.id)}"]`); if(el){ el.scrollIntoView({block:'start',behavior:'smooth'}); const ti=el.querySelector('input.ttl'); if(ti&&!t.title) ti.focus(); } },50); };
  $('#tileModel').innerHTML=Object.entries(TILE_PRESETS).map(([k,v])=>`<option value="${k}">${esc(v.l)}</option>`).join(''); }

/* Couleurs de restitution : N (couleur pleine) / N-1 (gris clair cerné) / N-2 – pilotées par l'onglet Style */
let YC={N:'#4A5568',N1:'#CECECF',N2:'#969AA1'}, YS={N1:'#A2A2A3'};
/* CA mensuel : une teinte par rubrique de CA, du plus foncé (1re rubrique, près de l'axe) au plus clair ; dégradés N / N-1 / N-2 */
const CAM_COL0={N:['#303643','#4A5568','#767D8A','#A7AAB0','#D4D5D8'],N1:['#797A7B','#98999A','#B4B4B6','#CECECF','#E8E8E8']};
let CAM_COL=JSON.parse(JSON.stringify(CAM_COL0));
function camCols(slot,n){ const g=CAM_COL[slot]||CAM_COL.N; if(n<=1) return [g[1]]; if(n<=g.length) return g.slice(0,n); // au-delà de 5 rubriques : interpolation sur le dégradé
  return Array.from({length:n},(_,i)=>{const t=i*(g.length-1)/(n-1), a=Math.floor(t), b=Math.min(g.length-1,a+1); return mixHex(g[a],g[b],t-a);}); }

/* ======================= STYLE (palette des sorties PDF et trame du cabinet) ======================= */
const K_STYLE='bi_autdos_style_v1', K_CAB='bi_autdos_cab_v1';
// [clé, sortie, groupe, libellé, défaut, déclinable avec la couleur de base, transparent autorisé]
const ST_F=[
 ['cr_acc','cr','Général',"Couleur d'accent (filets, repère du titre, exercice)",'#4A5568',1],
 ['cr_dark','cr','Général','Couleur secondaire (ombre du repère du titre)','#1A171B',0],
 ['cr_sep','cr','Général','Lignes séparatrices','#EDEEEE',1],
 ['cr_thbg','cr','Lignes','En-tête du tableau – fond','#4A5568',1],
 ['cr_thtx','cr','Lignes','En-tête du tableau – texte','#FFFFFF',0],
 ['cr_hbg','cr','Lignes','Titres de section (PRODUITS, CHARGES…) – fond','#F6F6F6',1],
 ['cr_htx','cr','Lignes','Titres de section – texte','#4A5568',1],
 ['cr_rowbg','cr','Lignes','Rubriques – fond','#FFFFFF',0],
 ['cr_rowtx','cr','Lignes','Rubriques – texte','#1A171B',0],
 ['cr_totbg','cr','Lignes','Sous-totaux – fond','#EEEFF0',1],
 ['cr_tottx','cr','Lignes','Sous-totaux – texte','#1A171B',0],
 ['cr_resbg','cr','Lignes','Résultats – fond','#CED3DB',1],
 ['cr_restx','cr','Lignes','Résultats – texte','#000000',0],
 ['cr_acctx','cr','Lignes','Comptes dépliés – texte','#656667',0],
 ['cr_nbg','cr','Colonnes','Montants N – fond','#BABABA',0,1],
 ['cr_ntx','cr','Colonnes','Montants N – texte','#1A171B',0],
 ['cr_n1bg','cr','Colonnes','Montants N-1 – fond','#BABABA',0,1],
 ['cr_n1tx','cr','Colonnes','Montants N-1 – texte','#000000',0],
 ['cr_pbg','cr','Colonnes','% CA – fond','',0,1],
 ['cr_ptx','cr','Colonnes','% CA – texte','#000000',0],
 ['cr_vbg','cr','Colonnes','Variations – fond','',0,1],
 ['cr_pos','cr','Colonnes','Variation favorable','#1E8C5A',0],
 ['cr_neg','cr','Colonnes','Variation défavorable','#C8323F',0],
 ['s_pri','s','Général','Couleur principale (titres, en-têtes, couverture, pied de page)','#4A5568',1],
 ['s_dark','s','Général','Couleur secondaire (repères, bandeau de variation, étiquettes)','#1A171B',0],
 ['s_ink','s','Général','Texte','#1A171B',0],
 ['s_mut','s','Général','Texte secondaire','#838485',0],
 ['s_card','s','Général','Fond des cartes et commentaires','#F7F7F7',1],
 ['s_cardb','s','Général','Bordure des cartes','#E9EAEA',1],
 ['s_yN','s','Exercices','Exercice N (graphiques)','#4A5568',1],
 ['s_yN1','s','Exercices','Exercice N-1 (graphiques)','#CECECF',1],
 ['s_yN1s','s','Exercices','Exercice N-1 – contour et courbe de trésorerie','#A2A2A3',1],
 ['s_yN2','s','Exercices','Exercice N-2 (graphiques)','#969AA1',1],
 ['s_tn1','s','Exercices','Étiquette N-1 (et montant N-1 des cartes)','#909192',1],
 ['s_tn2','s','Exercices','Étiquette N-2','#969AA1',1],
 ['s_pale','s','Exercices','Carte N-1 – fond','#EEEEEF',1],
 ['s_hl','s','Tableaux','Lignes clés (CA, résultats, totaux) – fond','#4A5568',1],
 ['s_hltx','s','Tableaux','Lignes clés – texte','#FFFFFF',0],
 ['s_zebra','s','Tableaux','Lignes alternées – fond','#F6F6F6',1],
 ['s_n1tx','s','Tableaux','Montants N-1 – texte','#A2A2A3',1],
 ['s_sectx','s','Tableaux','% CA du détail des charges externes – texte','#909192',1],
 ['s_good','s','Tableaux','Écart favorable','#1E8C5A',0],
 ['s_bad','s','Tableaux','Écart défavorable','#C8323F',0],
 ['s_c1','s','Graphiques','Répartition du CA – 1re rubrique (et couleur de la marge du donut résultat)','#4A5568',1],
 ['s_c2','s','Graphiques','Répartition du CA – 2e rubrique (et part du résultat)','#969AA1',1],
 ['s_c3','s','Graphiques','Répartition du CA – 3e rubrique','#B3B4B5',1],
 ['s_c4','s','Graphiques','Répartition du CA – 4e rubrique','#929395',1],
 ['s_c5','s','Graphiques','Répartition du CA – 5e rubrique','#C8323F',0],
 ['s_c6','s','Graphiques','Répartition du CA – 6e rubrique (au-delà : couleurs reprises dans l\'ordre)','#1A171B',0]];
const UI_TINTS=["#363e4c", "#4a5568", "#6d7482", "#838485", "#929395", "#b3b4b5", "#cdcfd1", "#e4e5e6", "#e9eaea", "#ebeced", "#eeeff0", "#f2f2f2", "#f4f4f4", "#f5f5f6", "#f6f6f6", "#f7f7f7", "#fafafa"];
const ST_DEF=Object.assign({cr_sepOn:true},Object.fromEntries(ST_F.map(f=>[f[0],f[4].toLowerCase()])));
function stFrom(o){ const r=Object.assign({},ST_DEF); o=o||{};
  ST_F.forEach(f=>{const v=o[f[0]]; if(typeof v==='string'&&(/^#[0-9a-f]{6}$/i.test(v)||(f[6]&&v===''))) r[f[0]]=v.toLowerCase();}); if(typeof o.cr_sepOn==='boolean') r.cr_sepOn=o.cr_sepOn; return r; }
let ST=(()=>{let o={}; try{o=JSON.parse(localStorage.getItem(K_STYLE)||'{}')||{};}catch(e){} return stFrom(o);})();
function saveSt(){try{localStorage.setItem(K_STYLE,JSON.stringify(ST));}catch(e){}}
const catCols=()=>[ST.s_c1,ST.s_c2,ST.s_c3,ST.s_c4,ST.s_c5,ST.s_c6];
function rgbHsl([r,g,b]){r/=255;g/=255;b/=255; const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2; let h=0,s=0; if(mx!==mn){const d=mx-mn; s=l>0.5?d/(2-mx-mn):d/(mx+mn); h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4; h/=6;} return [h,s,l];}
function hslHex([h,s,l]){ const f=n=>{const k=(n+h*12)%12, a=s*Math.min(l,1-l); const c=l-a*Math.max(-1,Math.min(k-3,9-k,1)); return Math.round(c*255).toString(16).padStart(2,'0');}; return '#'+f(0)+f(8)+f(4); }
/* Transpose une couleur de la charte d'origine (from) vers une nouvelle couleur de base (to) : rotation de teinte, saturation proportionnelle, clarté recalée (0 et 1 fixes) */
function recolor(c,from,to){ if(!c) return c; if(!to||from.toLowerCase()===to.toLowerCase()) return c.toLowerCase();
  const C=rgbHsl(hexRgb(c)), F=rgbHsl(hexRgb(from)), T=rgbHsl(hexRgb(to));
  const h=((C[0]+T[0]-F[0])%1+1)%1; const s=Math.min(1,F[1]>0.02?C[1]*T[1]/F[1]:T[1]);
  const l=C[2]<=F[2]?C[2]*T[2]/(F[2]||1):T[2]+(C[2]-F[2])*(1-T[2])/((1-F[2])||1);
  return hslHex([h,s,Math.max(0,Math.min(1,l))]); }
function mixHex(a,b,t){const A=hexRgb(a),B=hexRgb(b); return '#'+A.map((x,i)=>Math.round(x*(1-t)+B[i]*t).toString(16).padStart(2,'0')).join('');}
function applyStyle(){
  const S=ST, tr=v=>v||'transparent';
  YC={N:S.s_yN,N1:S.s_yN1,N2:S.s_yN2}; YS={N1:S.s_yN1s};
  CAM_COL={N:CAM_COL0.N.map(c=>recolor(c,ST_DEF.s_yN,S.s_yN)), N1:CAM_COL0.N1.map(c=>recolor(c,ST_DEF.s_yN1,S.s_yN1)), N2:CAM_COL0.N.map(c=>recolor(c,ST_DEF.s_yN,S.s_yN2))};
  const hlDef=S.s_hl===ST_DEF.s_hl&&S.s_hltx===ST_DEF.s_hltx;
  const gDef=S.s_good===ST_DEF.s_good, bDef=S.s_bad===ST_DEF.s_bad;
  let css=`.a4{--c-acc:${S.cr_acc};--c-dark:${S.cr_dark};--c-sep:${S.cr_sepOn?S.cr_sep:'transparent'};--c-thbg:${S.cr_thbg};--c-thtx:${S.cr_thtx};--c-hbg:${S.cr_hbg};--c-htx:${S.cr_htx};--c-rowbg:${S.cr_rowbg};--c-rowtx:${S.cr_rowtx};--c-totbg:${S.cr_totbg};--c-tottx:${S.cr_tottx};--c-resbg:${S.cr_resbg};--c-restx:${S.cr_restx};--c-acctx:${S.cr_acctx};--c-nbg:${tr(S.cr_nbg)};--c-ntx:${S.cr_ntx};--c-n1bg:${tr(S.cr_n1bg)};--c-n1tx:${S.cr_n1tx};--c-pbg:${tr(S.cr_pbg)};--c-ptx:${S.cr_ptx};--c-vbg:${tr(S.cr_vbg)};--c-pos:${S.cr_pos};--c-neg:${S.cr_neg}}\n`;
  css+=`.slide{--blue:${S.s_pri};--ink:${S.s_ink};--mut:${S.s_mut};--s-dark:${S.s_dark};--s-card:${S.s_card};--s-cardb:${S.s_cardb};--s-pale:${S.s_pale};--s-tn1:${S.s_tn1};--s-tn2:${S.s_tn2};--s-hl:${S.s_hl};--s-hltx:${S.s_hltx};--s-zebra:${S.s_zebra};--s-n1tx:${S.s_n1tx};--s-sectx:${S.s_sectx}`
    +(hlDef?'':`;--s-hlsub:${mixHex(S.s_hltx,S.s_hl,0.2)}`)+(gDef?'':`;--s-goodbg:${mixHex(S.s_good,'#ffffff',0.85)};--s-goodtx:${S.s_good}`)+(bDef?'':`;--s-badbg:${mixHex(S.s_bad,'#ffffff',0.87)};--s-badtx:${S.s_bad}`)+'}';
  // teinte d'accent de l'interface : transposition de la charte neutre vers la couleur principale
  css+=`\n:root{${UI_TINTS.map(h=>`--u${h.slice(1)}:${recolor(h,ST_DEF.s_pri,S.s_pri)}`).join(';')}}`;
  const el=document.getElementById('stVars'); if(el) el.textContent=css;
  const tc=document.querySelector('meta[name="theme-color"]'); if(tc) tc.setAttribute('content',S.s_pri);
}
function renderStyle(){
  renderCab();
  const row=f=>{const [k,,,l,,,opt]=f; const v=ST[k]; const off=opt&&!v; const c=v||'#ffffff';
    return `<div class="bcrow${off?' off':''}" data-strow="${k}"><input type="color" data-st="${k}" value="${c}" title="Sélecteur RVB"><input type="text" data-sth="${k}" value="${off?'':c.toUpperCase()}" placeholder="aucun" maxlength="7" spellcheck="false">${opt?`<label class="none"><input type="checkbox" data-stn="${k}" ${off?'checked':''}> aucun</label>`:''}<span class="nm">${esc(l)}${v!==ST_DEF[k]?' <span class="tag">modifiée</span>':''}</span></div>`;};
  const grid=out=>{let h='',g=''; ST_F.filter(f=>f[1]===out).forEach(f=>{ if(f[2]!==g){g=f[2]; h+=`<h3>${esc(g)}</h3>`;} h+=row(f);}); return h;};
  $('#stCr').innerHTML=grid('cr'); $('#stSl').innerHTML=grid('s')+`<h3>Bilan</h3><p class="muted" style="grid-column:1/-1;margin:0">Sections du graphique de bilan : déclinées de la couleur principale, sauf celles personnalisées dans l'onglet Bilan comparé (prioritaires).</p>`;
  $('#stCrSep').checked=ST.cr_sepOn; $('#stCrSep').onchange=()=>{ST.cr_sepOn=$('#stCrSep').checked; stChanged();};
  const set=(k,v,src)=>{ ST[k]=v; const r=document.querySelector(`[data-strow="${k}"]`); if(r){ r.classList.toggle('off',!v); const t=r.querySelector('[data-sth]'), p=r.querySelector('[data-st]'), n=r.querySelector('[data-stn]');
      if(t&&src!=='t') t.value=v?v.toUpperCase():''; if(p&&src!=='p'&&v) p.value=v; if(n) n.checked=!v; } stChanged(true); };
  document.querySelectorAll('[data-st]').forEach(el=>el.oninput=()=>set(el.dataset.st,el.value.toLowerCase(),'p'));
  document.querySelectorAll('[data-stn]').forEach(el=>el.onchange=()=>set(el.dataset.stn,el.checked?'':(document.querySelector(`[data-st="${el.dataset.stn}"]`).value||'#ffffff'),'n'));
  document.querySelectorAll('[data-sth]').forEach(el=>{ el.oninput=()=>{ let v=el.value.trim(); if(!v.startsWith('#')) v='#'+v; if(/^#[0-9a-f]{6}$/i.test(v)){el.style.borderColor=''; set(el.dataset.sth,v.toLowerCase(),'t');} else el.style.borderColor='var(--red)'; };
    el.onchange=()=>{ const v=ST[el.dataset.sth]; el.value=v?v.toUpperCase():''; el.style.borderColor=''; }; });
  renderStylePrev();
}
let stT=null;
function stChanged(soft){ saveSt(); applyStyle(); clearTimeout(stT); stT=setTimeout(()=>{ if(soft) renderStylePrev(); else renderStyle(); },soft?120:0); }
function renderStylePrev(){
  if(!exOf('N')){ $('#stCrPrev').innerHTML='<p class="muted">Chargez au moins le FEC de l\'exercice N pour afficher l\'aperçu.</p>'; $('#stSlPrev').innerHTML=''; return; }
  $('#stCrPrev').innerHTML=crPdfHtml(9.6);
  const keep=['cover','bilan','ca','camois','sig','ext'], sl=buildSlides().filter(x=>keep.includes(x.id));
  $('#stSlPrev').innerHTML=sl.map(x=>`<div class="holder">${x.h}</div>`).join('');
}

/* ======================= UI : PARAMÉTRAGE ======================= */
function safeName(x,def){ return (x||def).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[\\/:*?"<>|]+/g,'').trim().replace(/\s+/g,'_')||def; }
function planChanged(){ save(); invalidate(); buildCatOptions(); clearTimeout(planChanged.t); planChanged.t=setTimeout(renderParam,0); } // rendu différé : évite un re-rendu imbriqué lors de la perte de focus d'un champ
function nextRubCode(){ return String(Math.max(45,...D.plan.rub.map(r=>+r.c||0))+1); }
function nextBilCode(){ let i=1; while(D.plan.bil.some(b=>b.c==='B'+i)) i++; return 'B'+i; }
function moveIn(arr,item,dir,same){ const idx=arr.indexOf(item); let j=idx+dir; while(j>=0&&j<arr.length&&!same(arr[j])) j+=dir; if(j<0||j>=arr.length) return; arr[idx]=arr[j]; arr[j]=item; }
function dropTarget(c){ // supprime les règles et imputations forcées visant une rubrique / un poste supprimé
  D.plan.rules=D.plan.rules.filter(r=>r[1]!==c); for(const n in D.overrides) if(D.overrides[n]===c) delete D.overrides[n];
  if(D.options.varCh) delete D.options.varCh[c];
  if(D.plan.layout){ D.plan.layout=D.plan.layout.filter(x=>!(x.t==='rub'&&x.c===c)); D.plan.layout.forEach(x=>{ if(x.t==='cum') x.comp=x.comp.filter(([k])=>k!=='r:'+c); }); }
  (D.tiles||[]).forEach(t=>t.terms.forEach(x=>{ if(x.t==='sum') x.refs=x.refs.filter(k=>k!=='r:'+c); })); }
/* ---- Structure de restitution personnalisée ---- */
function layCustom(){ if(!D.plan.layout) D.plan.layout=JSON.parse(JSON.stringify(pl().layout)); return D.plan.layout; } // la première modification fige la structure par défaut
/* Place une rubrique (nouvelle ou changée de catégorie) dans une structure personnalisée : après la dernière rubrique de sa catégorie,
   et dans chaque cumul qui comprend déjà toutes les autres rubriques de cette catégorie avec le même signe */
function layPlaceRub(c){ const L=D.plan.layout; if(!L) return;
  const i=L.findIndex(x=>x.t==='rub'&&x.c===c); if(i>=0) L.splice(i,1);
  L.forEach(x=>{ if(x.t==='cum') x.comp=x.comp.filter(([k])=>k!=='r:'+c); });
  layInsertRub(L,D.plan.rub,c,D.plan.cats);
  const r=D.plan.rub.find(y=>y.c===c); if(!r) return; let peers=D.plan.rub.filter(y=>y.cat===r.cat&&y.c!==c).map(y=>'r:'+y.c);
  // catégorie vide : cumuls qui comprennent toutes les rubriques de même nature (ex. « Résultat avant impôt » pour une charge)
  if(!peers.length) peers=D.plan.rub.filter(y=>y.c!==c&&CAT_CH[y.cat]===CAT_CH[r.cat]&&(y.cat===CAT_FIX)===(r.cat===CAT_FIX)).map(y=>'r:'+y.c); if(!peers.length) return;
  L.forEach(x=>{ if(x.t!=='cum') return; const m=new Map(x.comp), sg=m.get(peers[0]); if(sg==null||!peers.every(p=>m.get(p)===sg)) return;
    let at=-1; x.comp.forEach(([k],j)=>{ if(peers.includes(k)) at=j; }); x.comp.splice(at+1,0,['r:'+c,sg]); }); }
/* Contrôle : la dernière ligne « Résultat » de la structure doit valoir produits − charges (toutes rubriques) */
function layControl(){ const P=pl(), tg=[...P.layout].reverse().find(x=>x.t==='cum'&&x.st==='res'); if(!tg) return {tg:null,miss:[]};
  const co=cumCoefs(tg.id), cN=compute('N');
  const miss=D.plan.rub.map(r=>{ const exp=CAT_CH[r.cat]?-1:1, eff=co[r.c]||0; return exp===eff?null:{r,exp,eff,imp:cN?(eff-exp)*natSign(r.c)*(cN.v[r.c]||0):null}; }).filter(Boolean);
  return {tg,miss}; }
function layCompLbl(ref){ const P=pl(); if(ref.startsWith('r:')){ const r=P.rub[ref.slice(2)]; return r?r.l:'?'; } const x=P.lay[ref.slice(2)]; return x?'Σ '+x.l:'?'; }
function layWouldCycle(id,ref){ if(!ref.startsWith('k:')) return false; const P=pl(), seen=new Set();
  const go=k=>{ if(k===id) return true; if(seen.has(k)) return false; seen.add(k); const x=P.lay[k]; return !!x&&(x.comp||[]).some(([r])=>r.startsWith('k:')&&go(r.slice(2))); }; return go(ref.slice(2)); }
const openComp=new Set();
function renderLayout(){
  const box=$('#parLay'); if(!box) return; const P=pl(), custom=!!D.plan.layout, ctl=layControl();
  const mv=id=>`<span class="grip">⠿</span><button class="mini" data-lmv="${esc(id)}" data-d="-1" title="Monter">▲</button> <button class="mini" data-lmv="${esc(id)}" data-d="1" title="Descendre">▼</button>`;
  const del=id=>`<button class="danger mini" data-ldel="${esc(id)}">Supprimer</button>`;
  const {ruleN,nUsed}=parCounts();
  let h=`<div class="${custom?'warn':'ok'}" style="margin-top:0">${custom?'<b>Structure personnalisée.</b> Une rubrique ajoutée ou changée de catégorie est placée après la dernière rubrique de sa catégorie et ajoutée aux cumuls qui comprennent toutes les autres rubriques de cette catégorie.':'<b>Structure d\'origine</b> (présentation par défaut). Tout déplacement ou toute modification de cumul, de titre ou d\'espace la personnalise ; le bouton « Rétablir la structure par défaut » la restaure.'}</div>`;
  if(ctl.tg&&ctl.miss.length) h+=`<div class="warn"><b>Contrôle :</b> la ligne « ${esc(ctl.tg.l)} » ne correspond pas à produits − charges pour ${ctl.miss.length} rubrique(s) : ${ctl.miss.map(m=>`${esc(m.r.c+' – '+m.r.l)} (attendu ${m.exp>0?'+':'−'}, retenu ${m.eff>0?'+'+m.eff:m.eff<0?'−'+(-m.eff):'absent'}${m.imp!=null&&Math.abs(m.imp)>=0.5?', incidence N '+sgn(m.imp):''})`).join(' ; ')}. Revoyez ses composantes.</div>`;
  else if(!ctl.tg) h+='<div class="warn"><b>Contrôle :</b> aucune ligne de cumul de type « Résultat » dans la structure.</div>';
  h+='<table class="t par lay"><tr><th style="width:92px">Ordre</th><th class="l" style="width:90px">Type</th><th class="l">Libellé</th><th class="l">Catégorie / composition / format</th><th title="Comptes imputés sur les exercices chargés">Comptes</th><th>Règles</th><th></th></tr>';
  P.layout.forEach(x=>{ const id=esc(x.id);
    if(x.t==='rub'){ const r=P.rub[x.c]; if(!r) return;
      const lk=LOCK_CAT.has(r.c), rc=esc(r.c);
      h+=`<tr data-li="${id}"><td>${mv(x.id)}</td><td class="l"><span class="ltag rub">RUBRIQUE</span></td><td class="l"><span class="rcode">${rc}</span><input type="text" data-yl="${rc}" value="${esc(r.l)}" style="width:calc(100% - 40px);min-width:200px"></td>
        <td class="l">${lk?`<span class="muted" title="Traitement du dirigeant inchangé">${esc(CAT_LBL[r.cat])} (verrouillé)</span>`:`<select data-yc="${rc}" style="max-width:330px">${P.cats.map(([k,l])=>`<option value="${k}" ${k===r.cat?'selected':''}>${esc(l)} (${CAT_CH[k]?'charge':'produit'})</option>`).join('')}</select>`}</td>
        <td>${NOMAP.has(r.c)?'<span class="muted" title="Saisie par exercice en 2. Import FEC">saisie</span>':nUsed(r.c)}</td><td>${ruleN[r.c]||''}</td><td>${lk?'':`<button class="danger mini" data-ydel="${rc}">Supprimer</button>`}</td></tr>`; }
    else if(x.t==='cum'){ const op=openComp.has(x.id);
      h+=`<tr data-li="${id}" class="k-cum"><td>${mv(x.id)}</td><td class="l"><span class="ltag cum">CUMUL</span></td><td class="l"><input type="text" data-ll="${id}" value="${esc(x.l)}" style="width:100%;min-width:240px;font-weight:700"></td>
        <td class="l" colspan="3"><select data-lst="${id}"><option value="tot" ${x.st!=='res'?'selected':''}>Sous-total</option><option value="res" ${x.st==='res'?'selected':''}>Résultat</option></select> <button class="mini" data-lcomp="${id}">${op?'Masquer':'Composantes'} (${x.comp.length})</button> <span class="muted">${esc(x.comp.slice(0,4).map(([r,s])=>(s<0?'− ':'+ ')+layCompLbl(r)).join(' '))}${x.comp.length>4?' …':''}</span></td><td>${del(x.id)}</td></tr>`;
      if(op){ const cm=new Map(x.comp);
        const opts=P.layout.filter(y=>(y.t==='rub'&&P.rub[y.c])||(y.t==='cum'&&y.id!==x.id)).map(y=>{ const ref=y.t==='rub'?'r:'+y.c:'k:'+y.id, s=cm.get(ref), cyc=y.t==='cum'&&layWouldCycle(x.id,ref);
          return `<label${cyc?' style="opacity:.4" title="Référence circulaire"':''}><input type="checkbox" data-cc="${id}" data-ref="${esc(ref)}" ${s?'checked':''} ${cyc?'disabled':''}><select data-cs="${id}" data-ref="${esc(ref)}"><option value="1" ${s!==-1?'selected':''}>+</option><option value="-1" ${s===-1?'selected':''}>−</option></select>${y.t==='cum'?'<b>Σ '+esc(y.l)+'</b>':esc(P.rub[y.c].l)}</label>`; }).join('');
        h+=`<tr class="k-comp"><td></td><td colspan="6"><div class="comp">${opts}</div><div class="muted" style="margin-top:4px">Valeurs naturelles (produits et charges positifs) : ex. Résultat = + produits − charges ; Charges d'exploitation = + chaque rubrique de charges.</div></td></tr>`; } }
    else if(x.t==='ttl') h+=`<tr data-li="${id}" class="k-ttl"><td>${mv(x.id)}</td><td class="l"><span class="ltag ttl">TITRE</span></td><td class="l"><input type="text" data-ll="${id}" value="${esc(x.l)}" style="width:100%;min-width:240px"></td><td colspan="3"></td><td>${del(x.id)}</td></tr>`;
    else if(x.t==='blank') h+=`<tr data-li="${id}"><td>${mv(x.id)}</td><td class="l"><span class="ltag blank">ESPACE</span></td><td class="l muted">(ligne vide : PDF du compte de résultat)</td><td class="l" colspan="3"><select data-lsz="${id}"><option value="1" ${x.sz!==0.5?'selected':''}>Espace simple</option><option value="0.5" ${x.sz===0.5?'selected':''}>Demi-espace</option></select></td><td>${del(x.id)}</td></tr>`;
    else h+=`<tr data-li="${id}" class="k-cum"><td>${mv(x.id)}</td><td class="l"><span class="ltag fix">CALCULÉ</span></td><td class="l">Charges d'exploitation fixes <span class="muted">(non cochées « Ch. var. »)</span></td><td colspan="3"></td><td>${del(x.id)}</td></tr>`; });
  box.innerHTML=h+'</table>'+`<div class="row" style="margin-top:10px"><input type="text" id="newLayLbl" placeholder="Libellé de la nouvelle ligne" style="min-width:260px"><select id="newLayCat" title="Catégorie de la nouvelle rubrique" style="max-width:300px">${P.cats.map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('')}</select><button class="mini" id="layAddRub">+ Rubrique</button><button class="mini" id="layAddCum">+ Cumul</button><button class="mini" id="layAddTtl">+ Titre</button><button class="mini" id="layAddBlank">+ Espace</button>${P.layout.some(x=>x.t==='fix')?'':'<button class="mini" id="layAddFix">+ Charges d\'exploitation fixes</button>'}<span class="muted">Une rubrique est placée après la dernière rubrique de sa catégorie ; les autres lignes sont ajoutées en fin de structure : faites-les glisser à l'emplacement voulu.</span><span style="flex:1"></span><button class="danger" id="layDef" ${custom?'':'disabled'}>Rétablir la structure par défaut</button></div>`;
  const L=id=>layCustom().find(x=>x.id===id);
  box.querySelectorAll('[data-ll]').forEach(el=>el.onchange=()=>{ const v=el.value.trim(); const x=L(el.dataset.ll); if(!x) return; if(x.t==='cum'&&!v){ el.value=x.l; return; } x.l=v; planChanged(); });
  const rubOf=c=>D.plan.rub.find(r=>r.c===c);
  box.querySelectorAll('[data-yl]').forEach(el=>el.onchange=()=>{ const r=rubOf(el.dataset.yl), v=el.value.trim(); if(!v){ el.value=r.l; return; } if(v===r.l) return; r.l=v; planChanged(); });
  box.querySelectorAll('[data-yc]').forEach(el=>el.onchange=()=>{ const r=rubOf(el.dataset.yc), a=D.plan.rub; a.splice(a.indexOf(r),1); r.cat=el.value; a.push(r); layPlaceRub(r.c); planChanged(); });
  box.querySelectorAll('[data-ydel]').forEach(el=>el.onclick=()=>{ const c=el.dataset.ydel, r=rubOf(c), u=usage(c);
    if(!confirm(`Supprimer la rubrique « ${c} – ${r.l} » ?`+(u.ru||u.ov?`\n${u.ru} règle(s) d'imputation et ${u.ov} imputation(s) forcée(s) la visant seront supprimées ; les comptes concernés repasseront en imputation automatique.`:''))) return;
    D.plan.rub=D.plan.rub.filter(x=>x!==r); dropTarget(c); planChanged(); });
  $('#layAddRub').onclick=()=>{ const el=$('#newLayLbl'), v=el.value.trim(); if(!v){ el.focus(); return; } const c=nextRubCode(); D.plan.rub.push({c,l:v,cat:$('#newLayCat').value}); layPlaceRub(c); el.value='';
    planChanged(); setTimeout(()=>{ const tr=box.querySelector(`[data-yl="${CSS.escape(c)}"]`); if(tr) tr.closest('tr').scrollIntoView({block:'center'}); },60); };
  box.querySelectorAll('[data-lst]').forEach(el=>el.onchange=()=>{ L(el.dataset.lst).st=el.value; planChanged(); });
  box.querySelectorAll('[data-lsz]').forEach(el=>el.onchange=()=>{ L(el.dataset.lsz).sz=+el.value; planChanged(); });
  box.querySelectorAll('[data-lcomp]').forEach(el=>el.onclick=()=>{ const id=el.dataset.lcomp; openComp.has(id)?openComp.delete(id):openComp.add(id); renderLayout(); });
  const setComp=(id,ref)=>{ const on=box.querySelector(`[data-cc="${CSS.escape(id)}"][data-ref="${CSS.escape(ref)}"]`).checked, s=+box.querySelector(`[data-cs="${CSS.escape(id)}"][data-ref="${CSS.escape(ref)}"]`).value, x=L(id);
    x.comp=x.comp.filter(([r])=>r!==ref); if(on){ const ord=D.plan.layout.map(y=>y.t==='rub'?'r:'+y.c:'k:'+y.id); x.comp.push([ref,s]); x.comp.sort((a,b)=>ord.indexOf(a[0])-ord.indexOf(b[0])); } planChanged(); };
  box.querySelectorAll('[data-cc]').forEach(el=>el.onchange=()=>setComp(el.dataset.cc,el.dataset.ref));
  box.querySelectorAll('[data-cs]').forEach(el=>el.onchange=()=>{ const cb=box.querySelector(`[data-cc="${CSS.escape(el.dataset.cs)}"][data-ref="${CSS.escape(el.dataset.ref)}"]`); if(cb.checked) setComp(el.dataset.cs,el.dataset.ref); });
  box.querySelectorAll('[data-ldel]').forEach(el=>el.onclick=()=>{ const a=layCustom(), x=a.find(y=>y.id===el.dataset.ldel); if(!x) return;
    if(x.t==='cum'){ const used=a.filter(y=>y.t==='cum'&&y.comp.some(([k])=>k==='k:'+x.id)).length, ut=(D.tiles||[]).filter(t=>t.terms.some(z=>(z.t==='k'&&z.ref===x.id)||(z.t==='sum'&&z.refs.includes('k:'+x.id)))).length;
      if(!confirm(`Supprimer le cumul « ${x.l} » ?`+(used||ut?`\nIl est utilisé par ${used} autre(s) cumul(s) et ${ut} tuile(s) de ratios libres : ces références seront retirées.`:''))) return;
      a.forEach(y=>{ if(y.t==='cum') y.comp=y.comp.filter(([k])=>k!=='k:'+x.id); }); }
    D.plan.layout=a.filter(y=>y!==x); planChanged(); });
  box.querySelectorAll('[data-lmv]').forEach(el=>el.onclick=()=>{ const a=layCustom(), x=a.find(y=>y.id===el.dataset.lmv), i=a.indexOf(x), j=i+(+el.dataset.d); if(j<0||j>=a.length) return; a[i]=a[j]; a[j]=x; planChanged(); });
  const add=(t)=>{ const l=$('#newLayLbl').value.trim(), a=layCustom();
    if(t==='cum') a.push({id:lid(),t,l:l||'Nouveau cumul',st:'tot',comp:[]}); else if(t==='ttl') a.push({id:lid(),t,l:l||'Titre'}); else if(t==='blank') a.push({id:lid(),t,sz:1}); else a.push({id:lid(),t:'fix'});
    if(t==='cum') openComp.add(a[a.length-1].id); planChanged(); setTimeout(()=>{ const rows=box.querySelectorAll('tr[data-li]'); rows.length&&rows[rows.length-1].scrollIntoView({block:'center'}); },60); };
  $('#layAddCum').onclick=()=>add('cum'); $('#layAddTtl').onclick=()=>add('ttl'); $('#layAddBlank').onclick=()=>add('blank'); const af=$('#layAddFix'); if(af) af.onclick=()=>add('fix');
  $('#layDef').onclick=()=>{ if(!confirm('Rétablir la structure par défaut du compte de résultat ?\nLes cumuls, titres et espaces personnalisés seront supprimés (les tuiles de ratios libres qui y font référence afficheront « référence introuvable », sauf pour les cumuls par défaut).')) return; D.plan.layout=null; planChanged(); };
  initLayDrag(box); }
/* Glisser-déposer des lignes de la structure */
function initLayDrag(box){ const tbl=box.querySelector('table'); if(!tbl) return; let src=null,tgt=null,after=false;
  const clear=()=>tbl.querySelectorAll('.dropB,.dropA').forEach(r=>r.classList.remove('dropB','dropA'));
  tbl.addEventListener('mousedown',e=>{ const tr=e.target.closest('tr[data-li]'); if(tr&&!e.target.closest('input,select,textarea,button,option,label')) tr.draggable=true; });
  tbl.addEventListener('mouseup',()=>tbl.querySelectorAll('tr[draggable]').forEach(r=>r.removeAttribute('draggable')));
  tbl.addEventListener('dragstart',e=>{ src=e.target.closest&&e.target.closest('tr[data-li]'); if(!src){e.preventDefault();return;} e.dataTransfer.effectAllowed='move'; try{e.dataTransfer.setData('text/plain',src.dataset.li);}catch(_){} setTimeout(()=>src&&src.classList.add('dragging'),0); });
  tbl.addEventListener('dragover',e=>{ if(!src) return; const tr=e.target.closest('tr[data-li]'); clear(); tgt=null; if(!tr||tr===src) return; e.preventDefault(); e.dataTransfer.dropEffect='move'; tgt=tr; const rc=tr.getBoundingClientRect(); after=e.clientY>rc.top+rc.height/2; tr.classList.add(after?'dropA':'dropB'); });
  tbl.addEventListener('dragleave',e=>{ if(!tbl.contains(e.relatedTarget)) clear(); });
  tbl.addEventListener('drop',e=>{ e.preventDefault(); clear(); if(!src||!tgt) return; const a=layCustom(), x=a.find(y=>y.id===src.dataset.li), y=a.find(z=>z.id===tgt.dataset.li); if(!x||!y) return;
    a.splice(a.indexOf(x),1); a.splice(a.indexOf(y)+(after?1:0),0,x); planChanged(); });
  tbl.addEventListener('dragend',()=>{ clear(); if(src){ src.classList.remove('dragging'); src.removeAttribute('draggable'); } src=null; tgt=null; }); }
/* Comptes imputés (exercices chargés) et règles d'imputation par rubrique / poste */
function parCounts(){ const used={}; SLOTS.forEach(s=>{const c=compute(s); if(!c) return; for(const k in c.accRows){ const u=used[k]||(used[k]=new Set()); c.accRows[k].forEach(o=>u.add(o.num)); }});
  const ruleN={}; D.plan.rules.forEach(r=>ruleN[r[1]]=(ruleN[r[1]]||0)+1); return {ruleN,nUsed:c=>used[c]?used[c].size:0}; }
function usage(c){ let ov=0; for(const n in D.overrides) if(D.overrides[n]===c) ov++; return {ov,ru:D.plan.rules.filter(r=>r[1]===c).length}; }
function renderParam(){
  $('#parDos').textContent=dosLabel({name:D.company.name});
  const {ruleN,nUsed}=parCounts();
  // Postes du bilan
  const tOpts=t=>Object.entries(BTYPES).map(([x,y])=>`<option value="${x}" ${x===t?'selected':''}>${esc(y)}</option>`).join('');
  let b='<table class="t par"><tr><th style="width:92px">Ordre</th><th>Code</th><th style="text-align:left">Libellé</th><th style="text-align:left">Traitement au bilan</th><th>Comptes imputés</th><th>Règles</th><th></th></tr>';
  D.plan.bil.forEach((x,i)=>{ b+=`<tr data-dg="bil" data-c="${esc(x.c)}" title="Cliquer-glisser la ligne pour la déplacer"><td><span class="grip">⠿</span><button class="mini" data-bmv="${esc(x.c)}" data-d="-1" ${i?'':'disabled'}>▲</button> <button class="mini" data-bmv="${esc(x.c)}" data-d="1" ${i<D.plan.bil.length-1?'':'disabled'}>▼</button></td><td>${esc(x.c)}</td>
    <td class="l"><input type="text" data-bl="${esc(x.c)}" value="${esc(x.l)}" style="width:100%;min-width:240px"></td><td class="l"><select data-bt="${esc(x.c)}">${tOpts(x.t)}</select></td><td>${nUsed(x.c)}</td><td>${ruleN[x.c]||''}</td><td><button class="danger mini" data-bdel="${esc(x.c)}">Supprimer</button></td></tr>`;});
  b+=`<tr><td></td><td></td><td class="l"><input type="text" id="parBilNew" placeholder="Nouveau poste du bilan" style="min-width:240px"></td><td class="l"><select id="parBilNewT">${tOpts('DIV')}</select></td><td colspan="3" class="l"><button class="mini" id="parBilAdd">+ Ajouter</button></td></tr>`;
  $('#parBil').innerHTML=b+'</table>';
  // Règles
  const tgt=catOptionsHtml.replace('<option value="">— auto —</option>','');
  const list=D.plan.rules.map((r,i)=>({p:r[0],c:r[1],i})).sort((a,c)=>a.p.localeCompare(c.p));
  let g='<table class="t par" style="max-width:820px"><tr><th>Préfixe de compte</th><th style="text-align:left">Imputation</th><th></th></tr>';
  list.forEach(o=>{const bad=!validCat(o.c); g+=`<tr class="${bad?'bad':''}"><td><input type="text" data-pp="${o.i}" value="${esc(o.p)}" style="width:110px" inputmode="numeric"></td><td class="l"><select data-pt="${o.i}" style="max-width:420px">${bad?`<option value="${esc(o.c)}">⚠ cible inexistante (${esc(o.c)}) – règle ignorée</option>`:''}${tgt}</select></td><td><button class="danger mini" data-pdel="${o.i}">Supprimer</button></td></tr>`;});
  g+=`<tr><td><input type="text" id="parRuleP" placeholder="Préfixe" style="width:110px" inputmode="numeric"></td><td class="l"><select id="parRuleT" style="max-width:420px">${tgt}</select></td><td><button class="mini" id="parRuleAdd">+ Ajouter</button></td></tr>`;
  $('#parRules').innerHTML=g+'</table>';
  document.querySelectorAll('select[data-pt]').forEach(el=>el.value=D.plan.rules[+el.dataset.pt][1]);
  const bilOf=c=>D.plan.bil.find(x=>x.c===c);
  // Événements – bilan
  document.querySelectorAll('[data-bl]').forEach(el=>el.onchange=()=>{const x=bilOf(el.dataset.bl), v=el.value.trim(); if(!v){el.value=x.l;return;} if(v===x.l) return; x.l=v; planChanged();});
  document.querySelectorAll('[data-bt]').forEach(el=>el.onchange=()=>{bilOf(el.dataset.bt).t=el.value; planChanged();});
  document.querySelectorAll('[data-bmv]').forEach(el=>el.onclick=()=>{moveIn(D.plan.bil,bilOf(el.dataset.bmv),+el.dataset.d,()=>true); planChanged();});
  document.querySelectorAll('[data-bdel]').forEach(el=>el.onclick=()=>{const c=el.dataset.bdel, x=bilOf(c), u=usage(c);
    if(!confirm(`Supprimer le poste du bilan « ${x.l} » ?`+(u.ru||u.ov?`\n${u.ru} règle(s) d'imputation et ${u.ov} imputation(s) forcée(s) le visant seront supprimées.`:''))) return;
    D.plan.bil=D.plan.bil.filter(y=>y!==x); dropTarget(c); planChanged();});
  $('#parBilAdd').onclick=()=>{const v=$('#parBilNew').value.trim(); if(!v){$('#parBilNew').focus();return;} D.plan.bil.push({c:nextBilCode(),l:v,t:$('#parBilNewT').value}); planChanged();};
  // Événements – règles
  const okP=(p,i)=>{ if(!/^\d+$/.test(p)){alert('Le préfixe doit être composé de chiffres uniquement.');return false;} if(D.plan.rules.some((r,j)=>j!==i&&r[0]===p)){alert(`Une règle existe déjà pour le préfixe ${p}.`);return false;} return true; };
  document.querySelectorAll('[data-pp]').forEach(el=>el.onchange=()=>{const i=+el.dataset.pp, p=el.value.trim(); if(p===D.plan.rules[i][0]) return; if(!okP(p,i)){el.value=D.plan.rules[i][0];return;} D.plan.rules[i][0]=p; planChanged();});
  document.querySelectorAll('[data-pt]').forEach(el=>el.onchange=()=>{D.plan.rules[+el.dataset.pt][1]=el.value; planChanged();});
  document.querySelectorAll('[data-pdel]').forEach(el=>el.onclick=()=>{const i=+el.dataset.pdel; if(!confirm(`Supprimer la règle « ${D.plan.rules[i][0]} » ?`)) return; D.plan.rules.splice(i,1); planChanged();});
  $('#parRuleAdd').onclick=()=>{const p=$('#parRuleP').value.trim(); if(!okP(p,-1)) return; D.plan.rules.push([p,$('#parRuleT').value]); planChanged();};
  $('#parRuleP').onkeydown=e=>{if(e.key==='Enter') $('#parRuleAdd').click();};
  initParDrag($('#parBil'));
  renderLayout(); testRule();
}
/* Glisser-déposer des lignes du paramétrage (rubriques et postes du bilan) */
function initParDrag(box){
  if(!box) return; const tbl=box.querySelector('table'); if(!tbl) return;
  const FORM='input,select,textarea,button,option';
  let src=null, tgt=null, after=false;
  const clear=()=>tbl.querySelectorAll('.dropB,.dropA,.dropNo').forEach(r=>r.classList.remove('dropB','dropA','dropNo'));
  // la ligne n'est « draggable » que si le clic ne part pas d'un champ (sélection de texte préservée)
  tbl.addEventListener('mousedown',e=>{ const tr=e.target.closest('tr[data-dg]'); if(tr&&!e.target.closest(FORM)) tr.draggable=true; });
  tbl.addEventListener('mouseup',()=>tbl.querySelectorAll('tr[draggable]').forEach(r=>r.removeAttribute('draggable')));
  tbl.addEventListener('dragstart',e=>{ src=e.target.closest&&e.target.closest('tr[data-dg]'); if(!src){e.preventDefault();return;}
    e.dataTransfer.effectAllowed='move'; try{e.dataTransfer.setData('text/plain',src.dataset.c);}catch(_){}
    setTimeout(()=>{ if(!src) return; src.classList.add('dragging'); if(src.dataset.dg==='cat') tbl.querySelectorAll(`tr[data-cat="${src.dataset.c}"],tr[data-dz="${src.dataset.c}"]`).forEach(r=>r.classList.add('dragging')); },0); });
  // catégorie déplacée : la zone de dépôt est le bloc entier (en-tête → ligne d'ajout) d'une autre catégorie de même nature
  const catBlock=k=>[tbl.querySelector(`tr[data-dz="${k}"][data-pos="start"]`),tbl.querySelector(`tr[data-dz="${k}"][data-pos="end"]`)];
  const catOfRow=tr=>tr&&(tr.dataset.cat||tr.dataset.dz)||null;
  const allowed=tr=>{ if(!src||!tr||tr===src) return false;
    if(src.dataset.dg==='bil') return tr.dataset.dg==='bil';
    if(src.dataset.dg==='cat'){ const k=catOfRow(tr); if(!k||k===src.dataset.c) return false; const h=catBlock(k)[0]; return !!h&&h.dataset.grp===src.dataset.grp; }
    const cat=tr.dataset.cat||tr.dataset.dz; if(!cat) return false;
    return !(LOCK_CAT.has(src.dataset.c)&&cat!==src.dataset.cat); };
  tbl.addEventListener('dragover',e=>{ if(!src) return; const tr=e.target.closest('tr'); clear(); tgt=null;
    if(!tr||tr===src||!(tr.dataset.dg||tr.dataset.dz)) return;
    if(src.dataset.dg==='cat'&&catOfRow(tr)===src.dataset.c) return; // survol de sa propre catégorie : neutre
    if(!allowed(tr)){ tr.classList.add('dropNo'); return; }
    e.preventDefault(); e.dataTransfer.dropEffect='move'; tgt=tr;
    if(src.dataset.dg==='cat'){ const [hd,en]=catBlock(catOfRow(tr)); const top=hd.getBoundingClientRect().top, bot=(en||hd).getBoundingClientRect().bottom;
      after=e.clientY>(top+bot)/2; (after?(en||hd):hd).classList.add(after?'dropA':'dropB'); return; }
    if(tr.dataset.dz){ after=tr.dataset.pos==='end'; tr.classList.add(after?'dropB':'dropA'); return; } // en-tête : début de catégorie ; ligne d'ajout : fin
    const rc=tr.getBoundingClientRect(); after=e.clientY>rc.top+rc.height/2; tr.classList.add(after?'dropA':'dropB'); });
  tbl.addEventListener('dragleave',e=>{ if(!tbl.contains(e.relatedTarget)) clear(); });
  tbl.addEventListener('drop',e=>{ e.preventDefault(); const s=src, t=tgt, af=after; clear(); if(!s||!t) return;
    if(s.dataset.dg==='cat'){ const a=D.plan.cats, k=s.dataset.c, y=catOfRow(t); if(!y||a.indexOf(k)<0||a.indexOf(y)<0) return;
      a.splice(a.indexOf(k),1); a.splice(a.indexOf(y)+(af?1:0),0,k); D.plan.cats=normCats(a); planChanged(); return; }
    if(s.dataset.dg==='bil'){ const a=D.plan.bil, x=a.find(y=>y.c===s.dataset.c), y=a.find(z=>z.c===t.dataset.c); if(!x||!y) return;
      a.splice(a.indexOf(x),1); a.splice(a.indexOf(y)+(af?1:0),0,x); planChanged(); return; }
    const a=D.plan.rub, r=a.find(x=>x.c===s.dataset.c); if(!r) return;
    const cat=t.dataset.cat||t.dataset.dz, moved=r.cat!==cat; a.splice(a.indexOf(r),1); r.cat=cat;
    if(t.dataset.dg==='rub'){ const y=a.find(x=>x.c===t.dataset.c); a.splice(a.indexOf(y)+(af?1:0),0,r); }
    else { const inCat=a.filter(x=>x.cat===cat&&x!==r);
      if(!inCat.length) a.push(r); else if(t.dataset.pos==='start') a.splice(a.indexOf(inCat[0]),0,r); else a.splice(a.indexOf(inCat[inCat.length-1])+1,0,r); }
    if(moved) layPlaceRub(r.c); planChanged(); });
  tbl.addEventListener('dragend',()=>{ clear(); tbl.querySelectorAll('tr.dragging').forEach(r=>r.classList.remove('dragging')); if(src) src.removeAttribute('draggable'); src=null; tgt=null; });
}
function testRule(){ const el=$('#parTest'), out=$('#parTestRes'); if(!el||!out) return; const n=el.value.trim();
  if(!n){out.textContent='';return;} if(!/^\d+$/.test(n)){out.textContent='Saisissez un numéro de compte.';return;}
  if(!/^[1-7]/.test(n)){out.textContent='Hors classes 1 à 7 : exclu de l\'analyse.';return;}
  const r=pl().rules.find(([p])=>n.startsWith(p)); const ov=D.overrides[n]&&validCat(D.overrides[n])?D.overrides[n]:null;
  out.innerHTML=(r?`Règle « ${esc(r[0])} » → <b>${esc(catLabel(r[1]))}</b>`:'Aucune règle : <b>AJUSTEMENT MANUEL</b>')+(ov?` · imputation forcée dans ce dossier : <b>${esc(catLabel(ov))}</b>`:''); }
function exportPlan(){
  const obj={type:'bi-autdos-plan',version:1,denomination:D.company.name||'',date:new Date().toISOString(),plan:D.plan};
  const b=new Blob([JSON.stringify(obj,null,1)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b);
  a.download=`BI_PC_${safeName(D.company.name,'SansNom')}.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); }
async function importPlan(f){
  try{ const j=JSON.parse(await f.text());
    const ty=j&&typeof j.type==='string'?j.type:''; const src=/^[a-z0-9]+-autdos-plan$/i.test(ty)?j.plan:(/^[a-z0-9]+-autdos$/i.test(ty)&&j.data?j.data.plan:null);
    if(!src) throw new Error('fichier de paramétrage non reconnu'); const np=normalizePlan(src); if(!np) throw new Error('structure du paramétrage invalide');
    const from=j.denomination||(j.data&&j.data.company&&j.data.company.name)||'fichier importé';
    if(!confirm(`Remplacer le paramétrage du dossier « ${dosLabel({name:D.company.name})} » par celui de « ${from} » ?\n(${np.rub.length} rubriques, ${np.bil.length} postes du bilan, ${np.rules.length} règles)\nLes imputations forcées visant une rubrique absente du paramétrage importé seront supprimées.`)) return;
    D.plan=np; PL=null; CATC.clear(); for(const n in D.overrides) if(!validCat(D.overrides[n])) delete D.overrides[n];
    planChanged(); $('#parMsg').innerHTML=`<div class="ok">Paramétrage importé depuis « ${esc(f.name)} ».</div>`;
  }catch(err){ $('#parMsg').innerHTML=`<div class="warn">Import impossible : ${esc(err.message)}</div>`; } }

/* ======================= DIAPORAMA ======================= */
/* ======================= PARAMÉTRAGE DU CABINET =======================
   Données cabinet (dénomination, logo, palette, table des ratios sectoriels) : enregistrées dans ce navigateur uniquement,
   jamais dans le code publié ni dans l'export d'un dossier. Échange entre postes : fichier BI_Param_Style_(dénomination).json */
const CAB_FMT='bi-agence-cabinet', CAB_FMT_OLD=['bi-autres-cabinet'];
const CAB_NM_MAX=120, LOGO_MAX_BYTES=2*1024*1024, LOGO_W=800, LOGO_H=600, LOGO_SRC_MAX=10000, LOGO_SRC_PX=50e6, CAB_FILE_MAX=8*1024*1024, RATIOS_MAX=2*1024*1024;
const PNG_URL=/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/, HEX=/^#[0-9a-f]{6}$/i, EXT_KEY=/^[a-z][a-z0-9_]{0,39}$/i;
const cleanNm=v=>String(v??'').replace(/[\u0000-\u001F\u007F-\u009F]/g,' ').replace(/\s+/g,' ').trim();
let LOGO='', CAB_NM='', RATIOS=null, STX={}; // STX : couleurs propres à un autre outil (agences immobilières), conservées pour l'export
(()=>{ let o={}; try{o=JSON.parse(localStorage.getItem(K_CAB)||'{}')||{};}catch(e){}
  const nm=cleanNm(o.denomination); if(nm.length<=CAB_NM_MAX) CAB_NM=nm;
  if(typeof o.logo==='string'&&o.logo.length<=LOGO_MAX_BYTES*1.4&&PNG_URL.test(o.logo)) LOGO=o.logo;
  try{ RATIOS=checkRatios(o.ratios); }catch(e){ RATIOS=null; }
  try{ STX=checkExtra(o.paletteExtra); }catch(e){ STX={}; } })();
function saveCab(){ try{ localStorage.setItem(K_CAB,JSON.stringify({denomination:CAB_NM,logo:LOGO,ratios:RATIOS,paletteExtra:STX})); }
  catch(e){ alert('Enregistrement du paramétrage cabinet impossible dans le navigateur ('+e.message+').'); } }
function appTitle(){ return 'Analyse financière - Autres dossiers'+(CAB_NM?' – '+CAB_NM:''); }
function cabHdr(){ const im=$('#hdrCab'), sp=$('#hdrCabSep'); if(im){ if(LOGO){ im.src=LOGO; im.hidden=false; } else { im.hidden=true; im.removeAttribute('src'); } } if(sp) sp.hidden=!LOGO;
  const nm=$('#hdrCabNm'); if(nm) nm.textContent=CAB_NM; document.title=appTitle(); }
function renderCab(){ const pv=$('#cabLogoPrev'); if(pv) pv.innerHTML=LOGO?`<img src="${LOGO}" alt="Logo du cabinet">`:'<span class="muted">Aucun logo</span>';
  const del=$('#btnCabLogoDel'); if(del) del.disabled=!LOGO;
  const nm=$('#cabNm'); if(nm&&document.activeElement!==nm) nm.value=CAB_NM;
  const inf=$('#cabFileInfo'); if(inf){ const ry=RATIOS?ratiosYear(RATIOS):null;
    inf.innerHTML=`Fichier « <b>${esc(cabFileName())}</b> » : dénomination, logo, palette et table des ratios sectoriels. `
      +(RATIOS?`Table des ratios présente dans ce navigateur${ry?' (année la plus récente : '+ry+')':''} : non exploitée par cet outil, elle est conservée et réexportée telle quelle. `:'Aucune table de ratios dans ce navigateur : le fichier exporté n\'en contiendra pas. ')
      +'L\'import remplace strictement le paramétrage actuel (une valeur absente du fichier reprend la valeur neutre). Le fichier est contrôlé avant tout changement : format, couleurs #rrvvbb, dénomination de 120 caractères au plus, logo PNG / JPEG / WebP vérifié puis ré-encodé, structure de la table des ratios. En cas d\'anomalie, rien n\'est modifié.'; } }
function cabChanged(){ saveCab(); cabHdr(); renderCab(); renderStylePrev(); }

/* ---- Contrôles ---- */
function checkExtra(o){ const r={}; if(o==null) return r; if(typeof o!=='object'||Array.isArray(o)) throw new Error('palette : structure invalide');
  const known=new Set([...ST_F.map(f=>f[0]),'cr_sepOn']); let n=0;
  for(const k of Object.keys(o)){ if(known.has(k)) continue;
    if(!EXT_KEY.test(k)) throw new Error(`palette : clé « ${k.slice(0,40)} » invalide`);
    const v=o[k]; if(typeof v==='boolean') r[k]=v; else if(typeof v==='string'&&(v===''||HEX.test(v))) r[k]=v.toLowerCase(); else throw new Error(`palette : couleur « ${k} » invalide (#rrvvbb attendu)`);
    if(++n>300) throw new Error('palette : nombre de couleurs excessif'); }
  return r; }
function checkPalette(p){ // toute couleur présente doit être au format #rrvvbb (ou « aucun » si admis) ; une couleur absente reprend la valeur neutre
  if(p==null) p={}; if(typeof p!=='object'||Array.isArray(p)) throw new Error('palette : structure invalide');
  const st=Object.assign({},ST_DEF);
  ST_F.forEach(f=>{ if(!Object.prototype.hasOwnProperty.call(p,f[0])) return; const v=p[f[0]];
    if(typeof v==='string'&&(HEX.test(v)||(f[6]&&v===''))) st[f[0]]=v.toLowerCase(); else throw new Error(`palette : couleur « ${f[3]} » invalide (#rrvvbb attendu)`); });
  if(Object.prototype.hasOwnProperty.call(p,'cr_sepOn')){ if(typeof p.cr_sepOn!=='boolean') throw new Error('palette : option « lignes séparatrices » invalide'); st.cr_sepOn=p.cr_sepOn; }
  return {st,extra:checkExtra(p)}; }
function checkRatios(r){ // contrôle générique : la table est propre à l'outil agences immobilières ; non exploitée ici, elle est conservée pour l'export
  if(r==null) return null; if(typeof r!=='object') throw new Error('table des ratios : structure invalide');
  const BAD=new Set(['__proto__','constructor','prototype']); let n=0;
  const walk=(v,d)=>{ if(++n>200000) throw new Error('table des ratios : trop volumineuse'); if(d>10) throw new Error('table des ratios : imbrication excessive');
    if(v===null||typeof v==='boolean') return;
    if(typeof v==='number'){ if(!isFinite(v)) throw new Error('table des ratios : valeur numérique invalide'); return; }
    if(typeof v==='string'){ if(v.length>1000) throw new Error('table des ratios : texte trop long'); return; }
    if(Array.isArray(v)){ v.forEach(x=>walk(x,d+1)); return; }
    if(typeof v==='object'){ for(const k of Object.keys(v)){ if(BAD.has(k)||k.length>200) throw new Error('table des ratios : clé invalide'); walk(v[k],d+1); } return; }
    throw new Error('table des ratios : type de valeur non admis'); };
  walk(r,0); const s=JSON.stringify(r); if(s.length>RATIOS_MAX) throw new Error('table des ratios : trop volumineuse');
  if(Array.isArray(r)?!r.length:!Object.keys(r).length) return null;
  return JSON.parse(s); }
function ratiosYear(r){ // année la plus récente : clés « AAAA » ou champs annee / année / year / millesime / exercice
  let y=0; const yr=v=>{ const m=/^(19|20)\d{2}$/.exec(String(v).trim()); if(m&&+m[0]>y) y=+m[0]; };
  const walk=(v,d)=>{ if(d>10||v==null||typeof v!=='object') return; if(Array.isArray(v)){ v.forEach(x=>walk(x,d+1)); return; }
    for(const k of Object.keys(v)){ yr(k); if(/^(ann[eé]e|year|mill[eé]sime|exercice)$/i.test(k)&&(typeof v[k]==='number'||typeof v[k]==='string')) yr(v[k]); walk(v[k],d+1); } };
  walk(r,0); return y||null; }

/* ---- Logo : signature, dimensions, décodage puis ré-encodage PNG (seuls les pixels sont conservés) ---- */
function imgInfo(u){
  const be16=i=>(u[i]<<8)|u[i+1], be32=i=>((u[i]<<24)>>>0)+(u[i+1]<<16)+(u[i+2]<<8)+u[i+3], le16=i=>u[i]|(u[i+1]<<8), le24=i=>u[i]|(u[i+1]<<8)|(u[i+2]<<16);
  const str=(i,n)=>String.fromCharCode(...u.slice(i,i+n));
  if(u.length>=24&&[0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A].every((b,i)=>u[i]===b)&&str(12,4)==='IHDR') return {type:'image/png',w:be32(16),h:be32(20)};
  if(u.length>=4&&u[0]===0xFF&&u[1]===0xD8&&u[2]===0xFF){ let i=2;
    while(i+9<u.length){ if(u[i]!==0xFF){ i++; continue; } const m=u[i+1]; if(m===0xFF){ i++; continue; }
      if(m===0xD8||m===0x01||(m>=0xD0&&m<=0xD7)){ i+=2; continue; } if(m===0xD9||m===0xDA) break;
      if([0xC0,0xC1,0xC2,0xC3,0xC5,0xC6,0xC7,0xC9,0xCA,0xCB,0xCD,0xCE,0xCF].includes(m)) return {type:'image/jpeg',h:be16(i+5),w:be16(i+7)};
      i+=2+be16(i+2); }
    throw new Error('JPEG : dimensions introuvables'); }
  if(u.length>=30&&str(0,4)==='RIFF'&&str(8,4)==='WEBP'){ const c=str(12,4);
    if(c==='VP8 '&&u[23]===0x9D&&u[24]===0x01&&u[25]===0x2A) return {type:'image/webp',w:le16(26)&0x3FFF,h:le16(28)&0x3FFF};
    if(c==='VP8L'&&u[20]===0x2F) return {type:'image/webp',w:1+(((u[22]&0x3F)<<8)|u[21]),h:1+(((u[24]&0x0F)<<10)|(u[23]<<2)|((u[22]&0xC0)>>6))};
    if(c==='VP8X') return {type:'image/webp',w:1+le24(24),h:1+le24(27)};
    throw new Error('WebP : en-tête non reconnu'); }
  throw new Error('format non admis (PNG, JPEG ou WebP attendu ; les SVG ne sont pas acceptés)'); }
async function secureLogo(u8,declared){
  if(!u8||!u8.length) throw new Error('fichier vide'); if(u8.length>LOGO_MAX_BYTES) throw new Error('image supérieure à 2,0 Mo');
  const inf=imgInfo(u8); if(declared&&declared!==inf.type) throw new Error('le contenu ne correspond pas au type d\'image déclaré');
  if(!(inf.w>0&&inf.h>0)||inf.w>LOGO_SRC_MAX||inf.h>LOGO_SRC_MAX||inf.w*inf.h>LOGO_SRC_PX) throw new Error(`dimensions non admises (${inf.w} × ${inf.h} px)`);
  const blob=new Blob([u8],{type:inf.type}); let src, w, h, close=()=>{};
  if(typeof createImageBitmap==='function'){ try{ src=await createImageBitmap(blob); }catch(e){ throw new Error('image illisible ou corrompue'); } w=src.width; h=src.height; close=()=>{ if(src.close) src.close(); }; }
  else { const url=URL.createObjectURL(blob); try{ src=await new Promise((ok,ko)=>{ const im=new Image(); im.onload=()=>ok(im); im.onerror=()=>ko(new Error('image illisible ou corrompue')); im.src=url; }); } finally{ URL.revokeObjectURL(url); } w=src.naturalWidth; h=src.naturalHeight; }
  if(!((w===inf.w&&h===inf.h)||(w===inf.h&&h===inf.w))){ close(); throw new Error('dimensions décodées incohérentes avec l\'en-tête du fichier'); }
  const k=Math.min(1,LOGO_W/w,LOGO_H/h), c=document.createElement('canvas'); c.width=Math.max(1,Math.round(w*k)); c.height=Math.max(1,Math.round(h*k));
  const ctx=c.getContext('2d'); ctx.imageSmoothingQuality='high'; ctx.drawImage(src,0,0,c.width,c.height); close();
  const out=c.toDataURL('image/png'); if(!PNG_URL.test(out)||out.length>LOGO_MAX_BYTES*1.4) throw new Error('ré-encodage impossible'); return out; }
function b64Bytes(s){ const bin=atob(s), u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i); return u; }
async function logoFromDataUrl(v){ const m=/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);
  if(!m) throw new Error('format non admis (image PNG, JPEG ou WebP encodée en base64 attendue)');
  if(m[2].length>Math.ceil(LOGO_MAX_BYTES/3)*4) throw new Error('image supérieure à 2,0 Mo');
  return secureLogo(b64Bytes(m[2]),m[1]); }
async function loadCabLogo(file){ if(!file) return;
  try{ if(file.size>LOGO_MAX_BYTES) throw new Error('image supérieure à 2,0 Mo');
    LOGO=await secureLogo(new Uint8Array(await file.arrayBuffer())); cabChanged();
    $('#stMsg').innerHTML='<div class="ok">Logo du cabinet enregistré (contrôlé et ré-encodé en PNG).</div>'; }
  catch(err){ $('#stMsg').innerHTML=`<div class="warn">Logo refusé : ${esc(err.message)}</div>`; } }

/* ---- Export / import / paramétrage neutre ---- */
function cabFileName(){ const nm=safeName(CAB_NM,'').replace(/_/g,'-')||'SansCabinet'; return `BI_Param_Style_${nm}.json`; }
function exportCab(){
  const obj={format:CAB_FMT,schema:1,appli:'bi-autres-dossiers',exporteLe:new Date().toISOString(),denomination:CAB_NM,logo:LOGO,palette:Object.assign({},STX,ST)};
  if(RATIOS) obj.ratios=RATIOS;
  const b=new Blob([JSON.stringify(obj,null,1)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b);
  a.download=cabFileName(); a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); }
async function importCab(f){
  try{ if(f.size>CAB_FILE_MAX) throw new Error('fichier trop volumineux');
    let j; try{ j=JSON.parse(await f.text()); }catch(e){ throw new Error('fichier JSON illisible'); }
    if(!j||typeof j!=='object'||Array.isArray(j)) throw new Error('structure invalide');
    if(j.format!==CAB_FMT&&!CAB_FMT_OLD.includes(j.format)) throw new Error('format non reconnu (fichier de paramétrage cabinet « BI_Param_Style » attendu)');
    const {st,extra}=checkPalette(j.palette);
    let nom=''; if(j.denomination!=null){ if(typeof j.denomination!=='string') throw new Error('dénomination invalide'); nom=cleanNm(j.denomination); if(nom.length>CAB_NM_MAX) throw new Error('dénomination de plus de 120 caractères'); }
    let logo=''; if(j.logo!=null&&j.logo!==''){ if(typeof j.logo!=='string') throw new Error('logo invalide'); try{ logo=await logoFromDataUrl(j.logo); }catch(e){ throw new Error('logo : '+e.message); } }
    const ratios=checkRatios(j.ratios), ry=ratios?ratiosYear(ratios):null;
    const pal=j.palette&&typeof j.palette==='object'?j.palette:{}, nCol=ST_F.filter(x=>Object.prototype.hasOwnProperty.call(pal,x[0])).length, nX=Object.keys(extra).length;
    if(!confirm(`Remplacer le paramétrage cabinet actuel par celui du fichier « ${f.name} » ?\n• Dénomination : ${nom||'(aucune)'}\n• Logo : ${logo?'oui (contrôlé et ré-encodé)':'aucun'}\n• Palette : ${nCol} couleur(s) reconnue(s) sur ${ST_F.length}${nCol<ST_F.length?', les autres reprennent la valeur neutre':''}${nX?`\n• ${nX} réglage(s) propre(s) à un autre outil : conservé(s) pour l'export`:''}\n• Table des ratios sectoriels : ${ratios?'présente'+(ry?' ('+ry+')':'')+', non exploitée par cet outil, conservée pour l\'export':'aucune'}`)) return;
    ST=st; STX=extra; CAB_NM=nom; LOGO=logo; RATIOS=ratios; saveSt(); saveCab(); applyStyle(); cabHdr(); $('#stBase').value=ST.s_pri; renderStyle();
    $('#stMsg').innerHTML=`<div class="ok">Paramétrage cabinet importé depuis « ${esc(f.name)} ».</div>`;
  }catch(err){ $('#stMsg').innerHTML=`<div class="warn">Import refusé, aucun changement effectué : ${esc(err.message)}</div>`; } }
function resetCab(){
  if(!confirm('Rétablir le paramétrage neutre du cabinet ?\nLa dénomination, le logo, la palette et la table des ratios enregistrés dans ce navigateur seront effacés (exportez-les auparavant si nécessaire).')) return;
  CAB_NM=''; LOGO=''; RATIOS=null; STX={}; ST=Object.assign({},ST_DEF); saveSt(); saveCab(); applyStyle(); cabHdr(); $('#stBase').value=ST_DEF.s_pri; renderStyle();
  $('#stMsg').innerHTML='<div class="ok">Paramétrage neutre rétabli.</div>'; }
let pageNo=0;
function frame(title,body,{id}={}){
  pageNo++; const co=D.company; const yr=yearLbl('N');
  const ft=(co.dateEntretien?'Entretien du '+isoToFr(co.dateEntretien):'')+(co.presentateur?(co.dateEntretien?' – ':'')+'présenté par '+co.presentateur:'');
  return `<div class="slide"><div class="sh">${LOGO?`<img src="${LOGO}" alt="Cabinet"><span class="sep"></span>`:''}${co.logo?`<img class="cl" src="${co.logo}" alt="">`:''}<span class="n">${esc((co.forme?co.forme+' ':'')+(co.name||'Société'))}</span><span class="a">${esc(co.activite||'')}</span><span class="y">Exercice<b>${esc(yr)}</b></span></div>
  <div class="st">${esc(title)}</div><div class="body">${body}</div><div class="sf"><span class="f1">${esc(CAB_NM)}</span><span class="p">${pageNo}</span><span class="f3">${esc(ft)}</span></div></div>`;
}
function cmtBox(id,style){const t=(D.comments[id]||'').trim(); const a=t?'':autoComment(id); if(!t&&!a) return `<div class="cmt" style="${style}"></div>`;
  return `<div class="cmt ${t?'':'auto'}" style="${style}"><span class="h">${t?'Commentaire':'Analyse'}</span>${esc(t||a)}</div>`;}
function autoComment(id){
  const cN=compute('N'), c1=compute('N1'); if(!cN) return ''; const caN=cN.r.ca, ca1=c1?c1.r.ca:null;
  const ev=(a,b)=>{if(b==null||!b) return ''; const d=a-b, p=d/Math.abs(b); return (d>=0?'en hausse de ':'en baisse de ')+eur(Math.abs(d))+' ('+(d>=0?'+':'-')+pct(Math.abs(p))+')';};
  const caTxt=ca1?` Sur la même période, le chiffre d'affaires évolue de ${(caN-ca1>=0?'+':'')+pct(div(caN-ca1,Math.abs(ca1)))}.`:'';
  if(id==='fonct') return `Les charges de fonctionnement s'établissent à ${eur(cN.sig.fonct)}, soit ${pct(div(cN.sig.fonct,caN))} du CA${c1?', '+ev(cN.sig.fonct,c1.sig.fonct):''}.${caTxt}`;
  if(id==='perso') return `Les charges de personnel (y compris rémunération chargée du dirigeant et management fees) représentent ${eur(cN.r.pers)}, soit ${pct(div(cN.r.pers,caN))} du CA${c1?', '+ev(cN.r.pers,c1.r.pers):''}.${caTxt}`;
  if(id==='exploit') return `Les charges d'exploitation totalisent ${eur(cN.sig.chExpl)}, soit ${pct(div(cN.sig.chExpl,caN))} du CA${c1?', '+ev(cN.sig.chExpl,c1.sig.chExpl):''}.${caTxt} Le résultat d'exploitation ressort à ${eur(cN.r.rex)} (${pct(div(cN.r.rex,caN))} du CA).`;
  if(id==='caf') return `La capacité d'autofinancement atteint ${eur(cN.r.caf)}, soit ${pct(div(cN.r.caf,caN))} du CA${c1?', '+ev(cN.r.caf,c1.r.caf):''}.`;
  if(id==='ext'){ const codes=varCodes(); if(!c1) return `Total des charges externes : ${eur(cN.sig.fonct)} (${pct(div(cN.sig.fonct,caN))} du CA).`;
    const v=codes.map(c=>({c,d:-((cN.v[c]||0)-(c1.v[c]||0))})).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).filter(x=>Math.abs(x.d)>0.5).slice(0,3);
    return `Total ${eur(cN.sig.fonct)}, ${ev(cN.sig.fonct,c1.sig.fonct)}.\n\nPrincipales variations :\n`+v.map(x=>`• ${RUBL(x.c)} : ${sgn(x.d)}`).join('\n'); }
  return '';
}
function compareSlide(id,title,vN,vN1,caN,caN1,o={}){const {extra='',note=null}=o;
  const d=vN-(vN1||0), p=div(d,Math.abs(vN1)); const caVar=div(caN-caN1,Math.abs(caN1));
  const b=`${cmtBox(id,'position:absolute;left:0;top:40px;width:300px;height:310px')}
   <div style="position:absolute;left:316px;top:20px;width:300px;height:290px">
     <div class="scard blue" style="height:146px;border-radius:14px 14px 0 0"><span class="yr-tag" style="background:#fff;color:var(--blue)">${yearLbl('N')}</span><div class="bigv" style="color:#fff">${eur(vN)}</div>${o.hidePct?'':`<div style="font-weight:700;color:#fff;font-size:18px">${pct(div(vN,caN),2)} du CA</div>`}</div>
     ${vN1!=null?`<div class="scard pale" style="height:146px;border-radius:0 0 14px 14px"><span class="yr-tag yr-n1">${yearLbl('N1')}</span><div class="bigv lt">${eur(vN1)}</div>${o.hidePct?'':`<div style="color:${ST.s_n1tx};font-size:18px">${pct(div(vN1,caN1),2)} du CA</div>`}</div>`:''}
   </div>
   <div class="scard" style="position:absolute;left:632px;top:20px;width:588px;height:290px">${svgBars([{l:yearLbl('N'),v:vN,c:YC.N},...(vN1!=null?[{l:yearLbl('N1'),v:vN1,c:YC.N1,s:YS.N1}]:[])],{w:560,h:270})}</div>
   ${vN1!=null?`<div class="band" style="left:316px;top:326px;bottom:auto;width:904px">${sgn(d)}<div class="w">${p==null?'':(d>0?'+':'')+pct(p)}<small>${note!=null?note:(caVar==null?'':'Chiffre d\'affaires<br>global : '+(caVar>0?'+':'')+pct(caVar))}</small></div></div>`:''}${extra}`;
  return frame(title,b);
}
function buildSlides(){
  pageNo=0; const out=[]; const S=D.options.slides; const co=D.company;
  const cN=compute('N'), c1=compute('N1'), c2=compute('N2');
  const on=k=>S[k]!==false; const B={};
  if(!cN){ return [frame('Aucune donnée',`<div class="cmt" style="font-size:20px">Chargez au moins le FEC de l'exercice N pour générer le diaporama.</div>`)].map(h=>({id:'none',h})); }
  const caN=cN.r.ca, ca1=c1?c1.r.ca:null;
  B.cover=()=>{ pageNo++; const nm=((co.forme?co.forme+' ':'')+(co.name||'Société'));
    out.push({id:'cover',h:`<div class="slide s-cover"><div class="left">${LOGO?`<img src="${LOGO}" alt="Cabinet">`:''}</div>${co.logo?`<div class="clogo"><img src="${co.logo}" alt=""></div>`:''}<div class="tbox"><div class="ttl ${nm.length>75?'s':nm.length>40?'m':''}">${esc(nm)}</div><div class="sub">Présentation de vos principaux indicateurs financiers</div></div>
    <div class="meta"><b>${esc(co.activite||'')}</b>${co.franchise?' – '+esc(co.franchise):''}<br>${esc(co.adresse||'')}${co.cpville?' – '+esc(co.cpville):''}</div><div class="bottom"></div>
    <div class="right"><div class="k">Exercice</div><div class="yr">${esc(yearLbl('N'))}</div><div class="info">Clos le <b>${fmtDate(cN.e.end)}</b>${c1?'<br>Comparatif : exercice clos le '+fmtDate(c1.e.end):''}${co.dateEntretien?'<br>Entretien du <b>'+isoToFr(co.dateEntretien)+'</b>':''}${co.presentateur?'<br>Présenté par <b>'+esc(co.presentateur)+'</b>':''}${CAB_NM?'<br><br>'+esc(CAB_NM):''}</div></div></div>`}); }
  B.kpi=()=>{ const v=ca1!=null?caN-ca1:null; const rp=div(cN.r.rnet,caN);
    out.push({id:'kpi',h:frame('Votre société en quelques chiffres',`
     <div class="scard blue" style="position:absolute;left:60px;top:0;width:470px;height:250px;padding:30px 36px"><div style="font-size:26px;font-weight:600">Chiffre d'affaires</div><div style="font-size:48px;font-weight:800;margin-top:10px">${eur(caN)}</div>${v!=null?`<div style="font-size:30px;font-weight:700">${(v>0?'+':'')+pct(div(v,ca1))}</div><div style="opacity:.8;font-size:15px">${v>=0?'Hausse':'Baisse'} de ${eur(Math.abs(v))}</div>`:''}</div>
     <div class="scard" style="position:absolute;left:550px;top:0;width:330px;height:118px"><div style="font-size:19px;font-weight:600;color:#1A171B">Résultat d'exploitation</div><div class="bigv" style="font-size:34px">${eur(cN.r.rex)}</div><div class="muted">${pct(div(cN.r.rex,caN),2)} du CA</div></div>
     <div class="scard" style="position:absolute;left:550px;top:132px;width:330px;height:118px"><div style="font-size:19px;font-weight:600;color:#1A171B">Capacité d'autofinancement</div><div class="bigv" style="font-size:34px">${eur(cN.r.caf)}</div><div class="muted">${pct(div(cN.r.caf,caN),2)} du CA</div></div>
     <div class="scard" style="position:absolute;left:900px;top:0;width:300px;height:250px;text-align:center"><div style="font-size:19px;font-weight:600;color:#1A171B">Résultat</div><div style="font-size:32px;color:var(--blue3)">${eur(cN.r.rnet)}</div>${svgDonut([{v:Math.max(0,rp||0),c:ST.s_c2},{v:Math.max(0,1-Math.max(0,rp||0)),c:ST.s_pri}],{size:120,th:26})}<div><span class="chip" style="background:${mixHex(ST.s_pri,'#ffffff',0.88)};color:${ST.s_pri}">${pct(rp,2)} du CA</span></div></div>
     <div class="scard blue" style="position:absolute;left:60px;top:268px;width:370px;height:240px;text-align:center;padding-top:40px"><div style="font-size:22px">Trésorerie nette</div><div style="font-size:40px;font-weight:800">${eur(cN.B.tresoNette)}</div>${c1?`<div style="opacity:.8">${yearLbl('N1')} : ${eur(c1.B.tresoNette)}</div>`:''}</div>
     <div class="scard" style="position:absolute;left:450px;top:268px;width:370px;height:240px;text-align:center;padding-top:40px"><div style="font-size:22px;color:#1A171B;font-weight:600">Capitaux propres</div><div class="bigv">${eur(cN.B.cp)}</div>${c1?`<div class="muted">${yearLbl('N1')} : ${eur(c1.B.cp)}</div>`:''}</div>
     <div class="scard" style="position:absolute;left:840px;top:268px;width:360px;height:240px;text-align:center;padding-top:40px"><div style="font-size:22px;color:#1A171B;font-weight:600">Charges de personnel*</div><div class="bigv">${eur(cN.r.pers)}</div><div class="muted">${pct(div(cN.r.pers,caN),1)} du CA</div></div>`)}); }
  B.bilan=()=>{ const B0=cN.B, B1=c1?c1.B:null;
    out.push({id:'bilan',h:frame('Bilan',`<div class="scard" style="position:absolute;left:0;top:0;width:${B1?600:1220}px;height:470px"><div style="font-size:22px;font-weight:300;color:var(--blue)"><span class="yr-tag yr-n" style="font-size:15px;margin-right:10px;vertical-align:3px">${yearLbl('N')}</span>Bilan au ${fmtDate(cN.e.end)}</div><div style="height:420px">${svgBilan(B0,{w:560,h:420})}</div></div>
     ${B1?`<div class="scard pale" style="position:absolute;left:620px;top:0;width:600px;height:470px"><div style="font-size:22px;font-weight:300;color:${ST.s_tn1}"><span class="yr-tag yr-n1" style="font-size:15px;margin-right:10px;vertical-align:3px">${yearLbl('N1')}</span>Bilan au ${fmtDate(c1.e.end)}</div><div style="height:420px">${svgBilan(B1,{w:560,h:420})}</div></div>`:''}
     ${D.comments.bilan?cmtBox('bilan','position:absolute;left:0;top:480px;width:1220px;height:60px;font-size:13px;padding:8px 14px'):''}`)}); }
  B.ca=()=>{ const pc=catCols(); const parts=(pl().byCat.CA||[]).map((i,j)=>({v:cN.v[i]||0,c:pc[j%pc.length],l:RUBL(i)}));
    const extra=`<div class="scard" style="position:absolute;left:0;top:40px;width:300px;height:310px;padding:10px 14px"><div style="font-weight:600;color:#1A171B">Répartition ${yearLbl('N')}</div><div style="text-align:center">${svgDonut(parts,{size:150,th:28})}</div><div style="font-size:12.5px">${parts.filter(p=>Math.abs(p.v)>0.5).map(p=>`<div><span style="display:inline-block;width:10px;height:10px;background:${p.c};border-radius:2px"></span> ${esc(p.l)} : <b>${pct(div(p.v,caN),0)}</b></div>`).join('')}</div></div>`;
    out.push({id:'ca',h:compareSlide('ca',"Chiffre d'affaires global",caN,ca1,caN,ca1,{extra,note:'',hidePct:true}).replace(/<div class="cmt"[^>]*>[\s\S]*?<\/div>/,'')}); }
  B.camois=()=>{ const ex=['N','N1'].filter(s=>exOf(s)); const caCats=caCatsUsed(ex);
    out.push({id:'camois',h:frame("Chiffre d'affaires mensuel",`<div class="scard" style="position:absolute;left:0;top:0;right:0;height:${D.comments.camois?400:530}px">${svgStackedMonthly(monthLabels('N'),ex.map(s=>({n:yearLbl(s),cols:camCols(s,caCats.length),s:YS[s],data:monthlyByCat(s,caCats)})),caCats,{w:1180,h:D.comments.camois?355:485})}<div style="position:absolute;left:22px;right:22px;bottom:6px;font-size:10px;color:#838485">Rubriques de la catégorie « Chiffre d'affaires ».</div></div>${D.comments.camois?cmtBox('camois','position:absolute;left:0;top:415px;right:0;height:120px'):''}`)}); }
  B.treso=()=>{ const ex=['N','N1','N2'].filter(s=>exOf(s)); out.push({id:'treso',h:frame('Trésorerie quotidienne',`<div class="scard" style="position:absolute;left:0;top:0;right:0;height:${D.comments.treso?400:530}px;padding:10px 14px">${tresoHtml(ex,{N:YC.N,N1:YS.N1,N2:YC.N2},{w:1180,h:D.comments.treso?380:505,stats:false,dash:{N1:'8 5',N2:'2 4'}})}</div>${D.comments.treso?cmtBox('treso','position:absolute;left:0;top:415px;right:0;height:120px'):''}`)}); }
  B.sig=()=>{ const rows=[['ca',"Chiffre d'affaires",'hl'],['autresProd',"Autres produits d'exploitation"],['ach','Achats (marchandises, matières, stocks)'],['fonct','Charges de fonctionnement'],['impots','Impôts et taxes'],['pers','Charges de personnel*'],['gestion','Redevances & autres charges de gestion'],['dot','Dotations aux amortissements et provisions'],['rex',"Résultat d'exploitation",'hl'],['rfin','Résultat financier'],['rcour','Résultat courant'],['rexc','Résultat exceptionnel'],['is','Impôt sur les sociétés'],['rnet',"Résultat de l'exercice",'hl']];
    let t=`<table class="stab"><tr><th></th><th><span style="background:var(--blue)">${yearLbl('N')}</span></th><th></th>${c1?`<th><span style="background:var(--s-tn1,#909192)">${yearLbl('N1')}</span></th><th></th>`:''}</tr>`; // étiquette de l'exercice au-dessus de la colonne montant
    rows.filter(([k])=>k!=='ach'||Math.abs(cN.sig.ach)>=0.5||(c1&&Math.abs(c1.sig.ach)>=0.5)).forEach(([k,l,cls],i)=>{t+=`<tr class="${cls||(i%2?'':'z')}"><td>${l}</td><td class="b">${eur(cN.sig[k])}</td><td>${pct(div(cN.sig[k],caN),2)}</td>${c1?`<td class="n1">${eur(c1.sig[k])}</td><td class="n1">${pct(div(c1.sig[k],ca1),2)}</td>`:''}</tr>`;});
    out.push({id:'sig',h:frame("Ratios d'activité",t+`</table><div class="muted" style="margin-top:6px;font-size:11.5px">* y compris rémunération chargée du dirigeant et management fees.</div>`)}); }
  B.fonct=()=>{ out.push({id:'fonct',h:compareSlide('fonct','Charges de fonctionnement',cN.sig.fonct,c1?c1.sig.fonct:null,caN,ca1)}) };
  B.ext=()=>{ const codes=varCodes().filter(c=>Math.abs(cN.v[c]||0)>0.5||(c1&&Math.abs(c1.v[c]||0)>0.5));
    let t=`<table class="stab ${codes.length>17?'xs':codes.length>12?'sm':''}"><tr><th></th><th><span style="background:var(--blue)">${yearLbl('N')}</span></th><th style="color:${ST.s_sectx}">% CA</th>${c1?`<th><span style="background:var(--s-tn1,#909192)">${yearLbl('N1')}</span></th><th colspan="2"><span>Évolution</span></th>`:''}</tr>`;
    codes.forEach((c,i)=>{const a=-(cN.v[c]||0), b=c1?-(c1.v[c]||0):null; const d=b!=null?a-b:null; t+=`<tr class="${i%2?'':'z'}"><td>${esc(RUBL(c))}</td><td class="b">${eur(a)}</td><td class="sec">${pct(div(a,caN),1)}</td>${c1?`<td class="n1">${eur(b)}</td><td class="b">${sgn(d)}</td><td class="b">${b?(d>0?'+':'')+pct(div(d,Math.abs(b))):''}</td>`:''}</tr>`;});
    const ta=cN.sig.fonct, tb=c1?c1.sig.fonct:null; t+=`<tr class="hl"><td>TOTAL</td><td>${eur(ta)}</td><td>${pct(div(ta,caN),1)}</td>${c1?`<td>${eur(tb)}</td><td>${sgn(ta-tb)}</td><td>${(ta-tb>0?'+':'')+pct(div(ta-tb,Math.abs(tb)))}</td>`:''}</tr></table>`;
    out.push({id:'ext',h:frame('Charges externes (détail)',`<div style="position:absolute;left:330px;right:0;top:-20px">${t}</div>${cmtBox('ext','position:absolute;left:0;top:0;width:310px;height:520px')}`)}); }
  B.perso=()=>{ out.push({id:'perso',h:compareSlide('perso','Charges de personnel*',cN.r.pers,c1?c1.r.pers:null,caN,ca1)}) };
  B.exploit=()=>{ out.push({id:'exploit',h:compareSlide('exploit',"Charges d'exploitation",cN.sig.chExpl,c1?c1.sig.chExpl:null,caN,ca1)}) };
  B.caf=()=>{ out.push({id:'caf',h:compareSlide('caf',"Capacité d'autofinancement",cN.r.caf,c1?c1.r.caf:null,caN,ca1)}) };
  B.trend=()=>{ if(!c2) return; const ex=['N','N1','N2'].filter(s=>exOf(s)); const C={N:cN,N1:c1,N2:c2}; const col={N:YC.N,N1:YC.N1,N2:YC.N2};
    const T=[['ca',"CA"],['pers','Personnel*'],['comm',commL()],['achats','Achats & ch. ext.'],['rex','Rés. exploitation'],['rnet','Résultat net'],['caf','CAF']];
    let t=`<table class="stab sm"><tr><th></th>${ex.map(s=>`<th><span style="background:${col[s]}">${yearLbl(s)}</span></th>`).join('')}<th><span>Var. ${yearLbl('N2')}→${yearLbl('N')}</span></th></tr>`;
    T.forEach(([k,l],i)=>{t+=`<tr class="${i%2?'':'z'}"><td>${l}</td>${ex.map(s=>`<td>${eur(C[s].r[k])}</td>`).join('')}<td class="b">${sgn(cN.r[k]-c2.r[k])}</td></tr>`;});
    out.push({id:'trend',h:frame('Évolution pluriannuelle',`<div class="scard" style="position:absolute;left:0;right:0;top:-10px;height:300px">${svgGrouped(T.map(x=>x[1]),ex.map(s=>({n:yearLbl(s),c:col[s],s:YS[s],vals:T.map(x=>C[s].r[x[0]])})),{w:1180,h:280})}</div><div style="position:absolute;left:0;right:0;top:305px">${t}</table></div>`)}); }
  B.suspens=()=>{ if(co.suspens.trim()) out.push({id:'suspens',h:frame('Points en suspens',`<div class="plist">${co.suspens.split(/\n/).filter(x=>x.trim()).map(x=>`<div class="pi"><span class="dot"></span>${esc(x)}</div>`).join('')}</div>`)}) };
  const bul=(txt)=>`<div class="plist">${txt.split(/\n/).filter(x=>x.trim()).map(x=>`<div class="pi"><span class="dot"></span>${esc(x)}</div>`).join('')}</div>`;
  B.remarques=()=>{ if((co.remarques||'').trim()) out.push({id:'remarques',h:frame('Remarques et améliorations',bul(co.remarques))}) };
  B.nouveautes=()=>{ if((co.nouveautes||'').trim()) out.push({id:'nouveautes',h:frame('Nouveautés',bul(co.nouveautes))}) };
  B.projets=()=>{ if(co.projets.trim()) out.push({id:'projets',h:frame('Projets '+(+yearLbl('N')+1||''),`<div class="plist">${co.projets.split(/\n/).filter(x=>x.trim()).map((x,i)=>`<div class="pi"><span class="num">${i+1}</span>${esc(x)}</div>`).join('')}</div>`)}) };
  slideOrder().forEach(id=>{ if(!on(id)) return; if(id.startsWith('tile:')){ const t=D.tiles.find(x=>'tile:'+x.id===id); if(t) out.push({id,h:tileSlide(t,cN,c1,c2)}); } else if(B[id]) B[id](); });
  return out;
}
const COMMENTABLE=new Set(['treso','bilan','camois','fonct','ext','perso','exploit','caf']);
/* ---- Composition du diaporama : ordre (glisser-déposer) et sélection des diapositives, tuiles de ratios libres comprises ---- */
function defaultSlideOrder(){ const ids=SLIDES.map(s=>s[0]), i=ids.indexOf('suspens'); ids.splice(i<0?ids.length:i,0,...D.tiles.map(t=>'tile:'+t.id)); return ids; }
function slideOrder(){ const def=defaultSlideOrder(), st=D.options.slideOrder; if(!Array.isArray(st)) return def; const valid=new Set(def), out=[];
  st.forEach(id=>{ if(valid.has(id)&&!out.includes(id)) out.push(id); });
  def.forEach((id,i)=>{ if(out.includes(id)) return; let j=i-1; while(j>=0&&!out.includes(def[j])) j--; out.splice(j<0?0:out.indexOf(def[j])+1,0,id); }); // élément nouveau : placé après son prédécesseur dans l'ordre par défaut
  return out; }
const SLIDE_COND={trend:"générée si l'exercice N-2 est chargé",suspens:"générée si renseignée (onglet 4. Commentaires)",remarques:"générée si renseignée (onglet 4. Commentaires)",nouveautes:"générée si renseignée (onglet 4. Commentaires)",projets:"générée si renseignée (onglet 4. Commentaires)"};
function slideLbl(id){ if(id.startsWith('tile:')){ const t=D.tiles.find(x=>'tile:'+x.id===id); return t?(t.title||'Ratio sans titre'):id; } return (SLIDES.find(s=>s[0]===id)||[id,id])[1]; }
function renderSlideChk(){
  const ord=slideOrder(), box=$('#slideList'); if(!box) return; const S=D.options.slides; let n=0;
  box.innerHTML=ord.map((id,i)=>{ const on=S[id]!==false, tl=id.startsWith('tile:');
    return `<li data-sid="${esc(id)}" class="${on?'':'off'}"><span class="grip" title="Cliquer-glisser pour déplacer">⠿</span><span class="no">${on?++n:''}</span><label class="row"><input type="checkbox" data-sl="${esc(id)}" ${on?'checked':''}> ${esc(slideLbl(id))}</label>${tl?'<span class="badge b-force">Ratio libre</span>':''}${SLIDE_COND[id]?`<span class="muted">${SLIDE_COND[id]}</span>`:''}<span style="flex:1"></span><button class="mini" data-smv="-1" ${i?'':'disabled'} title="Monter">▲</button><button class="mini" data-smv="1" ${i<ord.length-1?'':'disabled'} title="Descendre">▼</button></li>`; }).join('');
  $('#slideDefInfo').textContent=Array.isArray(D.options.slideOrder)||Object.entries(S).some(([k,v])=>v===false)?'Composition personnalisée.':'Présentation par défaut.'; }
function moveSlide(id,to){ const o=slideOrder(), i=o.indexOf(id); if(i<0) return; o.splice(i,1); o.splice(Math.max(0,Math.min(o.length,to)),0,id); D.options.slideOrder=o; save(); renderSlideChk(); }
function slideListEvents(){ const box=$('#slideList'); let src=null, tgt=null, after=false;
  const clear=()=>box.querySelectorAll('.dropB,.dropA').forEach(r=>r.classList.remove('dropB','dropA'));
  box.addEventListener('change',e=>{ const el=e.target; if(!el.dataset.sl) return; D.options.slides[el.dataset.sl]=el.checked; save(); renderSlideChk(); });
  box.addEventListener('click',e=>{ const b=e.target.closest('[data-smv]'); if(!b) return; const id=b.closest('li').dataset.sid; moveSlide(id,slideOrder().indexOf(id)+(+b.dataset.smv)); });
  box.addEventListener('mousedown',e=>{ const li=e.target.closest('li[data-sid]'); if(li&&!e.target.closest('input,button,label')) li.draggable=true; });
  box.addEventListener('mouseup',()=>box.querySelectorAll('li[draggable]').forEach(r=>r.removeAttribute('draggable')));
  box.addEventListener('dragstart',e=>{ src=e.target.closest&&e.target.closest('li[data-sid]'); if(!src){ e.preventDefault(); return; } e.dataTransfer.effectAllowed='move'; try{e.dataTransfer.setData('text/plain',src.dataset.sid);}catch(_){} setTimeout(()=>src&&src.classList.add('dragging'),0); });
  box.addEventListener('dragover',e=>{ if(!src) return; const li=e.target.closest('li[data-sid]'); clear(); tgt=null; if(!li||li===src) return; e.preventDefault(); e.dataTransfer.dropEffect='move'; tgt=li; const r=li.getBoundingClientRect(); after=e.clientY>r.top+r.height/2; li.classList.add(after?'dropA':'dropB'); });
  box.addEventListener('dragleave',e=>{ if(!box.contains(e.relatedTarget)) clear(); });
  box.addEventListener('drop',e=>{ e.preventDefault(); clear(); if(!src||!tgt) return; const id=src.dataset.sid, o=slideOrder().filter(x=>x!==id); moveSlide(id,o.indexOf(tgt.dataset.sid)+(after?1:0)); });
  box.addEventListener('dragend',()=>{ clear(); if(src){ src.classList.remove('dragging'); src.removeAttribute('draggable'); } src=null; tgt=null; });
  $('#slideDef').onclick=()=>{ if(!confirm('Revenir à la présentation par défaut du diaporama ?\nToutes les diapositives sont cochées et remises dans l\'ordre d\'origine (les tuiles de ratios libres avant les commentaires de fin de présentation). Les commentaires ne sont pas modifiés.')) return;
    D.options.slideOrder=null; D.options.slides=Object.fromEntries(SLIDES.map(s=>[s[0],true])); save(); renderSlideChk(); }; }
let restSub='comp';
function showRestSub(k){ restSub=k; document.querySelectorAll('#restSub [data-rs]').forEach(b=>b.classList.toggle('on',b.dataset.rs===k)); $('#rs-comp').hidden=k!=='comp'; $('#rs-prev').hidden=k!=='prev'; if(k==='prev') renderPreview(); else renderSlideChk(); }
function renderPreview(){
  const sl=buildSlides();
  $('#preview').innerHTML=sl.map(s=>{ const tl=s.id.startsWith('tile:')?D.tiles.find(x=>'tile:'+x.id===s.id):null;
    return `<div class="pv"><div class="holder">${s.h}</div>${tl?`<textarea data-tcm="${esc(tl.id)}" placeholder="Commentaire de la tuile « ${esc(tl.title||'Ratio sans titre')} » (également modifiable dans l'onglet Ratios libres)…">${esc(tl.comment)}</textarea>`:COMMENTABLE.has(s.id)?`<textarea data-cm="${s.id}" placeholder="${esc(autoComment(s.id)?'Laissé vide, l\'analyse automatique est affichée :\n'+autoComment(s.id):'Commentaire affiché sur cette diapositive…')}">${esc(D.comments[s.id]||'')}</textarea>`:''}</div>`; }).join('');
  document.querySelectorAll('[data-cm]').forEach(el=>{el.oninput=()=>{D.comments[el.dataset.cm]=el.value; save();}; el.onchange=()=>renderPreview();});
  document.querySelectorAll('[data-tcm]').forEach(el=>{ const t=D.tiles.find(x=>x.id===el.dataset.tcm); el.oninput=()=>{ if(t){ t.comment=el.value.slice(0,5000); save(); } }; el.onchange=()=>renderPreview(); });
}
/* Diapositive d'une tuile de ratios libres */
function tileSlide(t,cN,c1,c2){
  const R=[['N',cN],['N1',c1],['N2',c2]].filter(x=>x[1]).map(([s,c])=>({s,v:tileCalc(t,c).v})), r0=R[0], r1=R[1], r2=R[2];
  const hasC=!!t.comment.trim(), ty=tileChartType(t), chH=ty==='none'?0:hasC?330:530;
  const card=(x,cls,top,hh,big)=>`<div class="scard ${cls}" style="position:absolute;left:0;top:${top}px;width:370px;height:${hh}px;padding:14px 20px"><span class="yr-tag ${cls==='blue'?'':cls==='pale'?'yr-n1':'yr-n2'}" style="${cls==='blue'?'background:#fff;color:var(--blue)':''}">${esc(yearLbl(x.s))}</span><div class="bigv${cls==='blue'?'':' lt'}" style="font-size:${big}px;${cls==='blue'?'color:#fff':''}">${esc(tileFmt(t.fmt,x.v))}</div>${x===r0&&r1?`<div style="font-weight:600;color:#fff;font-size:15px">Var. ${esc(yearLbl('N1'))} → ${esc(yearLbl('N'))} : ${esc(tileVar(t.fmt,r0.v,r1.v)||'–')}</div>`:''}</div>`;
  let b=`<div style="position:absolute;left:0;top:-6px;width:370px;max-height:50px;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;font-size:12px;line-height:1.35;color:var(--mut)">${esc(tileFormula(t))}</div>`;
  if(r0) b+=card(r0,'blue',60,r1?168:250,44); if(r1) b+=card(r1,'pale',240,130,32); if(r2) b+=card(r2,'pale',382,110,26);
  const right=chH?370+20:0, wR=1212-right;
  if(chH) b+=`<div class="scard" style="position:absolute;left:${right}px;top:0;width:${wR}px;height:${chH}px;padding:10px 14px;overflow:hidden"><div style="height:${chH-22}px">${tileChart(t,{w:wR-30,h:chH-24,slide:true})}</div></div>`;
  if(hasC) b+=`<div class="cmt" style="position:absolute;left:${right}px;top:${chH?chH+14:0}px;width:${wR}px;height:${chH?530-chH-14:530}px"><span class="h">Commentaire</span>${esc(t.comment)}</div>`;
  return frame(t.title||'Ratio',b); }
function genPdf(){
  if(!exOf('N')){ alert("Chargez au moins le FEC de l'exercice N."); return; }
  $('#printRoot').innerHTML=buildSlides().map(s=>s.h).join('');
  document.body.classList.add('printing');
  const t=document.title; document.title=(D.company.name||'Societe').replace(/[^\w\- ]+/g,'')+' - '+yearLbl('N')+' - Diaporama';
  setTimeout(()=>{window.print(); setTimeout(()=>{document.body.classList.remove('printing'); document.title=t;},300);},150);
}

/* ======================= MULTI-DOSSIER ======================= */
function dosLabel(x){return x.name&&x.name.trim()?x.name:'(sans dénomination)';}
function renderDosSel(){ const sel=$('#dosSel'); if(!sel) return; const L=[...IDX.list].sort((a,b)=>dosLabel(a).localeCompare(dosLabel(b),'fr'));
  sel.innerHTML=L.map(x=>`<option value="${esc(x.id)}">${esc(dosLabel(x))}</option>`).join(''); sel.value=IDX.cur; }
function switchDos(id){ save(); IDX.cur=id; saveIdx(); D=loadDos(id); invalidate(); openRub.clear(); openBil.clear(); mapSel.clear();
  $('#fecMsg').innerHTML=''; $('#mapSearch').value=''; renderCo(); renderDosSel(); reassignSlots(); refreshAll(); }
function addDos(){ const n=prompt('Dénomination sociale du nouveau dossier :',''); if(n==null) return; const name=n.trim(); if(!name){alert('La dénomination est obligatoire.');return;}
  if(IDX.list.some(x=>(x.name||'').trim().toLowerCase()===name.toLowerCase())&&!confirm(`Un dossier « ${name} » existe déjà. Créer quand même un second dossier ?`)) return;
  save(); const id=newId(); const d=blankData(); d.company.name=name; IDX.list.push({id,name});
  try{localStorage.setItem(K_DOS+id,JSON.stringify(d));}catch(e){alert('Création impossible : espace de stockage du navigateur saturé ('+e.message+'). Exportez puis supprimez des dossiers inutilisés.'); IDX.list.pop(); return;}
  saveIdx(); switchDos(id); }
function delDos(){ const it=IDX.list.find(x=>x.id===IDX.cur); const nm=dosLabel(it);
  if(!confirm(`Supprimer le dossier « ${nm} » ?\n(FEC, mapping, commentaires et logo de ce dossier)`)) return;
  if(!confirm(`CONFIRMATION DÉFINITIVE\n\nLe dossier « ${nm} » va être supprimé de ce navigateur. Cette action est irréversible.\nPensez à l'exporter auparavant si nécessaire.\n\nConfirmer la suppression ?`)) return;
  try{localStorage.removeItem(K_DOS+IDX.cur);}catch(e){}
  IDX.list=IDX.list.filter(x=>x.id!==IDX.cur);
  if(!IDX.list.length){ const id=newId(); IDX.list.push({id,name:''}); try{localStorage.setItem(K_DOS+id,JSON.stringify(blankData()));}catch(e){} }
  IDX.cur=IDX.list[0].id; saveIdx(); D=loadDos(IDX.cur); invalidate(); openRub.clear(); openBil.clear(); mapSel.clear(); $('#fecMsg').innerHTML=''; renderCo(); renderDosSel(); reassignSlots(); refreshAll(); }

/* ======================= ORCHESTRATION ======================= */
let curTab='societe';
function refreshAll(light){
  hdr(); renderFecList(); if(!light) renderDir();
  buildCatOptions();
  const map={mapping:renderMapping,cr:renderCR,bilan:renderBilan,ratios:renderRatios,graph:renderGraph,restit:()=>{ if(restSub==='prev') renderPreview(); else renderSlideChk(); },param:renderParam,fec:renderDir,style:renderStyle};
  (map[curTab]||(()=>{}))();
}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#tabs button').forEach(x=>x.classList.toggle('on',x===b)); document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.id==='t-'+b.dataset.t)); curTab=b.dataset.t; refreshAll(true);});
const drop=$('#dropFec'); drop.onclick=()=>$('#fileFec').click(); $('#fileFec').onchange=e=>{handleFecFiles([...e.target.files]); e.target.value='';};
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');}; drop.ondragleave=()=>drop.classList.remove('over'); drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');handleFecFiles([...e.dataTransfer.files]);};
$('#mapSearch').oninput=renderMapping; $('#mapFilter').onchange=renderMapping;
$('#optSuggest').onchange=e=>{D.options.suggest=e.target.checked; save(); invalidate(); renderMapping();};
$('#btnBulkApply').onclick=()=>{const v=$('#bulkCat').value; if(!v){alert('Choisissez une imputation.');return;} bulkSet(v);};
$('#btnBulkAuto').onclick=()=>bulkSet('');
$('#btnBulkClear').onclick=()=>{mapSel.clear(); renderMapping();};
$('#btnAcceptSug').onclick=()=>{allAccounts().forEach(a=>{const c=catOf(a.num,a.l); if(c.st==='sug') D.overrides[a.num]=c.cat;}); save(); invalidate(); renderMapping();};
$('#bilAllAcc').onchange=renderBilan; $('#bilHideZero').onchange=renderBilan;
$('#crAllAcc').onchange=renderCR; $('#crHideZero').onchange=renderCR;
$('#btnParExp').onclick=exportPlan; $('#btnParImp').onclick=()=>$('#fileParJson').click();
$('#fileParJson').onchange=e=>{const f=e.target.files[0]; e.target.value=''; if(f) importPlan(f);};
$('#btnParDef').onclick=()=>{ if(!confirm(`Rétablir le paramétrage d'origine (rubriques 1 à 45, postes du bilan et règles d'imputation) pour le dossier « ${dosLabel({name:D.company.name})} » ?\nLes imputations forcées visant une rubrique ajoutée seront supprimées.`)) return; D.plan=defaultPlan(); PL=null; CATC.clear(); for(const n in D.overrides) if(!validCat(D.overrides[n])) delete D.overrides[n]; planChanged(); $('#parMsg').innerHTML='<div class="ok">Paramétrage d\'origine rétabli.</div>'; };
$('#parTest').oninput=testRule;
$('#dosSel').onchange=e=>switchDos(e.target.value); $('#btnDosAdd').onclick=addDos; $('#btnDosDel').onclick=delDos;
$('#btnReset').onclick=()=>{ if(!confirm(`Remise à zéro du dossier « ${dosLabel({name:D.company.name})} » : suppression des FEC, du mapping forcé, des informations société, du logo et des commentaires ?\n(La dénomination, le paramétrage du plan, les couleurs du bilan, les tuiles de ratios libres – sans leurs commentaires – et les autres dossiers sont conservés.)`)) return; const nm=D.company.name, plan=D.plan, bcol=D.bcol, tiles=D.tiles; D=blankData(); D.company.name=nm; D.plan=plan; D.bcol=bcol; D.tiles=tiles; tiles.forEach(t=>t.comment=''); mapSel.clear(); openRub.clear(); openBil.clear(); save(); invalidate(); renderCo(); $('#fecMsg').innerHTML=''; refreshAll();};
$('#btnLogo').onclick=()=>$('#fileLogo').click(); $('#fileLogo').onchange=e=>{loadClientLogo(e.target.files[0]); e.target.value='';};
$('#btnLogoDel').onclick=()=>{D.company.logo=''; save(); hdr(); refreshAll(true);};
$('#btnPdf').onclick=genPdf; $('#btnPdf2').onclick=genPdf; slideListEvents(); document.querySelectorAll('#restSub [data-rs]').forEach(b=>b.onclick=()=>showRestSub(b.dataset.rs)); $('#btnPdfCR').onclick=genPdfCR;
$('#btnBcolDef').onclick=()=>{ if(!confirm('Supprimer les couleurs personnalisées du bilan de ce dossier ? Les sections suivront à nouveau la palette de l\'onglet Style.')) return; D.bcol={}; save(); renderBilan(); };
$('#btnExport').onclick=()=>{const b=new Blob([JSON.stringify({type:'bi-autdos',data:D},null,0)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); const nm=safeName(D.company.name,'SansNom'); const yN=exOf('N')?exOf('N').end.slice(0,4):'SansExercice'; a.download=`BI_AutresDossiers_${nm}_${yN}.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);};
$('#btnImportJson').onclick=()=>$('#fileJson').click();
$('#fileJson').onchange=async e=>{const f=e.target.files[0]; e.target.value=''; if(!f) return; try{const j=JSON.parse(await f.text()); if(!j||typeof j.type!=='string'||!/^[a-z0-9]+-autdos$/i.test(j.type)||!j.data||typeof j.data!=='object') throw new Error('format inconnu'); if(!confirm(`Remplacer le contenu du dossier courant « ${dosLabel({name:D.company.name})} » par « ${(j.data&&j.data.company&&j.data.company.name)||'dossier importé'} » ?\n(Pour l'importer à part, créez d'abord un nouveau dossier avec « + Ajouter ».)`)) return; D=normalize(j.data); save(); renderDosSel(); invalidate(); renderCo(); refreshAll();}catch(err){alert('Import impossible : '+err.message);}};
window.addEventListener('afterprint',()=>{document.body.classList.remove('printing'); const st=document.getElementById('pgCR'); if(st) st.remove();});
applyStyle(); cabHdr(); ratiosEvents();
$('#btnStDef').onclick=()=>{ if(!confirm('Rétablir la palette neutre des sorties PDF ?\n(La dénomination, le logo et la table des ratios sont conservés.)')) return; ST=Object.assign({},ST_DEF); $('#stBase').value=ST_DEF.s_pri; stChanged(); };
$('#btnStDerive').onclick=()=>{ const b=$('#stBase').value.toLowerCase(); if(!confirm('Décliner toute la palette à partir de '+b.toUpperCase()+' ? Les couleurs déclinables seront remplacées.')) return;
  ST_F.forEach(f=>{ if(f[5]) ST[f[0]]=recolor(f[4],ST_DEF.s_pri,b); }); stChanged(); };
$('#cabNm').onchange=()=>{ const v=cleanNm($('#cabNm').value).slice(0,CAB_NM_MAX); CAB_NM=v; $('#cabNm').value=v; cabChanged(); };
$('#btnCabLogo').onclick=()=>$('#fileCabLogo').click(); $('#fileCabLogo').onchange=e=>{const f=e.target.files[0]; e.target.value=''; loadCabLogo(f);};
$('#btnCabLogoDel').onclick=()=>{ if(!LOGO||!confirm('Supprimer le logo du cabinet ?')) return; LOGO=''; cabChanged(); $('#stMsg').innerHTML='<div class="ok">Logo du cabinet supprimé.</div>'; };
$('#btnCabExp').onclick=exportCab; $('#btnCabImp').onclick=()=>$('#fileCabJson').click();
$('#fileCabJson').onchange=e=>{const f=e.target.files[0]; e.target.value=''; if(f) importCab(f);};
$('#btnCabNeutral').onclick=resetCab;
$('#stBase').value=ST.s_pri;
buildCatOptions(); renderDosSel(); renderCo(); reassignSlots(); refreshAll();

/* ======================= PWA : fonctionnement hors ligne ======================= */
(()=>{
  if(navigator.storage&&navigator.storage.persist) navigator.storage.persisted().then(p=>{ if(!p) return navigator.storage.persist(); }).catch(()=>{}); // limite l'éviction automatique des données locales
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)) window.addEventListener('load',()=>{ navigator.serviceWorker.register('./sw.js').catch(()=>{}); });
})();
