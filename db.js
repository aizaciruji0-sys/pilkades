'use strict';

const API={d1:'https://pilkades.aizaciruji0.workers.dev',gas:'https://script.google.com/macros/s/AKfycbwMgNHMVHV69CBnSh68cmjUiw7gKplrfbP0EBz0QbbLAgB6n2WeBi1Lrw_Q-D5MTd7SfA/exec',dukcapil:''};
const DESA={nama:'PANITIA PILKADES CILILITAN',kec:'Kec. Picung, Kab. Pandeglang, Prov. Banten',ketua:'H. Ahmad Fauzi, S.Pd',footer:'Sah & Rahasia - Dokumen Resmi Panitia'};

const DB_DEF={
  calon:['idcalon,nourut,nama,panggilan,nik,pendidikan,pekerjaan,visi_misi,foto,status','nourut,nama,pendidikan,status','','','nourut:number,nik:number,visi_misi:textarea'],
  users:['user,password,role,nik,kk,nama,jk,tgl_lahir,dusun,rt_rw,tps,disabilitas,status_pilih,jam_hadir,petugas,foto_verif','nama,nik,role,tps,status_pilih','','role:roles:role,jk:users:jk,dusun:tps:dusun,rt_rw:users:rt_rw,tps:tps:kode_tps,disabilitas:users:disabilitas','password:password,nik:number,kk:number,tgl_lahir:date'],
  suara:['idsuara,tps,dusun,idcalon,nourut,namacalon,jenis,waktu,petugas,hash','tps,nourut,namacalon,jenis,waktu','','tps:tps:kode_tps,dusun:tps:dusun,idcalon:calon:idcalon','nourut:number'],
  rekap_tps:['idrekap,tps,dusun,dpt_hadir,suara_sah,suara_tidak_sah,total_surat,sisa_surat,saksi_ok,koordinat,foto_c1,status,waktu','tps,dusun,suara_sah,suara_tidak_sah,status','','tps:tps:kode_tps,dusun:tps:dusun','dpt_hadir:number,suara_sah:number,suara_tidak_sah:number,total_surat:number,sisa_surat:number'],
  tps:['idtps,kode_tps,dusun,lokasi_tps,ketua_kpps,hp_kpps,target_dpt,koordinat,status','kode_tps,dusun,ketua_kpps,target_dpt,status','','','hp_kpps:tel,target_dpt:number'],
  saksi:['idsaksi,nama,nik,hp,idcalon,tps,mandat_no,hadir,foto','nama,idcalon,tps,hadir','','idcalon:calon:idcalon,tps:tps:kode_tps','nik:number,hp:tel'],
  logistik:['idlogistik,nama_barang,tps,jumlah_kirim,jumlah_kembali,kondisi,penerima,waktu,foto','nama_barang,tps,jumlah_kirim,kondisi','','tps:tps:kode_tps','jumlah_kirim:number,jumlah_kembali:number'],
  pengaduan:['idpengaduan,tanggal,pelapor,hp,tps,kategori,kronologi,bukti_foto,status,tindak_lanjut','tanggal,tps,kategori,status','','tps:tps:kode_tps','tanggal:date,hp:tel,kronologi:textarea,tindak_lanjut:textarea'],
  anggaran:['idanggaran,tanggal,pos_anggaran,masuk,keluar,uraian,pj,foto_kwitansi','tanggal,pos_anggaran,masuk,keluar','','','tanggal:date,masuk:number,keluar:number,uraian:textarea'],
  jadwal:['idjadwal,tahapan,tgl_mulai,tgl_selesai,pj,status,keterangan','tahapan,tgl_mulai,tgl_selesai,status','','','tgl_mulai:date,tgl_selesai:date,keterangan:textarea'],
  roles:['role,hide,validasi,alamat,koordinat','role,hide,validasi,alamat','','','hide:textarea,validasi:textarea,alamat:textarea'],
  desa:['id,nama,kec,periode,ketua,footer','nama,kec,ketua','','',''],
  printer:['idprinter,nama,role,aktif','idprinter,nama,role,aktif','','role:roles:role',''],
  thema:['idthema,nama,mode,primary,bg,surface,text,aktif','nama,mode,aktif','','mode:thema:mode,aktif:thema:aktif','primary:color,bg:color,surface:color,text:color'],
  skema:['sheet,kolom,visual,form,datalist,type','sheet,visual,kolom','','','kolom:textarea,visual:textarea,form:textarea,datalist:textarea,type:textarea']
};

