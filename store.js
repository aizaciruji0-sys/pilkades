'use strict';

import {API,DESA,L,K,SHS,COLS,CASCADE,S,N,ci,cv,today,now,nextSeq,seedSkemaRows,applySchema} from './schema.js';

let db=null,syncing=0,needSync=0,stmr=null,onSyncRender=()=>{},onClearAc=()=>{};

export const setHooks=({render,clearAc})=>{onSyncRender=render;onClearAc=clearAc};

export const idb=(st,m,fn,fb=null)=>new Promise(res=>{if(!db)return res(fb);try{const tx=db.transaction(st,m),r=fn(tx.objectStore(st));if(!r){tx.oncomplete=()=>res(1);tx.onerror=()=>res(fb);return}r.onsuccess=()=>res(r.result??fb);r.onerror=()=>res(fb)}catch{res(fb)}});

export const save=(r,tn=K.cur,y=2)=>{
  idb('mut','readwrite',s=>s.put({i:`${Date.now().toString(36).padStart(9,'0')}_${nextSeq().toString(36).padStart(5,'0')}`,tn,y,r:r.slice()}));
  clearTimeout(stmr);
  stmr=setTimeout(()=>syn(),150);
};

export const resetPemilihBySuara=sr=>{
  if(!sr||!K.db.users?.length)return;
  const tps=S(cv(sr,'suara','tps'),1),dus=S(cv(sr,'suara','dusun'),1),jam=S(cv(sr,'suara','waktu'),1),pet=S(cv(sr,'suara','petugas'),1);
  const ciSt=ci('users','status_pilih'),ciJm=ci('users','jam_hadir'),ciPt=ci('users','petugas'),ciRl=ci('users','role');
  const cands=K.db.users.filter(u=>S(u[ciRl]||'pemilih',1)==='pemilih'&&S(u[ciSt],1)==='sudah'&&(!tps||S(cv(u,'users','tps'),1)===tps)&&(!dus||S(cv(u,'users','dusun'),1)===dus));
  let u=cands.find(x=>S(x[0],1)===pet||S(cv(x,'users','nik'),1)===pet);
  if(!u&&jam)u=cands.find(x=>{const j=S(x[ciJm],1);return j&&(j===jam||j.slice(0,5)===jam.slice(0,5))});
  if(!u&&cands.length===1)u=cands[0];
  if(u){u[ciSt]='belum';if(ciJm!==-1)u[ciJm]='';if(ciPt!==-1)u[ciPt]='';save(u,'users',1)}
};

export const delRow=(tn,row,seen=new Set())=>{
  const id=S(row?.[0],1);if(!id||seen.has(`${tn}\x1f${id}`))return;
  seen.add(`${tn}\x1f${id}`);
  if(tn==='suara')resetPemilihBySuara(row);
  K.db[tn]=(K.db[tn]||[]).filter(r=>r!==row);
  save(row,tn,0);
  const refs=CASCADE[tn];if(!refs?.length)return;
  const keys=new Set([id]);
  if(tn==='tps'){const kc=S(cv(row,'tps','kode_tps'),1);if(kc)keys.add(kc)}
  refs.forEach(([cSh,cIdx])=>{(K.db[cSh]||[]).filter(cr=>{const v=S(cr[cIdx],1);return v&&keys.has(v)}).forEach(cr=>delRow(cSh,cr,seen))});
};

export const persist=()=>{
  const before=Object.fromEntries(SHS.map(s=>[s,(COLS[s]||[]).join(',')]));
  applySchema();
  SHS.forEach(s=>{
    const after=(COLS[s]||[]).join(',');
    if(before[s]&&before[s]!==after&&K.db[s]?.length)K.db[s].forEach(r=>save(r,s,1));
  });
  onClearAc();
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

export async function req(p={}){
  p.u=L.u||K.u||'admin';
  for(const[u,ct,tag]of[[API.d1,'application/json','d1'],[API.gas,'text/plain;charset=utf-8','gas']]){
    if(!u)continue;
    try{
      const r=await fetch(u,{method:'POST',headers:{'Content-Type':ct},body:JSON.stringify(p),signal:AbortSignal.timeout?.(tag==='d1'?2500:15e3)});
      const j=await r.json();
      if(j?.ok)return{...j,_via:tag};
    }catch{}
  }
  return{ok:0};
}

export async function syn(force=0){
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
      const seedMuts=SHS.flatMap(tn=>(K.db[tn]||[]).map(r=>({tn,y:2,r})));
      const h=await req({a:'push',m:seedMuts,tn:SHS,cols:COLS,gasUrl:''});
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
        L.vs=JSON.stringify(ver);
        persist();
        if(K.u&&K.idx===null&&K.v!=='edit')onSyncRender();
      }
    }
  }catch{}
  syncing=0;
  const nx=needSync;needSync=0;
  if(nx)setTimeout(()=>syn(nx===2),0);
}

