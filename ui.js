'use strict';

import {API,L,Q,QA,D,K,SHS,COLS,VIS,FORMS,DLS,TYPES,S,N,esc,IMG_RE,PIC_RE,ci,cv,gid,fmt,today,now,desa} from './schema.js';
import {save,persist} from './store.js';

export let regMode=0,closingNota=0;
export const setRegMode=v=>{regMode=v};

let scStr=null,scTmr=null;

export const msg=t=>{D.msg.hidden=!t;D.msg.textContent=t||''};
export const go=(v,idx=null)=>{if(D.q.value.trim()){D.q.value='';K.page=1}if(v!=='list')K.pickBilik=0;K.v=v;K.idx=idx;K.conf=null;render()};
export const setTheme=t=>{document.documentElement.dataset.theme=t};
export const askConf=(k,t,r=0)=>{if(K.conf===k)return 1;K.conf=k;r?render():msg(t);return 0};

export const uObj=()=>K.u?K.db.users?.find(r=>S(r[0],1)===S(K.u,1)||S(cv(r,'users','nik'),1)===S(K.u,1)):null;
export const role=()=>{if(!K.u)return'';const r=uObj();return r?S(cv(r,'users','role')||'pemilih',1):'admin'};
export const uTps=()=>{const r=uObj();return r?S(cv(r,'users','tps'),1):''};
export const isAdm=(rl=role())=>rl==='admin'||rl==='panitia';
export const okLoc=(t,d)=>{const ft=S(K.df.tps,1),fd=S(K.df.dusun,1);return(!ft||S(t,1)===ft)&&(!fd||S(d,1).includes(fd))};
export const visRow=(r,sh=K.cur)=>{if(isAdm())return 1;const ut=uTps();if(!ut)return 1;const tc=ci(sh,'tps')!==-1?ci(sh,'tps'):ci(sh,'kode_tps');return tc===-1||!r[tc]||S(r[tc],1)===ut};
export const roleRow=(rl=role())=>K.db.roles?.find(r=>S(cv(r,'roles','role')||r[0],1)===rl);

export const can=(k,s=K.cur)=>{
  const key=S(k,1);if(!SHS.includes(key)&&!['add','del','edit','imp','clear'].includes(key))return 1;
  if(!K.u)return 0;const rl=role();if(isAdm(rl))return 1;
  const h=S(cv(roleRow(rl),'roles','hide'),1);if(!h)return 1;
  const l=h.split(',').map(x=>S(x,1)),sh=S(s,1);
  return!(l.includes('all')||l.includes('*')||l.includes(key)||(s&&(l.includes(`${sh}.${key}`)||l.includes(sh))));
};

export const validRow=(row,sh=K.cur)=>{
  const rules=S(cv(roleRow(),'roles','validasi'));if(!rules)return'';
  for(const part of rules.split(',')){
    const[target,rule]=part.trim().split(':');if(!rule)continue;
    const[tSh,col]=target.includes('.')?target.split('.'):[sh,target];
    if(S(tSh,1)!==S(sh,1))continue;
    const val=cv(row,sh,col);
    if(rule==='req'&&!S(val))return`${col} wajib diisi`;
    if(rule.startsWith('min')&&N(val)<N(rule.slice(3)))return`${col} min ${rule.slice(3)}`;
  }
  return'';
};

export const addBtn=(a,txt,sh=K.cur,ex='',p=D.ft)=>{
  if(!can(a,sh))return;
  const bs=[...p.children].filter(e=>e.tagName==='BUTTON'),sel=Q('select[data-a="enum"]',p);
  if(bs.length<3&&!sel)return p.insertAdjacentHTML('beforeend',`<button data-a="${esc(a)}" ${ex}>${esc(txt)}</button>`);
  if(sel)return sel.insertAdjacentHTML('beforeend',`<option value="${esc(a)}" ${ex}>${esc(txt)}</option>`);
  const b3=bs[2],m3=b3.getAttribute('data-cam')?'data-cam="1"':'';b3.remove();
  p.insertAdjacentHTML('beforeend',`<select data-a="enum"><option value="" disabled selected>Lainnya</option><option value="${esc(b3.dataset.a)}" ${m3}>${esc(b3.textContent)}</option><option value="${esc(a)}" ${ex}>${esc(txt)}</option></select>`);
};