const THEMA_DEF=[
  ['TH01','Flat Void Terang','light','','','','','ya'],
  ['TH02','Flat Void Gelap','dark','','','','','tidak']
];

const L=localStorage,$=id=>document.getElementById(id),Q=(s,p=document)=>p.querySelector(s);
const D={h:$('h'),q:$('q'),msg:$('msg'),tl:$('tools'),sb:$('sb'),sv:$('sv'),fc:$('fc'),fi:$('fi'),sh:$('sh-sel'),st:$('st-sel'),act:$('act-sel'),fb:$('box-form'),db:$('box-dash'),bb:$('bb'),ls:$('list'),ft:$('ft'),bnft:$('bn-ft'),tp:$('tape'),bn:$('box-nota')};
const QA=(s,p=D.fb)=>[...p.querySelectorAll(s)];
const K={u:L.u||'',cur:'users',v:'dash',idx:null,page:1,sort:0,dir:1,grid:0,conf:null,raw:'',slice:'',bilikIdx:null,pickBilik:0,df:{tps:'',dusun:''},db:{}};

let SHS=Object.keys(DB_DEF),COLS={},VIS={},FORMS={},DLS={},TYPES={},CASCADE={},seq=0,prevCols={};

const S=(v,l)=>{const s=String(v??'').trim();return l?s.toLowerCase():s};
const N=v=>{const n=parseFloat(String(v??'').replace(/[^\d.-]/g,''));return isFinite(n)&&n>0?n:0};
const IMG_RE=/^(https?:\/\/|data:image\/(png|jpe?g|webp|gif|bmp);base64,)/i,PIC_RE=/foto|bukti/i;
const dl=(c,f,m='text/plain;charset=utf-8')=>{const u=URL.createObjectURL(new Blob([c],{type:m})),a=Object.assign(document.createElement('a'),{href:u,download:f});document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},300)};
const ci=(s,k)=>(COLS[s]||[]).indexOf(k),cv=(r,s,k)=>{const i=ci(s,k);return r&&i>-1&&r[i]!==undefined?String(r[i]):''};
const gid=(p=K.cur.slice(0,2).toUpperCase()+'-')=>p+Date.now().toString(36).slice(-4).toUpperCase()+(++seq).toString(36).padStart(2,'0').slice(-2).toUpperCase()+Math.random().toString(36).slice(2,4).toUpperCase();
const fmt=n=>N(n).toLocaleString('id-ID'),today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),now=()=>new Date().toTimeString().slice(0,8);
const desa=()=>{const r=K.db.desa?.[0]||[];return Object.fromEntries(['nama','kec','ketua','footer'].map(k=>[k,cv(r,'desa',k)||DESA[k]]))};

const parsePairs=str=>{const m={};String(str||'').split(',').forEach(x=>{const p=x.indexOf(':');if(p>0)m[x.slice(0,p).trim()]=x.slice(p+1).trim()});return m};
const seedSkemaRows=()=>Object.entries(DB_DEF).map(([sh,[kolom,visual,form,datalist,type]])=>[sh,kolom,visual,form,datalist,type]);
const cloneThemaRows=()=>THEMA_DEF.map(r=>r.slice());