export const seed=()=>{
  Object.assign(K.db,{
    desa:[['DS01',DESA.nama,DESA.kec,'2026 - 2034',DESA.ketua,DESA.footer]],
    roles:[['admin','',''],['panitia','',''],['kpps','roles,desa,anggaran,calon,del,clear',''],['saksi','roles,desa,anggaran,users,del,edit,imp,clear',''],['pengawas','roles,desa,del,edit,imp,clear',''],['pemilih','all','']],
    tps:[['TPS01','TPS-01','Dusun Krajan','Balai Desa Cililitan','Budi Santoso','081234567801','4','-6.375200,105.984100','aktif'],['TPS02','TPS-02','Dusun Mekar','SDN Cililitan 02','Siti Aminah','081234567802','3','-6.376800,105.985900','aktif']],
    calon:[['CL01','1','H. Hendra Wijaya, S.Sos','Pak Hendra','3601011001750001','S1 Administrasi','Wiraswasta','Desa Cililitan Mandiri & Digital','','sah'],['CL02','2','Hj. Ratna Kumala Sari, M.Pd','Bu Ratna','3601015504800002','S2 Pendidikan','Pendidik','Ekonomi Kerakyatan & Kesehatan Gratis','','sah']],
    users:[
      ['admin','admin','admin','','','Admin Utama','','','','','','','','','',''],
      ['kpps1','kpps1','kpps','','','Budi Santoso (KPPS 01)','','','Dusun Krajan','','TPS-01','','','','',''],
      ['warga1','123','pemilih','3601010101900001','3601010101001','Agus Salim','L','1990-01-01','Dusun Krajan','001/001','TPS-01','Tidak','belum','','',''],
      ['warga2','123','pemilih','3601010202920002','3601010101002','Rina Marlina','P','1992-02-02','Dusun Krajan','002/001','TPS-01','Tidak','belum','','',''],
      ['warga3','123','pemilih','3601010303650003','3601010101003','Mbah Karto','L','1965-03-03','Dusun Krajan','003/001','TPS-01','Lansia','sudah','08:15:00','admin',''],
      ['warga4','123','pemilih','3601010505880005','3601010201001','Dedi Supriyadi','L','1988-05-05','Dusun Mekar','001/003','TPS-02','Tidak','sudah','08:45:00','admin','']
    ],
    suara:[['SR001','TPS-01','Dusun Krajan','CL01','1','H. Hendra Wijaya, S.Sos','sah','08:16:00','admin','HSH01'],['SR002','TPS-02','Dusun Mekar','CL02','2','Hj. Ratna Kumala Sari, M.Pd','sah','08:46:00','admin','HSH02']],
    saksi:[['SK01','Ujang Hermawan','3601011212900001','081311112222','CL01','TPS-01','MND-01','hadir','']],
    logistik:[['LG01','Kotak Suara Aluminium','TPS-01','2','2','Baik','Budi Santoso','06:30:00','']],
    anggaran:[['AG01',today(),'Hibah APBDes','50000000','0','Dana Pilkades','Bendahara','']],
    jadwal:[['JD01','Pemungutan Suara',today(),today(),'KPPS','berlangsung','07.00 - 13.00 WIB']],
    skema:seedSkemaRows()
  });
  applySchema();
  SHS.forEach(s=>K.db[s].forEach(r=>save(r,s,2)));
  persist();
};

export const initDB=onReady=>{
  const rq=indexedDB.open('pilkades_db',1);
  rq.onupgradeneeded=e=>{const d=e.target.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('mut'))d.createObjectStore('mut',{keyPath:'i'})};
  rq.onsuccess=async e=>{
    db=e.target.result;
    const m=await idb('kv','readonly',s=>s.get('mat'));
    if(m)Object.assign(K.db,m);
    if(!K.db.skema?.length){K.db.skema=seedSkemaRows();K.db.skema.forEach(r=>save(r,'skema',2))}
    applySchema();
    onReady();
    syn(0);
  };
  rq.onerror=()=>onReady();
};