const inpBox=(tag,attrs,val='')=>`<div><${tag} ${attrs}>${tag==='textarea'?val:''}</${tag}><div></div></div>`;
const pwBox=attrs=>`<div><div class="pw-w"><input type="password" ${attrs}><button type="button" data-a="tpw" aria-label="Lihat">👁</button></div><div></div></div>`;

export const readForm=cs=>{const row=new Array(cs.length).fill('');QA('[data-col]').forEach(i=>{const j=cs.indexOf(i.dataset.col);if(j!==-1)row[j]=S(i.value)});return row};
export const hint=(inp,txt)=>{if(!inp)return;const c=inp.dataset.col||'',v=S(inp.value),b=inp.nextElementSibling;if(b?.tagName==='DIV')txt!==undefined?b.textContent=txt:c!=='nik'&&(b.innerHTML=v&&(PIC_RE.test(c)||IMG_RE.test(v))?`<img src="${esc(v)}" width="160" onerror="this.remove()">`:'')};

export const stopScan=()=>{clearInterval(scTmr);scTmr=null;scStr?.getTracks().forEach(t=>t.stop());scStr=null;D.sv.srcObject=null;D.sb.hidden=1};
export const startScan=()=>{
  if(scStr)return stopScan();
  if(!('BarcodeDetector' in window))return msg('Kamera tidak didukung');
  const det=new BarcodeDetector({formats:['qr_code','code_128','code_39','ean_13']});
  navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(s=>{
    scStr=s;D.sv.srcObject=s;D.sv.play();D.sb.hidden=0;
    scTmr=setInterval(async()=>{try{const cs=await det.detect(D.sv);if(cs?.length){const raw=S(cs[0].rawValue);stopScan();const di=(K.db.users||[]).findIndex(r=>S(cv(r,'users','nik'),1)===S(raw,1)||S(r[0],1)===S(raw,1));if(di!==-1){K.cur='users';go('form',di)}else{D.q.value=raw;K.page=1;render()}}}catch{}},250);
  }).catch(()=>msg('Izin kamera ditolak'));
};

export const matched=(sh=K.cur)=>{
  const rows=K.db[sh]||[],qw=S(D.q.value,1).split(/\s+/).filter(Boolean),res=[];
  rows.forEach((r,i)=>{
    if(!visRow(r,sh)||!okLoc(cv(r,sh,'tps'),cv(r,sh,'dusun')))return;
    if(K.slice&&sh==='users'){
      if(S(cv(r,'users','role')||'pemilih',1)!=='pemilih')return;
      const st=S(cv(r,'users','status_pilih'),1),ds=S(cv(r,'users','disabilitas'),1);
      if((K.slice==='sudah'&&st!=='sudah')||(K.slice==='belum'&&st==='sudah')||(K.slice==='disabilitas'&&(!ds||ds==='tidak')))return;
    }
    if(K.slice&&sh==='suara'){const j=S(cv(r,'suara','jenis'),1);if((K.slice==='sah'&&j!=='sah')||(K.slice==='tidak_sah'&&j==='sah'))return}
    if(!qw.length||qw.every(w=>r.join(' ').toLowerCase().includes(w)))res.push(i);
  });
  return res;
};

