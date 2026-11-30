'use strict';

import {L,$,Q,QA,D,K,SHS,COLS,S,N,esc,PIC_RE,dl,ci,cv,gid,fmt,today,now,desa} from './schema.js';
import {idb,save,delRow,persist,syn,seed,initDB,setHooks} from './store.js';
import {regMode,setRegMode,closingNota,msg,go,setTheme,askConf,role,uTps,can,validRow,readForm,hint,stopScan,startScan,matched,stats,fetchDukcapil,showBukti,masukBilik,render} from './ui.js';

let _dl=$('_ac'),_k='',_full=0,_sig='';
const _ac=new Map();
const clearAcCache=()=>{_ac.clear();if(_dl)_dl.textContent='';_k='';_full=0};
const resolveRef=col=>col==='idcalon'?'calon':(col==='tps'||col==='dusun')?'tps':col==='role'?'roles':'';

setHooks({render,clearAc:clearAcCache});

const act={
  closemsg:()=>{K.conf=null;msg();render()},
  grid:()=>{K.grid=K.grid?0:1;persist();render()},
  dir:()=>{K.dir=-K.dir;K.page=1;render()},
  more:()=>{K.page++;render()},
  refresh:()=>{syn(1);render()},
  scan:startScan,
  'stop-scan':stopScan,
  print:()=>print(),
  'cancel-vote':()=>act.closemsg(),
  logout:()=>{stopScan();K.u=L.u='';K.slice='';K.bilikIdx=null;K.pickBilik=0;setRegMode(0);persist();render()},
  file:b=>{b.dataset.cam?D.fc.setAttribute('capture','environment'):D.fc.removeAttribute('capture');D.fc.click()},
  'v-dash':()=>{K.slice='';K.bilikIdx=null;go('dash')},
  'v-bilik':()=>{K.cur='users';K.grid=0;K.slice='belum';K.page=1;K.pickBilik=1;go('list')},
  nav:b=>{K.cur=b.dataset.s;K.grid=K.cur==='calon'?1:0;K.page=1;K.slice=b.dataset.slice||'';go('list')},
  add:()=>{if(can('add',K.cur))go('form',-1)},
  menu:()=>{K.v=K.v==='menu'?'dash':'menu';D.q.value='';render()},
  theme:()=>{L.theme=L.theme==='dark'?'light':'dark';setTheme(L.theme);render()},
  demo:()=>{seed();go('dash')},
  't-reg':()=>{setRegMode(regMode?0:1);msg();render()},
  tpw:b=>{const i=b.previousElementSibling;if(i){const s=i.type==='password';i.type=s?'text':'password';b.textContent=s?'🙈':'👁'}},
  login:()=>{
    const u=S(Q('[data-f="user"]',D.fb)?.value,1),p=S(Q('[data-f="password"]',D.fb)?.value);
    if(!u)return msg('Nama Pengguna / NIK wajib diisi');
    const f=K.db.users?.find(r=>S(r[0],1)===u||S(cv(r,'users','nik'),1)===u);
    if(f){const pw=cv(f,'users','password');if(pw&&pw!==p)return msg('Kata sandi salah');K.u=L.u=f[0]}
    else if(!K.db.users?.length&&u==='admin'){const a=new Array(COLS.users.length).fill('');a[0]='admin';a[1]='admin';a[2]='admin';K.db.users=[a];save(a,'users',2);K.u=L.u='admin'}
    else return msg('Akun tidak ditemukan');
    persist();msg();role()==='pemilih'?masukBilik(K.u):go('dash');
  },
  reg:()=>{
    const d=Object.fromEntries(QA('[data-col]').map(i=>[i.dataset.col,S(i.value)]));
    if(!d.user||!d.nama)return msg('Nama Pengguna & Nama wajib diisi');
    if(d.nik.replace(/\D/g,'').length!==16)return msg('NIK wajib 16 digit');
    const dob=d.tgl_lahir?new Date(d.tgl_lahir):null;
    if(!dob||isNaN(dob)||Math.floor((Date.now()-dob)/315576e5)<17)return msg('Minimal 17 tahun');
    if((K.db.users||[]).some(r=>S(r[0],1)===S(d.user,1)||S(cv(r,'users','nik'),1)===S(d.nik,1)))return msg('Nama Pengguna / NIK sudah terdaftar');
    d.role='pemilih';
    const row=COLS.users.map(c=>d[c]||(c==='tps'?'TPS-01':c==='status_pilih'?'belum':''));
    (K.db.users=K.db.users||[]).push(row);save(row,'users',2);K.u=L.u=row[0];setRegMode(0);persist();
    msg();masukBilik(K.u);
  },
  bypass:()=>{if(!K.db.users?.length&&!K.db.calon?.length)seed();K.u=L.u='admin';setRegMode(0);persist();go('dash')},
  back:()=>{stopScan();K.conf=K.bilikIdx=null;K.v==='menu'||K.v==='bilik'||K.v==='nota'?go('dash'):K.idx!==null?go('list'):K.v!=='dash'&&(K.slice='',go('dash'))},
  'to-bilik':()=>{const r=K.db.users[K.idx];if(S(cv(r,'users','status_pilih'),1)==='sudah')return msg('Sudah memilih');K.bilikIdx=K.idx;go('bilik')},
  bukti:()=>showBukti(K.db.users[K.idx]),
  dup:()=>{
    if(!(K.idx>=0)||!can('add',K.cur))return;
    const row=readForm(COLS[K.cur]);row[0]=gid();
    if(K.cur==='users'){const nk=ci('users','nik');if(nk!==-1)row[nk]=''}
    (K.db[K.cur]=K.db[K.cur]||[]).push(row);save(row,K.cur,2);persist();
    go('form',K.db[K.cur].length-1);
  },
  cast:b=>{
    const id=b.dataset.id;if(!askConf(`v-${id}`,'',1))return;
    const ur=K.bilikIdx!==null?K.db.users?.[K.bilikIdx]:null;if(!ur)return go('dash');
    const tps=cv(ur,'users','tps')||uTps()||'TPS-01',dus=cv(ur,'users','dusun'),bt=id==='BATAL',cl=!bt?(K.db.calon||[]).find(c=>S(cv(c,'calon','idcalon')||c[0],1)===S(id,1)):null;
    const sr=[gid('SR-'),tps,dus,bt?'BATAL':(cv(cl,'calon','idcalon')||id),bt?'0':cv(cl,'calon','nourut'),bt?'GOLPUT':cv(cl,'calon','nama'),bt?'tidak_sah':'sah',now(),K.u,Math.random().toString(36).slice(2,10).toUpperCase()];
    (K.db.suara=K.db.suara||[]).push(sr);save(sr,'suara',2);
    ur[ci('users','status_pilih')]='sudah';ur[ci('users','jam_hadir')]=now();ur[ci('users','petugas')]=K.u;save(ur,'users',1);K.bilikIdx=null;
    persist();showBukti(ur);
  },
  save:()=>{
    const cs=COLS[K.cur],base=(K.idx>=0&&K.db[K.cur][K.idx])?K.db[K.cur][K.idx].slice():new Array(cs.length).fill('');
    const row=readForm(cs).map((v,i)=>v||base[i]||'');
    if(!row[0])row[0]=K.cur==='skema'?'':gid();
    if(K.cur==='skema'){
      row[0]=S(row[0],1);
      if(!/^[a-z0-9_]+$/.test(row[0]))return msg('Nama sheet wajib huruf/angka/_');
      if(!S(row[1]))return msg('Kolom wajib diisi');
      if(!S(row[2]))row[2]=row[1].split(',').slice(0,4).join(',');
    }
    const err=validRow(row,K.cur);if(err)return msg(err);
    if((K.db[K.cur]||[]).some((r,i)=>i!==K.idx&&S(r[0],1)===S(row[0],1)))return msg('ID sudah terdaftar');
    if(K.cur==='users'){const nk=cv(row,'users','nik');if(nk&&(K.db.users||[]).some((r,i)=>i!==K.idx&&S(cv(r,'users','nik'),1)===S(nk,1)))return msg('NIK sudah terdaftar')}
    K.idx===-1?(K.db[K.cur].push(row),save(row,K.cur,2)):(K.db[K.cur][K.idx]=row,save(row,K.cur,1));
    persist();go('list');
  },
  del:()=>{if(!askConf('del','Konfirmasi hapus?'))return;delRow(K.cur,K.db[K.cur][K.idx]);persist();go('list')},
  reset:()=>{if(!askConf('reset','Konfirmasi atur ulang DB?'))return;stopScan();idb('kv','readwrite',s=>s.clear());idb('mut','readwrite',s=>s.clear());SHS.forEach(s=>K.db[s]=[]);L.vs='[]';persist();render()},
  's-bulk':()=>{const n=COLS[K.cur].length;QA('[data-idx]',D.ls).forEach(d=>{const i=+d.dataset.idx;if(K.db[K.cur][i]){const p=d.textContent.split('|').map(x=>S(x));while(p.length<n)p.push('');K.db[K.cur][i]=p.slice(0,n);save(K.db[K.cur][i],K.cur,1)}});persist();go('list')},
  'cetak-ba':()=>{
    const ds=desa(),st=stats(),W2=32,pad=s=>{const t=S(s).slice(0,W2),l=(W2-t.length)>>1;return' '.repeat(l)+t},lr=(l,r)=>l+' '.repeat(Math.max(1,W2-l.length-String(r).length))+r;
    K.raw=[pad(ds.nama),pad(ds.kec),pad('BERITA ACARA & REKAP C1'),'='.repeat(W2),lr('Tanggal',today()),lr('Waktu',now()),lr('Wilayah',K.df.tps||'SEMUA TPS'),'-'.repeat(W2),'I. DATA PEMILIH',lr('Total DPT',fmt(st.dpt)),lr('Memilih',fmt(st.sdh)),lr('Partisipasi',st.part+'%'),'-'.repeat(W2),'II. SUARA CALON',...st.calon.flatMap(c=>{const v=st.vm.get(S(cv(c,'calon','idcalon')||c[0],1))||0,p=st.tot?((v/st.tot)*100).toFixed(1):'0.0';return[`No.${cv(c,'calon','nourut')} ${cv(c,'calon','nama').slice(0,26)}`,lr(` (${p}%)`,`${fmt(v)} suara`)]}),lr(`Golput (${st.golputPct}%)`,`${fmt(st.batal)} suara`),'-'.repeat(W2),lr('Suara Sah',fmt(st.sah)),lr('Tidak Sah',`${fmt(st.batal)} (${st.golputPct}%)`),lr('Total Masuk',fmt(st.tot)),'='.repeat(W2),pad(`( ${ds.ketua} )`)].join('\n');
    go('nota');
  },
  rawbt:()=>{if(K.raw){const u=encodeURIComponent(K.raw+'\r\n\r\n\r\n');location.href=/Android/i.test(navigator.userAgent)?`intent:${u}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;`:`rawbt:${u}`}},
  jpg:()=>{if(!K.raw)return;const ls=K.raw.split('\n'),c=document.createElement('canvas'),x=c.getContext('2d');x.font='13px monospace';c.width=Math.ceil(Math.max(280,...ls.map(l=>x.measureText(l).width)))+16;c.height=ls.length*18+16;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';x.font='13px monospace';x.textBaseline='top';ls.forEach((l,i)=>x.fillText(l,8,i*18+8));c.toBlob(b=>b&&dl(b,`pilkades_${Date.now()}.png`,'image/png'))},
  gps:()=>{const t=Q('[data-col="lokasi"],[data-col="koordinat"]',D.fb);navigator.geolocation?.getCurrentPosition(p=>{if(t)t.value=`${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`},()=>msg('Gagal lokasi'),{enableHighAccuracy:1,timeout:5e3})},
  sh:e=>{K.cur=e.value;K.grid=K.cur==='calon'?1:0;K.page=1;K.slice='';K.pickBilik=0;go('list')},
  st:e=>{K.sort=+e.value||0;K.page=1;render()},
  enum:e=>{const o=e.selectedOptions[0],a=e.value;e.value='';if(a)act[a]?.(o)},
  act:e=>{
    const a=e.value;e.value='';
    if(['edit','imp','clear'].includes(a)&&!can(a,K.cur))return msg('Akses ditolak');
    if(a==='edit')go(K.v==='edit'?'list':'edit');
    else if(a==='tsv')dl([COLS[K.cur].join('\t'),...(K.db[K.cur]||[]).map(r=>r.join('\t'))].join('\n'),`${K.cur}_${today()}.tsv`,'text/tab-separated-values');
    else if(a==='imp')D.fi.click();
    else if(a==='demo')act.demo();
    else if(a==='clear'){
      const idxs=matched();
      if(!idxs.length)return msg('Data kosong');
      if(!askConf('clear',`Hapus ${idxs.length} baris?`))return;
      const targets=idxs.map(i=>K.db[K.cur]?.[i]).filter(Boolean);
      targets.forEach(r=>delRow(K.cur,r));
      K.conf=null;persist();render();
    }
  }
};

const _dbSig=d=>{if(!d)return'';let s='';for(const k in d){const r=d[k];let h=r?.length||0;if(r)for(let i=0;i<r.length;i++){const row=r[i];if(!row||typeof row!=='object'){h=(h*31+String(row).length)|0;continue}let v='';for(let j=0;j<row.length;j++)v+=String(row[j]??'')+'\x1f';h=(h*31+v.length+(v.charCodeAt(0)||0)+(v.charCodeAt(v.length>>1)||0)+(v.charCodeAt(v.length-1)||0))|0}s+=`${k}:${h}|`}return s};
const _syncAc=inp=>{const pair=_ac.get(_k),len=inp.value.trim().length,mode=len===0?1:len>=3?2:0;if(!pair||_full===mode)return;if(mode===0)(_dl.textContent='',_full=0);else if(mode===1)(_dl.innerHTML=pair[0],_full=1);else if(_full===1&&pair[1])(_dl.insertAdjacentHTML('beforeend',pair[1]),_full=2);else(_dl.innerHTML=pair[0]+pair[1],_full=2)};

if(!globalThis._acBound){
  globalThis._acBound=1;
  addEventListener('focusin',({target:inp})=>{
    if(inp?.tagName!=='INPUT')return;
    const col=inp.dataset.col||inp.name,src=inp.dataset.ac?.trim()||'',sh=K?.cur||'',isNum=inp.type==='number',key=`${isNum?'n:':''}${src?`s:${src}`:`c:${sh}:${col}`}`;
    if(!D.fb.contains(inp)||!K?.db||(!src&&(K?.idx===null||!K?.u||regMode))||inp.readOnly||inp.disabled||!/^(|text|search|tel|url|email|number)$/.test(inp.type)||(!col&&!src)||(!src&&(!sh||PIC_RE.test(col))))return inp.removeAttribute('list');
    const sig=_dbSig(K.db);if(_sig!==sig)(_sig=sig,clearAcCache());
    _dl||=document.body.appendChild(Object.assign(document.createElement('datalist'),{id:'_ac'}));
    if(inp.getAttribute('list')!=='_ac')inp.setAttribute('list','_ac');
    if(!_ac.has(key)){
      const freq=new Map(),dbKeys=Object.keys(K.db),p=src.indexOf(':'),a=p<0?'':src.slice(0,p),r=(p<0?src:src.slice(p+1))||'0',idx0=src?-1:ci(sh,col),tSh=idx0>=0?(resolveRef(col)||sh):sh,tCol=src?(/^\d+$/.test(r)?+r:r):(idx0>=0&&tSh===sh?idx0:col);
      if(col==='jk')for(const v of['L','P'])freq.set(v.toLowerCase(),[v,999]);
      else if(col==='disabilitas')for(const v of['Tidak','Fisik','Netra','Rungu','Mental','Lansia'])freq.set(v.toLowerCase(),[v,999]);
      for(const sSh of(src?(!a||a==='*'?dbKeys:[a]):[tSh])){
        const realSh=K.db[sSh]?sSh:dbKeys.find(k=>k.toLowerCase()===sSh.toLowerCase()),rows=realSh&&K.db[realSh],idx=realSh?(typeof tCol==='number'?tCol:ci(realSh,tCol)):-1;
        if(rows?.length&&idx>=0)for(const row of rows){
          const s=String(row?.[idx]??'').trim();
          if(s&&(!isNum||Number.isFinite(+s))){const low=s.toLowerCase(),h=freq.get(low);h?h[1]++:freq.set(low,[s,1])}
        }
      }
      const opts=[...freq.values()].sort((a,b)=>(b[1]-a[1])||(a[0]>b[0])||-1).map(([v])=>`<option value="${esc(v)}">`);
      _ac.set(key,[opts.slice(0,7).join(''),opts.slice(7).join('')]);
    }
    if(_k!==key)(_k=key,_full=-1);
    _syncAc(inp);
  });
  addEventListener('input',({target:inp})=>{if(inp?.tagName==='INPUT'&&inp.getAttribute('list')==='_ac'&&D.fb.contains(inp)&&_k)_syncAc(inp)});
}

if(!globalThis._uiBound){
  globalThis._uiBound=1;
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-a]');
    if(b&&b.tagName!=='SELECT'){const a=b.dataset.a;if(!['del','act','reset'].includes(a)&&!a.startsWith('cast')&&K.conf){K.conf=null;msg()}return act[a]?.(b)}
    const r=e.target.closest('#list>[data-idx]');
    if(r&&K.v==='list'&&K.idx===null){
      const idx=+r.dataset.idx;
      if(K.pickBilik&&K.cur==='users'){
        const ur=K.db.users?.[idx];
        if(S(cv(ur,'users','role')||'pemilih',1)!=='pemilih')return msg('Bukan pemilih');
        if(S(cv(ur,'users','status_pilih'),1)==='sudah')return showBukti(ur);
        K.bilikIdx=idx;K.pickBilik=0;return go('bilik');
      }
      go('form',idx);
    }
  });
  document.addEventListener('input',e=>{
    const t=e.target;
    if(t.id==='q'){K.page=1;return render()}
    if(t.dataset.df){const k=t.dataset.df,p=t.selectionStart;K.df[k]=t.value;persist();render();const nx=Q(`[data-df="${k}"]`,D.db);if(nx){nx.focus();try{nx.setSelectionRange(p,p)}catch{}}return}
    if(t.dataset.col==='nik'&&t.value.replace(/\D/g,'').length===16)return fetchDukcapil(t.value);
    if(t.dataset.col)hint(t);
  });
  document.addEventListener('change',e=>{
    const t=e.target;if(t.dataset.a)act[t.dataset.a]?.(t);
    const f=t.files?.[0];if(!f)return;
    const rd=new FileReader();
    if(t===D.fc){rd.onload=ev=>{const im=new Image();im.onload=()=>{const s=im.width>480?480/im.width:1,c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);const ti=QA('[data-col]').find(i=>PIC_RE.test(i.dataset.col));if(ti){ti.value=c.toDataURL('image/jpeg',.65);hint(ti)}};im.src=ev.target.result};rd.readAsDataURL(f)}
    else if(t===D.fi){rd.onload=ev=>{const ls=ev.target.result.split(/\r?\n/).filter(Boolean);if(!ls.length)return;const sp=ls[0].includes('\t')?'\t':ls[0].includes(';')?';':',',cs=COLS[K.cur],st=ls[0].split(sp).map(x=>S(x,1)).every(h=>cs.includes(h))?1:0;for(let i=st;i<ls.length;i++){const p=ls[i].split(sp).map(x=>S(x)),r=new Array(cs.length).fill('');for(let j=0;j<Math.min(p.length,cs.length);j++)r[j]=p[j];if(!r[0])r[0]=gid();(K.db[K.cur]=K.db[K.cur]||[]).push(r);save(r,K.cur,2)}persist();render()};rd.readAsText(f)}
    t.value='';
  });
  D.bn.addEventListener('close',()=>{if(!closingNota&&K.v==='nota')act.back()});
  document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'&&D.fb.contains(e.target)){e.preventDefault();(!K.u?(regMode?act.reg:act.login):act.save)()}else if(e.key==='Escape')!D.sb.hidden?stopScan():act.back()});
  addEventListener('online',()=>syn(1));
}

(() => {
  if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
  if(L.theme)setTheme(L.theme);
  try{const d=JSON.parse(L.sp_st||'null');if(d){if(d.cur&&SHS.includes(d.cur))K.cur=d.cur;if(d.u)K.u=L.u=d.u;if(d.df)Object.assign(K.df,d.df);K.grid=d.grid?1:0}}catch{}
  initDB(()=>K.u&&role()==='pemilih'?masukBilik(K.u):render());
})();