const applySchema=()=>{
  const defs={},skRows=K.db.skema||[];
  if(!skRows.length)Object.assign(defs,DB_DEF);
  else{
    skRows.forEach(r=>{
      const t=String(r?.[0]??'').trim().toLowerCase();if(!/^[a-z0-9_]+$/.test(t))return;
      const is6=r.length>=4||(String(r?.[1]??'').includes(',')&&String(r?.[1]??'').split(',').length>=String(r?.[2]??'').split(',').length);
      const c=String(is6?(r?.[1]??''):(r?.[2]??'')).trim();if(!c)return;
      const v=String(is6?(r?.[2]??''):(r?.[1]??'')).trim()||c.split(',').slice(0,4).join(',');
      defs[t]=[c,v,is6?String(r?.[3]??'').trim():'',is6?String(r?.[4]??'').trim():(DB_DEF[t]?.[3]||''),is6?String(r?.[5]??'').trim():(DB_DEF[t]?.[4]||'')];
    });
    for(const[t,cfg]of Object.entries(DB_DEF))if(!defs[t])defs[t]=cfg;
  }
  const oldCols={...prevCols};
  SHS=Object.keys(defs);COLS={};VIS={};FORMS={};DLS={};TYPES={};
  SHS.forEach(s=>{
    const[c,v,f,dlv,tp]=defs[s],nextC=c.split(',').map(x=>x.trim()).filter(Boolean),oldC=oldCols[s];
    if(oldC?.length&&K.db[s]?.length&&(oldC.length!==nextC.length||oldC.some((x,i)=>x!==nextC[i]))){
      const idxMap=new Map(oldC.map((col,i)=>[col.toLowerCase(),i]));
      K.db[s]=K.db[s].map(r=>nextC.map((col,i)=>{const j=idxMap.get(col.toLowerCase());return j!==undefined?(r[j]??''):(i<r.length&&!oldC[i]?r[i]:'')}));
    }
    COLS[s]=nextC;prevCols[s]=nextC.slice();
    VIS[s]=v.split(',').map(x=>x.trim()).filter(Boolean);
    FORMS[s]=f?f.split(',').map(x=>x.trim()).filter(Boolean):[];
    DLS[s]=parsePairs(dlv);TYPES[s]=parsePairs(tp);
    K.db[s]=K.db[s]||[];
  });
  for(const k of Object.keys(K.db))if(!SHS.includes(k))delete K.db[k];
  CASCADE=Object.fromEntries(['tps','calon'].map(p=>[p,SHS.filter(s=>s!==p&&s!=='users'&&s!=='suara').flatMap(s=>COLS[s].map((c,i)=>((p==='tps'&&c==='tps')||(p==='calon'&&c==='idcalon'))?[s,i]:null)).filter(Boolean)]));
  if(D.sh)D.sh.dataset.s='';if(D.st)D.st.dataset.c='';
};

applySchema();

const paintThema=mode=>{
  L.theme=mode==='dark'?'dark':'light';
  document.documentElement.dataset.theme=L.theme;
};

const applyActiveThema=()=>{
  const list=K.db.thema||[],actRow=list.find(r=>S(cv(r,'thema','aktif'),1)==='ya')||list[0];
  paintThema(actRow?S(cv(actRow,'thema','mode'),1):(L.theme||'light'));
};

const activateThemaRow=targetRow=>{
  const ia=ci('thema','aktif');if(ia===-1||!targetRow)return;
  (K.db.thema||[]).forEach(r=>{const nv=r===targetRow?'ya':'tidak';if(r[ia]!==nv){r[ia]=nv;save(r,'thema',1)}});
};

let db=null,syncing=0,needSync=0,stmr=null,_dl=$('_ac'),_k='',_full=0,_sig='';
const _ac=new Map();
const clearAcCache=()=>{_ac.clear();if(_dl)_dl.textContent='';_k='';_full=0};
const resolveRef=col=>col==='idcalon'?'calon':(col==='tps'||col==='dusun')?'tps':col==='role'?'roles':'';