export const stats=()=>{
  let dpt=0,sdh=0,blm=0,dis=0,sah=0,batal=0,km=0,kk=0;
  const calon=(K.db.calon||[]).slice().sort((a,b)=>N(cv(a,'calon','nourut'))-N(cv(b,'calon','nourut')));
  const vm=new Map(calon.map(c=>[S(cv(c,'calon','idcalon')||c[0],1),0]));
  (K.db.users||[]).forEach(r=>{
    if(S(cv(r,'users','role')||'pemilih',1)!=='pemilih'||!visRow(r,'users')||!okLoc(cv(r,'users','tps'),cv(r,'users','dusun')))return;
    dpt++;S(cv(r,'users','status_pilih'),1)==='sudah'?sdh++:blm++;
    const ds=S(cv(r,'users','disabilitas'),1);if(ds&&ds!=='tidak')dis++;
  });
  const evTps=new Set();
  (K.db.suara||[]).forEach(s=>{
    if(!visRow(s,'suara')||!okLoc(cv(s,'suara','tps'),cv(s,'suara','dusun')))return;
    evTps.add(S(cv(s,'suara','tps'),1));
    if(S(cv(s,'suara','jenis'),1)!=='sah')batal++;
    else{sah++;const id=S(cv(s,'suara','idcalon'),1);if(vm.has(id))vm.set(id,vm.get(id)+1)}
  });
  let tpsIn=evTps.size;
  (K.db.rekap_tps||[]).forEach(rk=>{const tc=cv(rk,'rekap_tps','tps');if(visRow(rk,'rekap_tps')&&okLoc(tc,cv(rk,'rekap_tps','dusun'))&&!evTps.has(S(tc,1))){tpsIn++;sah+=N(cv(rk,'rekap_tps','suara_sah'));batal+=N(cv(rk,'rekap_tps','suara_tidak_sah'))}});
  (K.db.anggaran||[]).forEach(a=>{km+=N(cv(a,'anggaran','masuk'));kk+=N(cv(a,'anggaran','keluar'))});
  const tot=sah+batal,part=dpt?((Math.max(sdh,tot)/dpt)*100).toFixed(1):'0.0',golputPct=tot?((batal/tot)*100).toFixed(1):'0.0',totTps=(K.db.tps||[]).filter(t=>okLoc(cv(t,'tps','kode_tps'),cv(t,'tps','dusun'))).length;
  return{dpt,sdh,blm,dis,calon,vm,sah,batal,tot,part,golputPct,tpsIn,totTps,saldo:km-kk};
};

export async function fetchDukcapil(nik){
  const clean=String(nik||'').replace(/\D/g,''),ni=Q('[data-col="nik"]',D.fb);if(clean.length!==16)return;
  let d=null;
  if(API.dukcapil)try{const r=await fetch(API.dukcapil,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nik:clean}),signal:AbortSignal.timeout?.(8e3)});const j=await r.json();if(j?.ok&&j.data)d=j.data}catch{}
  if(!d){const u=(K.db.users||[]).find(r=>cv(r,'users','nik')===clean);if(u)d=Object.fromEntries(['kk','nama','jk','tgl_lahir','dusun','rt_rw','tps','disabilitas'].map(k=>[k,cv(u,'users',k)]))}
  if(!d){
    let dd=+clean.slice(6,8),mm=+clean.slice(8,10),yy=+clean.slice(10,12),jk='L';if(dd>40){dd-=40;jk='P'}
    const yr=(yy<=new Date().getFullYear()%100?2e3:1900)+yy,tgl=`${yr}-${String(mm).padStart(2,'0')}-${String(dd).padStart(2,'0')}`,age=Math.floor((Date.now()-new Date(yr,mm-1,dd))/315576e5);
    if(dd>=1&&dd<=31&&mm>=1&&mm<=12&&age>=17&&age<120)d={jk,tgl_lahir:tgl,tps:K.db.tps?.[0]?cv(K.db.tps[0],'tps','kode_tps'):'TPS-01',dusun:K.db.tps?.[0]?cv(K.db.tps[0],'tps','dusun'):'Dusun Krajan'};
  }
  if(!d)return hint(ni,'NIK tidak valid');
  for(const[k,v]of Object.entries(d)){const el=Q(`[data-col="${k}"]`,D.fb);if(el&&v&&!el.value)el.value=v}
  hint(ni,d.nama||`Valid (${d.jk}/${d.tgl_lahir||''})`);
}
  if(!d){
    let dd=+clean.slice(6,8),mm=+clean.slice(8,10),yy=+clean.slice(10,12),jk='L';if(dd>40){dd-=40;jk='P'}
    const yr=(yy<=new Date().getFullYear()%100?2e3:1900)+yy,age=Math.floor((Date.now()-new Date(yr,mm-1,dd))/315576e5);
    if(dd>=1&&dd<=31&&mm>=1&&mm<=12&&age>=17&&age<120)d={jk,umur:String(age),tps:K.db.tps?.[0]?cv(K.db.tps[0],'tps','kode_tps'):'TPS-01',dusun:K.db.tps?.[0]?cv(K.db.tps[0],'tps','dusun'):'Dusun Krajan'};
  }
  if(!d)return hint(ni,'NIK tidak valid');
  for(const[k,v]of Object.entries(d)){const el=Q(`[data-col="${k}"]`,D.fb);if(el&&v&&!el.value)el.value=v}
  hint(ni,d.nama||`Valid (${d.jk}/${d.umur}th)`);
}

export const showBukti=r=>{
  const ds=desa();
  K.raw=`${ds.nama}\nBUKTI HAK PILIH\n================================\nNama  : ${cv(r,'users','nama')||r[0]}\nNIK   : ${cv(r,'users','nik')||'-'}\nDusun : ${cv(r,'users','dusun')||'-'}\nTPS   : ${cv(r,'users','tps')||'-'}\nWaktu : ${cv(r,'users','jam_hadir')||now()}\nStatus: SAH`;
  go('nota');
};

export const masukBilik=u=>{
  K.db.users=K.db.users||[];
  let idx=K.db.users.findIndex(r=>S(r[0],1)===S(u,1)||S(cv(r,'users','nik'),1)===S(u,1));
  if(idx===-1){const r=new Array(COLS.users.length).fill('');r[0]=u;r[2]='pemilih';r[10]='TPS-01';r[12]='belum';K.db.users.push(r);save(r,'users',2);persist();idx=K.db.users.length-1}
  const row=K.db.users[idx];
  if(S(cv(row,'users','status_pilih'),1)==='sudah')return showBukti(row);
  K.bilikIdx=idx;go('bilik');
};

export function render(){
  D.act.value='';D.fb.innerHTML=D.ft.innerHTML=D.bnft.innerHTML=D.db.innerHTML=D.ls.innerHTML=D.bb.innerHTML='';
  document.body.dataset.grid=K.grid?'1':'0';
  if(K.v!=='nota'&&D.bn.open){closingNota=1;D.bn.close();closingNota=0}
  if(!K.u){
    D.h.hidden=D.tl.hidden=D.db.hidden=D.ls.hidden=D.bb.hidden=1;D.fb.hidden=0;
    const ds=desa();
    D.fb.innerHTML=regMode
      ?`<h3>PENDAFTARAN — ${esc(ds.nama)}</h3>${[
        ['user','Nama Pengguna','',''],
        ['password','Kata Sandi','password',''],
        ['nik','NIK (16 Digit)','number',''],
        ['kk','Nomor KK','number',''],
        ['nama','Nama Lengkap','',''],
        ['jk','Jenis Kelamin (L/P)','','users:jk'],
        ['tgl_lahir','Tanggal Lahir','date',''],
        ['dusun','Dusun','','tps:dusun'],
        ['rt_rw','RT/RW','','users:rt_rw'],
        ['tps','Kode TPS','','tps:kode_tps'],
        ['disabilitas','Disabilitas','','users:disabilitas']
      ].map(([c,lb,tp,ac])=>c==='password'?pwBox(`data-col="${c}" placeholder="${lb}"`):inpBox('input',`${tp?`type="${tp}" `:''}data-col="${c}" placeholder="${lb}"${ac?` data-ac="${ac}"`:''}`)).join('')}`
      :`<h3>MASUK — ${esc(ds.nama)}</h3>${inpBox('input','data-f="user" placeholder="Nama Pengguna / NIK"')}${pwBox('data-f="password" placeholder="Kata Sandi"')}`;
    regMode?(addBtn('reg','Daftar'),addBtn('t-reg','< Masuk')):(addBtn('login','Masuk'),addBtn('t-reg','Daftar Baru'),addBtn('bypass','Admin Demo'));
    return;
  }

  const m=K.v==='menu'?'menu':K.v==='dash'?'dash':K.v==='bilik'?'bilik':K.v==='nota'?'nota':K.idx!==null?'form':K.v==='edit'?'edit':'list';
  D.h.hidden=m==='form'||m==='bilik'||m==='nota';D.tl.hidden=m!=='list'&&m!=='edit';D.fb.hidden=m!=='form';D.db.hidden=m!=='dash';D.bb.hidden=m!=='bilik';D.ls.hidden=m!=='list'&&m!=='edit';

  const alw=SHS.filter(s=>can(s));
  if(D.sh.dataset.s!==alw.join(',')){D.sh.innerHTML=alw.map(s=>`<option value="${s}">${s.toUpperCase()}</option>`).join('');D.sh.dataset.s=alw.join(',')}
  if(!alw.includes(K.cur)&&alw.length)K.cur=alw[0];
  D.sh.value=K.cur;
  const cs=COLS[K.cur]||[];
  if(D.st.dataset.c!==K.cur){D.st.innerHTML='<option value="0">Urutkan...</option>'+cs.map((c,i)=>`<option value="${i+1}">${c}</option>`).join('');D.st.dataset.c=K.cur}
  D.st.value=String(K.sort);
  const ab=Q('[data-a="add"]',D.h);if(ab)ab.hidden=m!=='list'||!can('add',K.cur);

  const nav=(p=D.ft)=>{
    if(role()==='pemilih')return addBtn('logout','Keluar',K.cur,'',p);
    if(m!=='dash')addBtn('v-dash','Hitung Cepat',K.cur,'',p);
    if(m!=='nota')addBtn('cetak-ba','Rekap C1',K.cur,'',p);
  };

  if(m==='menu'){
    addBtn('back','< Kembali');
    addBtn('theme',L.theme==='dark'?'Terang':'Gelap');
    addBtn('demo','Simulasi');addBtn('reset','Atur Ulang');addBtn('logout','Keluar');
  }else if(m==='dash'){
    msg();
    const tps=[...new Set((K.db.tps||[]).map(t=>cv(t,'tps','kode_tps')).filter(Boolean))],st=stats();
    const bars=st.calon.map(c=>{const v=st.vm.get(S(cv(c,'calon','idcalon')||c[0],1))||0,p=st.tot?((v/st.tot)*100).toFixed(1):'0.0';return`<p><b>No.${esc(cv(c,'calon','nourut'))} ${esc(cv(c,'calon','nama'))}</b> — ${fmt(v)} (${p}%)<br><progress max="100" value="${p}"></progress></p>`});
    bars.push(`<p><b>Golput</b> — ${fmt(st.batal)} (${st.golputPct}%)<br><progress max="100" value="${st.golputPct}"></progress></p>`);
    let h=`<div><select data-df="tps"><option value="">Semua TPS</option>${tps.map(t=>`<option value="${esc(t)}"${K.df.tps===t?' selected':''}>${esc(t)}</option>`).join('')}</select><input placeholder="Dusun..." data-df="dusun" value="${esc(K.df.dusun)}"></div>`+
      `<div>${bars.join('')}</div>`;
    [['Total DPT',fmt(st.dpt),'users',''],['Sudah Memilih',fmt(st.sdh),'users','sudah'],['Belum Memilih',fmt(st.blm),'users','belum'],['Partisipasi',st.part+'%','users',''],
     ['Suara Sah',fmt(st.sah),'suara','sah'],['Golput',fmt(st.batal),'suara','tidak_sah'],['Calon',st.calon.length,'calon',''],['TPS',`${st.tpsIn}/${st.totTps||'-'}`,'tps',''],
     ['Saksi',fmt((K.db.saksi||[]).length),'saksi',''],['Disabilitas',fmt(st.dis),'users','disabilitas'],['Pengaduan',fmt((K.db.pengaduan||[]).length),'pengaduan',''],['Saldo Kas','Rp '+fmt(st.saldo),'anggaran','']
    ].forEach(([l,v,s,sl])=>{if(can(s))h+=`<button data-a="nav" data-s="${s}" data-slice="${sl}">${l}: <b>${v}</b></button>`});
    D.db.innerHTML=h;addBtn('v-bilik','Bilik Suara','users');nav();
  }else if(m==='bilik'){
    msg();
    const ur=K.bilikIdx!==null?K.db.users?.[K.bilikIdx]:null;if(!ur)return go('dash');
    const tps=cv(ur,'users','tps')||uTps()||'TPS-01',calon=(K.db.calon||[]).filter(c=>S(cv(c,'calon','status'),1)!=='gugur').sort((a,b)=>N(cv(a,'calon','nourut'))-N(cv(b,'calon','nourut')));
    D.bb.innerHTML=`<div><h3>BILIK SUARA — ${esc(tps)}</h3><b>${esc(cv(ur,'users','nama')||ur[0])} (${esc(cv(ur,'users','nik')||'-')})</b></div>`+
      calon.map((c,i)=>{const id=cv(c,'calon','idcalon')||c[0],no=cv(c,'calon','nourut')||(i+1),nm=cv(c,'calon','nama'),pg=cv(c,'calon','panggilan'),ft=IMG_RE.test(cv(c,'calon','foto'))?cv(c,'calon','foto'):'';return`<div><h4>NO. ${esc(no)}</h4>${ft?`<img src="${esc(ft)}" width="140" onerror="this.remove()"><br>`:''}<b>${esc(nm)}</b>${pg?` <small>(${esc(pg)})</small>`:''}<br><button data-a="cast" data-id="${esc(id)}">${K.conf===`v-${id}`?'KONFIRMASI':`COBLOS ${esc(no)}`}</button></div>`}).join('')+
      `<div><h4>GOLPUT</h4><button data-a="cast" data-id="BATAL">${K.conf==='v-BATAL'?'KONFIRMASI':'GOLPUT'}</button></div>`;
    role()!=='pemilih'?addBtn('back','< Kembali'):addBtn('logout','Keluar');
    if(K.conf?.startsWith('v-'))addBtn('cancel-vote','Batal');
  }else if(m==='nota'){
    msg();D.tp.textContent=K.raw;if(!D.bn.open)D.bn.showModal();
    if(role()!=='pemilih')addBtn('back','< Kembali',K.cur,'',D.bnft);
    addBtn('rawbt','RawBT',K.cur,'',D.bnft);addBtn('jpg','Gambar',K.cur,'',D.bnft);addBtn('print','Cetak',K.cur,'',D.bnft);nav(D.bnft);
  }else if(m==='form'){
    const row=K.idx>=0?K.db[K.cur][K.idx]||[]:[],fCols=FORMS[K.cur]?.length?FORMS[K.cur].filter(c=>cs.includes(c)):cs,dlMap=DLS[K.cur]||{},tpMap=TYPES[K.cur]||{};
    D.fb.innerHTML=`<h3>${esc(K.cur.toUpperCase())}</h3>${fCols.filter(c=>can(c,K.cur)).map(col=>{
      let v=K.idx===-1&&cs.indexOf(col)===0&&K.cur!=='skema'?gid():(row[cs.indexOf(col)]??'');
      if(K.idx===-1&&!v)/tanggal|tgl_/i.test(col)?v=today():/waktu|jam/i.test(col)?v=now():/petugas|user/i.test(col)?v=K.u:col==='status_pilih'?v='belum':col==='status'?v='aktif':col==='role'?v='pemilih':0;
      const tp=(tpMap[col]||'').toLowerCase(),lg=tp==='textarea';
      if(tp==='password'||(!tp&&col==='password'))return pwBox(`placeholder="${esc(col)}" value="${esc(v)}" data-col="${esc(col)}"`);
      const tAttr=!lg&&tp&&/^(text|number|date|tel|url|email|time|datetime-local)$/.test(tp)?`type="${tp}" `:'';
      const acAttr=dlMap[col]?` data-ac="${esc(dlMap[col])}"`:'';
      return inpBox(lg?'textarea':'input',`${tAttr}placeholder="${esc(col)}"${lg?'':` value="${esc(v)}"`} data-col="${esc(col)}"${acAttr}`,lg?esc(v):'');
    }).join('')}`;
    QA('[data-col]').forEach(el=>hint(el));
    addBtn('back','< Kembali');addBtn('save','Simpan');
    if(K.idx>=0)addBtn('dup','Salin');
    if(K.cur==='users'&&K.idx>=0&&S(cv(row,'users','role')||'pemilih',1)==='pemilih'){
      S(cv(row,'users','status_pilih'),1)!=='sudah'?addBtn('to-bilik','Bilik Suara'):addBtn('bukti','Bukti');
    }
    if(cs.some(k=>PIC_RE.test(k))){addBtn('file','Kamera',K.cur,'data-cam="1"');addBtn('file','Galeri')}
    if(cs.some(k=>/lokasi|koordinat/i.test(k)))addBtn('gps','Lokasi');
    if(K.idx>=0)addBtn('del',K.conf==='del'?'Konfirmasi Hapus':'Hapus');
    nav();
  }else{
    if(K.pickBilik&&K.cur==='users')msg('Pilih pemilih untuk Bilik Suara');else msg();
    const rows=K.db[K.cur]||[],res=matched();
    if(K.sort>0&&K.sort<=cs.length){const c2=K.sort-1;res.sort((a,b)=>String(rows[a]?.[c2]||'').localeCompare(String(rows[b]?.[c2]||''),undefined,{numeric:1})*K.dir)}
    else if(K.dir===-1)res.reverse();
    const eff=(VIS[K.cur]||cs).map(c=>ci(K.cur,c)).filter(i=>i!==-1),imgI=cs.findIndex(c=>PIC_RE.test(c)),lim=Math.min(K.page*30,res.length);
    for(let k=0;k<lim;k++){
      const idx=res[k],r=rows[idx]||[],el=document.createElement('div');el.dataset.idx=idx;
      if(m==='edit'){el.contentEditable='true';el.textContent=r.join('|')}
      else{
        if(K.grid&&imgI!==-1&&IMG_RE.test(r[imgI]))el.innerHTML=`<img src="${esc(r[imgI])}" width="120" onerror="this.remove()">`;
        el.appendChild(document.createTextNode(eff.map(i=>!r[i]?'':cs[i]==='nourut'?`[No.${r[i]}]`:cs[i]==='status_pilih'?(r[i]==='sudah'?'SUDAH':'BELUM'):r[i]).filter(Boolean).join(' • ')||'-'));
      }
      D.ls.appendChild(el);
    }
    if(!res.length&&m!=='edit')D.ls.innerHTML='<div>Kosong</div>';
    m==='edit'?(addBtn('back','< Batal'),addBtn('s-bulk','Simpan')):nav();
    if(lim<res.length)addBtn('more',`+${res.length-lim}`);
  }
}