const idb=(st,m,fn,fb=null)=>new Promise(res=>{if(!db)return res(fb);try{const tx=db.transaction(st,m),r=fn(tx.objectStore(st));if(!r){tx.oncomplete=()=>res(1);tx.onerror=()=>res(fb);return}r.onsuccess=()=>res(r.result??fb);r.onerror=()=>res(fb)}catch{res(fb)}});

const save=(r,tn=K.cur,y=2)=>{
  idb('mut','readwrite',s=>s.put({i:`${Date.now().toString(36).padStart(9,'0')}_${(++seq).toString(36).padStart(5,'0')}`,tn,y,r:r.slice()}));
  clearTimeout(stmr);stmr=setTimeout(()=>syn(),150);
};

const resetPemilihBySuara=sr=>{
  if(!sr||!K.db.users?.length)return;
  const tps=S(cv(sr,'suara','tps'),1),dus=S(cv(sr,'suara','dusun'),1),jam=S(cv(sr,'suara','waktu'),1),pet=S(cv(sr,'suara','petugas'),1);
  const ciSt=ci('users','status_pilih'),ciJm=ci('users','jam_hadir'),ciPt=ci('users','petugas'),ciRl=ci('users','role');
  const cands=K.db.users.filter(u=>S(u[ciRl]||'pemilih',1)==='pemilih'&&S(u[ciSt],1)==='sudah'&&(!tps||S(cv(u,'users','tps'),1)===tps)&&(!dus||S(cv(u,'users','dusun'),1)===dus));
  let u=cands.find(x=>S(x[0],1)===pet||S(cv(x,'users','nik'),1)===pet);
  if(!u&&jam)u=cands.find(x=>{const j=S(x[ciJm],1);return j&&(j===jam||j.slice(0,5)===jam.slice(0,5))});
  if(!u&&cands.length===1)u=cands[0];
  if(u){u[ciSt]='belum';if(ciJm!==-1)u[ciJm]='';if(ciPt!==-1)u[ciPt]='';save(u,'users',1)}
};

const delRow=(tn,row,seen=new Set())=>{
  const id=S(row?.[0],1);if(!id||seen.has(`${tn}\x1f${id}`))return;
  seen.add(`${tn}\x1f${id}`);
  if(tn==='suara')resetPemilihBySuara(row);
  if(tn==='printer'&&row[0])PrinterBLE.hapus(row[0]);
  K.db[tn]=(K.db[tn]||[]).filter(r=>r!==row);
  save(row,tn,0);
  if(tn==='thema'&&S(cv(row,'thema','aktif'),1)==='ya'&&K.db.thema?.length)activateThemaRow(K.db.thema[0]);
  const refs=CASCADE[tn];if(!refs?.length)return;
  const keys=new Set([id]);
  if(tn==='tps'){const kc=S(cv(row,'tps','kode_tps'),1);if(kc)keys.add(kc)}
  refs.forEach(([cSh,cIdx])=>{(K.db[cSh]||[]).filter(cr=>{const v=S(cr[cIdx],1);return v&&keys.has(v)}).forEach(cr=>delRow(cSh,cr,seen))});
};

const persist=()=>{
  const before=Object.fromEntries(SHS.map(s=>[s,(COLS[s]||[]).join(',')]));
  applySchema();
  SHS.forEach(s=>{const after=(COLS[s]||[]).join(',');if(before[s]&&before[s]!==after&&K.db[s]?.length)K.db[s].forEach(r=>save(r,s,1))});
  applyActiveThema();clearAcCache();
  try{L.sp_st=JSON.stringify({cur:K.cur,u:K.u,grid:K.grid,df:K.df});idb('kv','readwrite',s=>s.put(K.db,'mat'))}catch{}
};

const dedupMut=q=>{
  const m=new Map();
  for(const x of q){
    const k=`${x.tn}\x1f${S(x.r?.[0],1)}`,p=m.get(k);
    if(!p){m.set(k,{...x,r:x.r.slice()});continue}
    if(x.y===0){p.y===2?m.delete(k):(p.y=0,p.r=x.r.slice())}
    else if(p.y!==0){if(x.y===2)p.y=2;p.r=x.r.slice()}
  }
  return[...m.values()];
};

async function req(p={}){
  p.u=L.u||K.u||'admin';
  for(const[u,ct,tag]of[[API.d1,'application/json','d1'],[API.gas,'text/plain;charset=utf-8','gas']]){
    if(!u)continue;
    try{
      const r=await fetch(u,{method:'POST',headers:{'Content-Type':ct},body:JSON.stringify(p),signal:AbortSignal.timeout?.(tag==='d1'?2500:15e3)});
      const j=await r.json();if(j?.ok)return{...j,_via:tag};
    }catch{}
  }
  return{ok:0};
}

async function syn(force=0){
  if((!API.d1&&!API.gas)||!navigator.onLine||!db)return 0;
  if(syncing){needSync=Math.max(needSync,force?2:1);return 0}
  syncing=1;
  try{
    if(force)L.vs='[]';
    const ver=JSON.parse(L.vs||'[]');let q=await idb('mut','readonly',s=>s.getAll(),[]);
    if(q.length){
      q.sort((a,b)=>a.i<b.i?-1:a.i>b.i?1:0);
      const batch=dedupMut(q);
      if(batch.length){
        const pr=await req({a:'push',m:batch,tn:SHS,cols:COLS,gasUrl:API.gas});
        if(!pr.ok)throw 0;
        if(pr._via==='gas'&&API.d1)L.d1_dirty='1';
      }
      await idb('mut','readwrite',s=>{q.forEach(x=>s.delete(x.i))});
      q=await idb('mut','readonly',s=>s.getAll(),[]);
    }
    if(L.d1_dirty&&API.d1){
      const h=await req({a:'push',m:SHS.flatMap(tn=>(K.db[tn]||[]).map(r=>({tn,y:2,r}))),tn:SHS,cols:COLS,gasUrl:''});
      if(h._via==='d1')delete L.d1_dirty;
    }
    let m=force?await req({a:'sync_gas',tn:SHS,cols:COLS,gasUrl:API.gas}):null;
    if(!m?.v)m=await req({a:'manifest',tn:SHS,cols:COLS});
    if(!m?.v)throw 0;
    const pull=SHS.map((_,i)=>force||(m.v[i]&&m.v[i]!==ver[i])?{t:i}:null).filter(Boolean);
    if(pull.length&&!q.length){
      const b=await req({a:'pull_batch',reqs:pull,tn:SHS,cols:COLS});
      if(b.ok&&b.results){
        const skRes=b.results.find(x=>SHS[x?.t]==='skema');
        if(skRes){ver[skRes.t]=skRes.v;K.db.skema=skRes.r||[];applySchema()}
        b.results.forEach(x=>{const n=SHS[x?.t];if(n&&x?.v&&n!=='skema'){ver[x.t]=x.v;K.db[n]=x.r||[]}});
        L.vs=JSON.stringify(ver);persist();
        if(b.results.some(x=>SHS[x?.t]==='printer'))PrinterBLE.init();
        if(K.u&&K.idx===null&&K.v!=='edit')render();
      }
    }
  }catch{}
  syncing=0;const nx=needSync;needSync=0;if(nx)setTimeout(()=>syn(nx===2),0);
}

const seed=()=>{
  Object.assign(K.db,{
    desa:[['DS01',DESA.nama,DESA.kec,'2026 - 2034',DESA.ketua,DESA.footer]],
    roles:[['admin','','','',''],['panitia','','','',''],['kpps','roles,desa,anggaran,calon,del,clear','','',''],['saksi','roles,desa,anggaran,users,del,edit,imp,clear','','',''],['pengawas','roles,desa,del,edit,imp,clear','','',''],['pemilih','all','','','']],
    tps:[['TPS01','TPS-01','Kp. Cibagolo','Balai Desa Cililitan','Budi Santoso','081234567801','4','-6.375200,105.984100','aktif'],['TPS02','TPS-02','Kp. Tunasjaya','SDN Cililitan 02','Siti Aminah','081234567802','3','-6.376800,105.985900','aktif']],
    calon:[['CL01','1','Badru Tamim','Pak Tamim','3601011001750001','SD','Wiraswasta','Desa Cililitan Mandiri & Digital','','sah'],['CL02','2','Heri Suhendar, M.Pd','Pak Heri','3601015504800002','S2 Pendidikan','Pendidik','Ekonomi Kerakyatan & Kesehatan Gratis','','sah']],
    users:[
      ['admin','admin','admin','','','Admin Utama','','','','','','','','','',''],
      ['kpps1','kpps1','kpps','','','Budi Santoso (KPPS 01)','','','Kp. Cibagolo','','TPS-01','','','','',''],
      ['warga1','123','pemilih','3601010101900001','3601010101001','Agus Salim','L','1990-01-01','Kp. Cibagolo','001/001','TPS-01','Tidak','belum','','',''],
      ['warga2','123','pemilih','3601010202920002','3601010101002','Rina Marlina','P','1992-02-02','Kp. Cibagolo','002/001','TPS-01','Tidak','belum','','',''],
      ['warga3','123','pemilih','3601010303650003','3601010101003','Mbah Karto','L','1965-03-03','Kp. Tunasjaya','003/001','TPS-01','Lansia','sudah','08:15:00','admin',''],
      ['warga4','123','pemilih','3601010505880005','36010201001','Dedi Supriyadi','L','1988-05-05','Kp. Tunasjaya','001/003','TPS-02','Tidak','sudah','08:45:00','admin','']
    ],
    suara:[['SR001','TPS-01','Kp. Tunasjaya','CL01','1','Badru Tamim','sah','08:16:00','admin','HSH01'],['SR002','TPS-02','Kp. Cibagolo','CL02','2','Heri Suhendar, M.Pd','sah','08:46:00','admin','HSH02']],
    saksi:[['SK01','Ujang Hermawan','3601011212900001','081311112222','CL01','TPS-01','MND-01','hadir','']],
    logistik:[['LG01','Kotak Suara Aluminium','TPS-01','2','2','Baik','Budi Santoso','06:30:00','']],
    anggaran:[['AG01',today(),'Hibah APBDes','50000000','0','Dana Pilkades','Bendahara','']],
    jadwal:[['JD01','Pemungutan Suara',today(),today(),'KPPS','berlangsung','07.00 - 13.00 WIB']],
    printer:K.db.printer||[],
    thema:cloneThemaRows(),
    skema:seedSkemaRows()
  });
  applySchema();SHS.forEach(s=>K.db[s].forEach(r=>save(r,s,2)));persist();
};

const initDB=onReady=>{
  const rq=indexedDB.open('pilkades_db',1);
  rq.onupgradeneeded=e=>{const d=e.target.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('mut'))d.createObjectStore('mut',{keyPath:'i'})};
  rq.onsuccess=async e=>{
    db=e.target.result;const m=await idb('kv','readonly',s=>s.get('mat'));
    if(m)Object.assign(K.db,m);
    if(!K.db.skema?.length){K.db.skema=seedSkemaRows();K.db.skema.forEach(r=>save(r,'skema',2))}
    if(!K.db.thema?.length){K.db.thema=cloneThemaRows();K.db.thema.forEach(r=>save(r,'thema',2))}
    applySchema();applyActiveThema();
    PrinterBLE.init(st=>{if(K.v==='nota'||(K.v==='list'&&K.cur==='printer'))msg(st.status);if(K.v==='nota')render()});
    onReady();syn(0);
  };
  rq.onerror=()=>onReady();
};