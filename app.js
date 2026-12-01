'use strict';

let regMode=0,closingNota=0,scStr=null,scTmr=null;

const fitBtn=b=>{
  if(!b?.isConnected||!b.offsetParent)return;
  const w=b.clientWidth,h=b.clientHeight;if(w<8||h<8)return;
  const key=`${w}x${h}:${b.textContent}`;if(b._fk===key)return;b._fk=key;
  const max=b.parentElement===D.h?18:Math.min(14,Math.max(10,Math.floor(h*0.33)));
  let lo=6.5,hi=max;b.style.fontSize=hi+'px';
  if(b.scrollWidth<=w+1&&b.scrollHeight<=h+1)return;
  for(let i=0;i<7;i++){
    const mid=(lo+hi)/2;b.style.fontSize=mid+'px';
    (b.scrollWidth<=w+1&&b.scrollHeight<=h+1)?(lo=mid):(hi=mid);
  }
  b.style.fontSize=Math.floor(lo*10)/10+'px';
};
const fitBtns=(p=document)=>p.querySelectorAll('button').forEach(fitBtn);
const _btnRo=new ResizeObserver(es=>{for(const e of es)e.target.isConnected?fitBtn(e.target):_btnRo.unobserve(e.target)});
const _btnMo=new MutationObserver(ms=>{for(const m of ms){for(const n of m.removedNodes)if(n.nodeType===1)(n.tagName==='BUTTON'?[n]:[...n.querySelectorAll('button')]).forEach(b=>_btnRo.unobserve(b));for(const n of m.addedNodes)if(n.nodeType===1)(n.tagName==='BUTTON'?[n]:[...n.querySelectorAll('button')]).forEach(b=>{_btnRo.observe(b);fitBtn(b)})}});

const msg=t=>{D.msg.hidden=!t;D.msg.textContent=t||''};
const go=(v,idx=null)=>{if(D.q.value.trim()){D.q.value='';K.page=1}if(v!=='list')K.pickBilik=0;K.v=v;K.idx=idx;K.conf=null;render()};
const askConf=(k,t,r=0)=>{if(K.conf===k)return 1;K.conf=k;r?render():msg(t);return 0};

const uObj=()=>K.u?K.db.users?.find(r=>S(r[0],1)===S(K.u,1)||S(cv(r,'users','nik'),1)===S(K.u,1)):null;
const role=()=>{if(!K.u)return'';const r=uObj();return r?S(cv(r,'users','role')||'pemilih',1):'admin'};
const uTps=()=>{const r=uObj();return r?S(cv(r,'users','tps'),1):''};
const isAdm=(rl=role())=>rl==='admin'||rl==='panitia';
const okLoc=(t,d)=>{const ft=S(K.df.tps,1),fd=S(K.df.dusun,1);return(!ft||S(t,1)===ft)&&(!fd||S(d,1).includes(fd))};
const visRow=(r,sh=K.cur)=>{if(isAdm())return 1;const ut=uTps();if(!ut)return 1;const tc=ci(sh,'tps')!==-1?ci(sh,'tps'):ci(sh,'kode_tps');return tc===-1||!r[tc]||S(r[tc],1)===ut};
const roleRow=(rl=role())=>K.db.roles?.find(r=>S(cv(r,'roles','role')||r[0],1)===rl);

const can=(k,s=K.cur)=>{
  const key=S(k,1);if(!SHS.includes(key)&&!['add','del','edit','imp','clear'].includes(key))return 1;
  if(!K.u)return 0;const rl=role();if(isAdm(rl))return 1;
  const h=S(cv(roleRow(rl),'roles','hide'),1);if(!h)return 1;
  const l=h.split(',').map(x=>S(x,1)),sh=S(s,1);
  return!(l.includes('all')||l.includes('*')||l.includes(key)||(s&&(l.includes(`${sh}.${key}`)||l.includes(sh))));
};

const validRow=(row,sh=K.cur)=>{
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

const mkEl=(tag,attrs={},kids=[])=>{
  const el=document.createElement(tag);
  for(const[k,v]of Object.entries(attrs)){
    if(k==='text')el.textContent=v;
    else if(k==='dataset')Object.assign(el.dataset,v);
    else if(v!==false&&v!=null)el.setAttribute(k,v===true?'':String(v));
  }
  for(const kd of kids)if(kd)el.appendChild(kd);
  return el;
};

const addBtn=(a,txt,sh=K.cur,ex='',p=D.ft)=>{
  if(!can(a,sh))return;
  const bs=[...p.children].filter(e=>e.tagName==='BUTTON'),sel=Q('select[data-a="enum"]',p),isCam=ex.includes('data-cam="1"');
  if(bs.length<3&&!sel)return p.appendChild(mkEl('button',{type:'button',text:txt,dataset:isCam?{a,cam:'1'}:{a}}));
  const mkOpt=(actVal,label,cam)=>mkEl('option',{value:actVal,text:label,dataset:cam?{cam:'1'}:{}});
  if(sel)return sel.appendChild(mkOpt(a,txt,isCam));
  const b3=bs[2],m3=b3.dataset.cam==='1';b3.remove();
  p.appendChild(mkEl('select',{dataset:{a:'enum'}},[mkEl('option',{value:'',disabled:true,selected:true,text:'Lainnya'}),mkOpt(b3.dataset.a,b3.textContent,m3),mkOpt(a,txt,isCam)]));
};

const inpBox=(tag,attrs,val='')=>mkEl('div',{},[mkEl(tag,tag==='textarea'?{...attrs,text:val}:attrs),mkEl('div')]);
const pwBox=attrs=>mkEl('div',{},[mkEl('div',{class:'pw-w'},[mkEl('input',{type:'password',...attrs}),mkEl('button',{type:'button','aria-label':'Lihat',text:'👁',dataset:{a:'tpw'}})]),mkEl('div')]);
const readForm=cs=>{const row=new Array(cs.length).fill('');QA('[data-col]').forEach(i=>{const j=cs.indexOf(i.dataset.col);if(j!==-1)row[j]=S(i.value)});return row};
const hint=(inp,txt)=>{if(!inp)return;const c=inp.dataset.col||'',v=S(inp.value),b=inp.nextElementSibling;if(b?.tagName==='DIV'){b.textContent='';if(txt!==undefined)b.textContent=txt;else if(c!=='nik'&&v&&(PIC_RE.test(c)||IMG_RE.test(v))){const im=mkEl('img',{src:v,width:'160'});im.onerror=()=>im.remove();b.appendChild(im)}}};

const stopScan=()=>{clearInterval(scTmr);scTmr=null;scStr?.getTracks().forEach(t=>t.stop());scStr=null;D.sv.srcObject=null;D.sb.hidden=1};
const startScan=()=>{
  if(scStr)return stopScan();
  if(!('BarcodeDetector' in window))return msg('Kamera tidak didukung');
  const det=new BarcodeDetector({formats:['qr_code','code_128','code_39','ean_13']});
  navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(s=>{
    scStr=s;D.sv.srcObject=s;D.sv.play();D.sb.hidden=0;
    scTmr=setInterval(async()=>{try{const cs=await det.detect(D.sv);if(cs?.length){const raw=S(cs[0].rawValue);stopScan();const di=(K.db.users||[]).findIndex(r=>S(cv(r,'users','nik'),1)===S(raw,1)||S(r[0],1)===S(raw,1));if(di!==-1){K.cur='users';go('form',di)}else{D.q.value=raw;K.page=1;render()}}}catch{}},250);
  }).catch(()=>msg('Izin kamera ditolak'));
};

const matched=(sh=K.cur)=>{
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

const stats=()=>{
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

async function fetchDukcapil(nik){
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

const showBukti=r=>{
  const ds=desa();
  K.raw=`${ds.nama}\nBUKTI HAK PILIH\n================================\nNama  : ${cv(r,'users','nama')||r[0]}\nNIK   : ${cv(r,'users','nik')||'-'}\nDusun : ${cv(r,'users','dusun')||'-'}\nTPS   : ${cv(r,'users','tps')||'-'}\nWaktu : ${cv(r,'users','jam_hadir')||now()}\nStatus: SAH`;
  go('nota');
};

const masukBilik=u=>{
  K.db.users=K.db.users||[];
  let idx=K.db.users.findIndex(r=>S(r[0],1)===S(u,1)||S(cv(r,'users','nik'),1)===S(u,1));
  if(idx===-1){const r=new Array(COLS.users.length).fill('');r[0]=u;r[2]='pemilih';r[10]='TPS-01';r[12]='belum';K.db.users.push(r);save(r,'users',2);persist();idx=K.db.users.length-1}
  const row=K.db.users[idx];
  if(S(cv(row,'users','status_pilih'),1)==='sudah')return showBukti(row);
  K.bilikIdx=idx;go('bilik');
};

const clearViewNodes=()=>[D.fb,D.ft,D.bnft,D.db,D.ls,D.bb].forEach(n=>{n.textContent=''});
const setSelOpts=(sel,opts,keyAttr,keyVal)=>{
  if(sel.dataset[keyAttr]===keyVal)return;
  sel.textContent='';
  opts.forEach(([v,t])=>sel.appendChild(mkEl('option',{value:v,text:t})));
  sel.dataset[keyAttr]=keyVal;
};

function render(){
  D.act.value='';clearViewNodes();
  document.body.dataset.grid=K.grid?'1':'0';
  if(K.v!=='nota'&&D.bn.open){closingNota=1;D.bn.close();closingNota=0}
  if(!K.u){
    D.h.hidden=D.tl.hidden=D.db.hidden=D.ls.hidden=D.bb.hidden=1;D.fb.hidden=0;
    const ds=desa();
    D.fb.appendChild(mkEl('h3',{text:(regMode?'PENDAFTARAN — ':'MASUK — ')+ds.nama}));
    if(regMode){
      [['user','Nama Pengguna','',''],['password','Kata Sandi','password',''],['nik','NIK (16 Digit)','number',''],['kk','Nomor KK','number',''],
       ['nama','Nama Lengkap','',''],['jk','Jenis Kelamin (L/P)','','users:jk'],['tgl_lahir','Tanggal Lahir','date',''],['dusun','Dusun','','tps:dusun'],
       ['rt_rw','RT/RW','','users:rt_rw'],['tps','Kode TPS','','tps:kode_tps'],['disabilitas','Disabilitas','','users:disabilitas']
      ].forEach(([c,lb,tp,ac])=>{
        if(c==='password')D.fb.appendChild(pwBox({placeholder:lb,dataset:{col:c}}));
        else{const a={placeholder:lb,dataset:{col:c}};if(tp)a.type=tp;if(ac)a.dataset.ac=ac;D.fb.appendChild(inpBox('input',a))}
      });
      addBtn('reg','Daftar');addBtn('t-reg','< Masuk');
    }else{
      D.fb.appendChild(inpBox('input',{placeholder:'Nama Pengguna / NIK',dataset:{f:'user'}}));
      D.fb.appendChild(pwBox({placeholder:'Kata Sandi',dataset:{f:'password'}}));
      addBtn('login','Masuk');addBtn('t-reg','Daftar Baru');addBtn('bypass','Admin Demo');
    }
    return fitBtns();
  }

  const m=K.v==='menu'?'menu':K.v==='dash'?'dash':K.v==='bilik'?'bilik':K.v==='nota'?'nota':K.idx!==null?'form':K.v==='edit'?'edit':'list';
  D.h.hidden=m==='form'||m==='bilik'||m==='nota';D.tl.hidden=m!=='list'&&m!=='edit';D.fb.hidden=m!=='form';D.db.hidden=m!=='dash';D.bb.hidden=m!=='bilik';D.ls.hidden=m!=='list'&&m!=='edit';

  const alw=SHS.filter(s=>can(s));
  setSelOpts(D.sh,alw.map(s=>[s,s.toUpperCase()]),'s',alw.join(','));
  if(!alw.includes(K.cur)&&alw.length)K.cur=alw[0];
  D.sh.value=K.cur;
  const cs=COLS[K.cur]||[];
  setSelOpts(D.st,[['0','Urutkan...'],...cs.map((c,i)=>[String(i+1),c])],'c',K.cur);
  D.st.value=String(K.sort);
  const ab=Q('[data-a="add"]',D.h);if(ab)ab.hidden=m!=='list'||!can('add',K.cur);

  const nav=(p=D.ft)=>{
    if(role()==='pemilih')return addBtn('logout','Keluar',K.cur,'',p);
    if(m!=='dash')addBtn('v-dash','Hitung Cepat',K.cur,'',p);
    if(m!=='nota')addBtn('cetak-ba','Rekap C1',K.cur,'',p);
  };

  if(m==='menu'){
    addBtn('back','< Kembali');addBtn('reset','Atur Ulang');addBtn('logout','Keluar');
  }else if(m==='dash'){
    msg();
    const tps=[...new Set((K.db.tps||[]).map(t=>cv(t,'tps','kode_tps')).filter(Boolean))],st=stats();
    const flt=mkEl('div');
    const selT=mkEl('select',{dataset:{df:'tps'}});
    selT.appendChild(mkEl('option',{value:'',text:'Semua TPS'}));
    tps.forEach(t=>{const o=mkEl('option',{value:t,text:t});if(K.df.tps===t)o.selected=true;selT.appendChild(o)});
    const inpD=mkEl('input',{placeholder:'Dusun...',value:K.df.dusun,dataset:{df:'dusun'}});
    flt.append(selT,inpD);

    const barsBox=mkEl('div');
    const addBar=(lbl,pctStr,pctNum)=>{
      const p=mkEl('p'),b=mkEl('b',{text:lbl}),pr=mkEl('progress',{max:'100',value:pctNum});
      p.append(b,document.createTextNode(` — ${pctStr}`),mkEl('br'),pr);
      barsBox.appendChild(p);
    };
    st.calon.forEach(c=>{const v=st.vm.get(S(cv(c,'calon','idcalon')||c[0],1))||0,pct=st.tot?((v/st.tot)*100).toFixed(1):'0.0';addBar(`No.${cv(c,'calon','nourut')} ${cv(c,'calon','nama')}`,`${fmt(v)} (${pct}%)`,pct)});
    addBar('Golput',`${fmt(st.batal)} (${st.golputPct}%)`,st.golputPct);
    D.db.append(flt,barsBox);

    [['Total DPT',fmt(st.dpt),'users',''],['Sudah Memilih',fmt(st.sdh),'users','sudah'],['Belum Memilih',fmt(st.blm),'users','belum'],['Partisipasi',st.part+'%','users',''],
     ['Suara Sah',fmt(st.sah),'suara','sah'],['Golput',fmt(st.batal),'suara','tidak_sah'],['Calon',st.calon.length,'calon',''],['TPS',`${st.tpsIn}/${st.totTps||'-'}`,'tps',''],
     ['Saksi',fmt((K.db.saksi||[]).length),'saksi',''],['Disabilitas',fmt(st.dis),'users','disabilitas'],['Pengaduan',fmt((K.db.pengaduan||[]).length),'pengaduan',''],['Saldo Kas','Rp '+fmt(st.saldo),'anggaran','']
    ].forEach(([l,v,s,sl])=>{
      if(!can(s))return;
      const btn=mkEl('button',{type:'button',dataset:{a:'nav',s,slice:sl}});
      btn.append(document.createTextNode(l+': '),mkEl('b',{text:String(v)}));
      D.db.appendChild(btn);
    });
    addBtn('v-bilik','Bilik Suara','users');nav();
  }else if(m==='bilik'){
    msg();
    const ur=K.bilikIdx!==null?K.db.users?.[K.bilikIdx]:null;if(!ur)return go('dash');
    const tps=cv(ur,'users','tps')||uTps()||'TPS-01',calon=(K.db.calon||[]).filter(c=>S(cv(c,'calon','status'),1)!=='gugur').sort((a,b)=>N(cv(a,'calon','nourut'))-N(cv(b,'calon','nourut')));
    const hdr=mkEl('div',{},[mkEl('h3',{text:'BILIK SUARA — '+tps}),mkEl('b',{text:`${cv(ur,'users','nama')||ur[0]} (${cv(ur,'users','nik')||'-'})`})]);
    D.bb.appendChild(hdr);
    calon.forEach((c,i)=>{
      const id=cv(c,'calon','idcalon')||c[0],no=cv(c,'calon','nourut')||(i+1),nm=cv(c,'calon','nama'),pg=cv(c,'calon','panggilan'),ft=IMG_RE.test(cv(c,'calon','foto'))?cv(c,'calon','foto'):'';
      const card=mkEl('div',{},[mkEl('h4',{text:'NO. '+no})]);
      if(ft){const im=mkEl('img',{src:ft,width:'140'});im.onerror=()=>im.remove();card.append(im,mkEl('br'))}
      card.appendChild(mkEl('b',{text:nm}));
      if(pg)card.append(document.createTextNode(' '),mkEl('small',{text:`(${pg})`}));
      card.append(mkEl('br'),mkEl('button',{type:'button',text:K.conf===`v-${id}`?'KONFIRMASI':`COBLOS ${no}`,dataset:{a:'cast',id}}));
      D.bb.appendChild(card);
    });
    D.bb.appendChild(mkEl('div',{},[mkEl('h4',{text:'GOLPUT'}),mkEl('button',{type:'button',text:K.conf==='v-BATAL'?'KONFIRMASI':'GOLPUT',dataset:{a:'cast',id:'BATAL'}})]));
    role()!=='pemilih'?addBtn('back','< Kembali'):addBtn('logout','Keluar');
    if(K.conf?.startsWith('v-'))addBtn('cancel-vote','Batal');
  }else if(m==='nota'){
    D.tp.textContent=K.raw;if(!D.bn.open)D.bn.showModal();
    const ble=PrinterBLE.getState(),ak=ble.printers.find(p=>p.id===ble.aktifId);
    if(role()!=='pemilih')addBtn('back','< Kembali',K.cur,'',D.bnft);
    addBtn('ble-print',ak?`Cetak (${ak.name})`:'Cetak',K.cur,'',D.bnft);
    addBtn('ble-add','+ Printer',K.cur,'',D.bnft);
    addBtn('jpg','Gambar',K.cur,'',D.bnft);addBtn('print','Print',K.cur,'',D.bnft);nav(D.bnft);
  }else if(m==='form'){
    const row=K.idx>=0?K.db[K.cur][K.idx]||[]:[],fCols=FORMS[K.cur]?.length?FORMS[K.cur].filter(c=>cs.includes(c)):cs,dlMap=DLS[K.cur]||{},tpMap=TYPES[K.cur]||{};
    D.fb.appendChild(mkEl('h3',{text:K.cur.toUpperCase()}));
    fCols.filter(c=>can(c,K.cur)).forEach(col=>{
      let v=K.idx===-1&&cs.indexOf(col)===0&&K.cur!=='skema'?gid():(row[cs.indexOf(col)]??'');
      if(K.idx===-1&&!v)/tanggal|tgl_/i.test(col)?v=today():/waktu|jam/i.test(col)?v=now():/petugas|user/i.test(col)?v=K.u:col==='status_pilih'?v='belum':col==='aktif'?v=(K.cur==='thema'?'tidak':'ya'):col==='mode'?v='light':col==='status'?v='aktif':col==='role'?v=(K.cur==='printer'?(role()||'admin'):'pemilih'):0;
      const tp=(tpMap[col]||'').toLowerCase(),lg=tp==='textarea';
      if(tp==='password'||(!tp&&col==='password'))return D.fb.appendChild(pwBox({placeholder:col,value:String(v),dataset:{col}}));
      const isCol=tp==='color';
      const attrs={placeholder:col,dataset:{col}};
      if(!lg&&tp&&/^(text|number|date|tel|url|email|time|datetime-local|color)$/.test(tp))attrs.type=tp;
      if(!lg)attrs.value=isCol&&!/^#[0-9a-f]{6}$/i.test(v)?'#2563eb':String(v);
      if(!isCol&&dlMap[col])attrs.dataset.ac=dlMap[col];
      D.fb.appendChild(inpBox(lg?'textarea':'input',attrs,lg?String(v):''));
    });
    QA('[data-col]').forEach(el=>hint(el));
    addBtn('back','< Kembali');addBtn('save','Simpan');
    if(K.idx>=0)addBtn('dup','Salin');
    if(K.cur==='thema'&&K.idx>=0)addBtn('use-thema','Aktifkan');
    if(K.cur==='printer'){addBtn('ble-add','Pindai BLE');if(K.idx>=0)addBtn('ble-use','Aktifkan')}
    if(K.cur==='users'&&K.idx>=0&&S(cv(row,'users','role')||'pemilih',1)==='pemilih')S(cv(row,'users','status_pilih'),1)!=='sudah'?addBtn('to-bilik','Bilik Suara'):addBtn('bukti','Bukti');
    if(cs.some(k=>PIC_RE.test(k))){addBtn('file','Kamera',K.cur,'data-cam="1"');addBtn('file','Galeri')}
    if(cs.includes('koordinat'))addBtn('gps','Koordinat');
    if(K.idx>=0)addBtn('del',K.conf==='del'?'Konfirmasi Hapus':'Hapus');
    nav();
  }else{
    if(K.pickBilik&&K.cur==='users')msg('Pilih pemilih untuk Bilik Suara');else if(K.cur!=='printer')msg();
    const rows=K.db[K.cur]||[],res=matched();
    if(K.sort>0&&K.sort<=cs.length){const c2=K.sort-1;res.sort((a,b)=>String(rows[a]?.[c2]||'').localeCompare(String(rows[b]?.[c2]||''),undefined,{numeric:1})*K.dir)}
    else if(K.dir===-1)res.reverse();
    const eff=(VIS[K.cur]||cs).map(c=>ci(K.cur,c)).filter(i=>i!==-1),imgI=cs.findIndex(c=>PIC_RE.test(c)),lim=Math.min(K.page*30,res.length);
    for(let k=0;k<lim;k++){
      const idx=res[k],r=rows[idx]||[],el=mkEl('div',{dataset:{idx:String(idx)}});
      if(m==='edit'){el.contentEditable='plaintext-only';el.textContent=r.join('|')}
      else{
        if(K.grid&&imgI!==-1&&IMG_RE.test(r[imgI])){const im=mkEl('img',{src:r[imgI],width:'120'});im.onerror=()=>im.remove();el.appendChild(im)}
        el.appendChild(document.createTextNode(eff.map(i=>!r[i]?'':cs[i]==='nourut'?`[No.${r[i]}]`:cs[i]==='status_pilih'?(r[i]==='sudah'?'SUDAH':'BELUM'):(K.cur==='thema'&&cs[i]==='aktif')?(S(r[i],1)==='ya'?'AKTIF':''):r[i]).filter(Boolean).join(' • ')||'-'));
      }
      D.ls.appendChild(el);
    }
    if(!res.length&&m!=='edit')D.ls.appendChild(mkEl('div',{text:'Kosong'}));
    if(m==='edit')addBtn('back','< Batal'),addBtn('s-bulk','Simpan');
    else{if(K.cur==='printer')addBtn('ble-add','+ Printer BLE','printer');nav()}
    if(lim<res.length)addBtn('more',`+${res.length-lim}`);
  }
  fitBtns();
}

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
  logout:()=>{stopScan();K.u=L.u='';K.slice='';K.bilikIdx=null;K.pickBilik=0;regMode=0;clearAcCache();D.q.value='';clearViewNodes();D.tp.textContent='';persist();render()},
  file:b=>{b.dataset.cam?D.fc.setAttribute('capture','environment'):D.fc.removeAttribute('capture');D.fc.click()},
  'v-dash':()=>{K.slice='';K.bilikIdx=null;go('dash')},
  'v-bilik':()=>{K.cur='users';K.grid=0;K.slice='belum';K.page=1;K.pickBilik=1;go('list')},
  nav:b=>{K.cur=b.dataset.s;K.grid=K.cur==='calon'?1:0;K.page=1;K.slice=b.dataset.slice||'';go('list')},
  add:()=>{if(can('add',K.cur))go('form',-1)},
  menu:()=>{K.v=K.v==='menu'?'dash':'menu';D.q.value='';render()},
  'use-thema':()=>{const r=K.db.thema?.[K.idx];if(!r)return;activateThemaRow(r);persist();msg(`Tema "${cv(r,'thema','nama')||r[0]}" aktif`);go('list')},
  demo:()=>{seed();go('dash')},
  't-reg':()=>{regMode=regMode?0:1;msg();render()},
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
    (K.db.users=K.db.users||[]).push(row);save(row,'users',2);K.u=L.u=row[0];regMode=0;persist();msg();masukBilik(K.u);
  },
  bypass:()=>{if(!K.db.users?.length&&!K.db.calon?.length)seed();K.u=L.u='admin';regMode=0;persist();go('dash')},
  back:()=>{stopScan();K.conf=K.bilikIdx=null;K.v==='menu'||K.v==='bilik'||K.v==='nota'?go('dash'):K.idx!==null?go('list'):K.v!=='dash'&&(K.slice='',go('dash'))},
  'to-bilik':()=>{const r=K.db.users[K.idx];if(S(cv(r,'users','status_pilih'),1)==='sudah')return msg('Sudah memilih');K.bilikIdx=K.idx;go('bilik')},
  bukti:()=>showBukti(K.db.users[K.idx]),
  dup:()=>{
    if(!(K.idx>=0)||!can('add',K.cur))return;
    const row=readForm(COLS[K.cur]);row[0]=gid();
    if(K.cur==='users'){const nk=ci('users','nik');if(nk!==-1)row[nk]=''}
    if(K.cur==='thema'){const ia=ci('thema','aktif');if(ia!==-1)row[ia]='tidak'}
    (K.db[K.cur]=K.db[K.cur]||[]).push(row);save(row,K.cur,2);persist();go('form',K.db[K.cur].length-1);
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
    if(K.cur==='thema'&&S(cv(row,'thema','nama'),1).includes('void')){
      ['primary','bg','surface','text'].forEach(k=>{const j=ci('thema',k);if(j!==-1)row[j]=''});
    }
    const err=validRow(row,K.cur);if(err)return msg(err);
    if((K.db[K.cur]||[]).some((r,i)=>i!==K.idx&&S(r[0],1)===S(row[0],1)))return msg('ID sudah terdaftar');
    if(K.cur==='users'){const nk=cv(row,'users','nik');if(nk&&(K.db.users||[]).some((r,i)=>i!==K.idx&&S(cv(r,'users','nik'),1)===S(nk,1)))return msg('NIK sudah terdaftar')}
    K.idx===-1?(K.db[K.cur].push(row),save(row,K.cur,2)):(K.db[K.cur][K.idx]=row,save(row,K.cur,1));
    if(K.cur==='thema'&&S(cv(row,'thema','aktif'),1)==='ya')activateThemaRow(row);
    persist();
    if(K.cur==='printer'){
      const did=cv(row,'printer','idprinter')||row[0];
      if(S(cv(row,'printer','aktif'),1)==='ya'&&did)PrinterBLE.pilih(did).catch(()=>{});else PrinterBLE.init();
    }
    go('list');
  },
  del:()=>{if(!askConf('del','Konfirmasi hapus?'))return;delRow(K.cur,K.db[K.cur][K.idx]);persist();go('list')},
  reset:()=>{if(!askConf('reset','Konfirmasi atur ulang DB?'))return;stopScan();idb('kv','readwrite',s=>s.clear());idb('mut','readwrite',s=>s.clear());SHS.forEach(s=>K.db[s]=[]);L.vs='[]';persist();render()},
  's-bulk':()=>{const n=COLS[K.cur].length;QA('[data-idx]',D.ls).forEach(d=>{const i=+d.dataset.idx;if(K.db[K.cur][i]){const p=d.textContent.split('|').map(x=>S(x));while(p.length<n)p.push('');K.db[K.cur][i]=p.slice(0,n);save(K.db[K.cur][i],K.cur,1)}});persist();go('list')},
  'cetak-ba':()=>{
    const ds=desa(),st=stats(),W2=32,pad=s=>{const t=S(s).slice(0,W2),l=(W2-t.length)>>1;return' '.repeat(l)+t},lr=(l,r)=>l+' '.repeat(Math.max(1,W2-l.length-String(r).length))+r;
    K.raw=[pad(ds.nama),pad(ds.kec),pad('BERITA ACARA & REKAP C1'),'='.repeat(W2),lr('Tanggal',today()),lr('Waktu',now()),lr('Wilayah',K.df.tps||'SEMUA TPS'),'-'.repeat(W2),'I. DATA PEMILIH',lr('Total DPT',fmt(st.dpt)),lr('Memilih',fmt(st.sdh)),lr('Partisipasi',st.part+'%'),'-'.repeat(W2),'II. SUARA CALON',...st.calon.flatMap(c=>{const v=st.vm.get(S(cv(c,'calon','idcalon')||c[0],1))||0,p=st.tot?((v/st.tot)*100).toFixed(1):'0.0';return[`No.${cv(c,'calon','nourut')} ${cv(c,'calon','nama').slice(0,26)}`,lr(` (${p}%)`,`${fmt(v)} suara`)]}),lr(`Golput (${st.golputPct}%)`,`${fmt(st.batal)} suara`),'-'.repeat(W2),lr('Suara Sah',fmt(st.sah)),lr('Tidak Sah',`${fmt(st.batal)} (${st.golputPct}%)`),lr('Total Masuk',fmt(st.tot)),'='.repeat(W2),pad(`( ${ds.ketua} )`)].join('\n');
    go('nota');
  },
  'ble-add':async()=>{
    try{
      const e=await PrinterBLE.tambah();
      if(K.v==='form'&&K.cur==='printer'){
        const idi=Q('[data-col="idprinter"]',D.fb),ni=Q('[data-col="nama"]',D.fb),ri=Q('[data-col="role"]',D.fb),ai=Q('[data-col="aktif"]',D.fb);
        if(idi)idi.value=e.id;if(ni)ni.value=e.name;if(ri&&!ri.value)ri.value=role()||'admin';if(ai)ai.value='ya';
      }else render();
    }catch(err){if(err?.name!=='NotFoundError')msg(err?.message||'Gagal hubungkan printer')}
  },
  'ble-use':async()=>{const r=K.db.printer?.[K.idx];if(!r)return;try{await PrinterBLE.pilih(cv(r,'printer','idprinter')||r[0]);go('list')}catch(err){msg(err?.message||'Gagal pilih printer')}},
  'ble-print':async()=>{if(!K.raw)return;try{const st=PrinterBLE.getState();if(!st.aktifId)await PrinterBLE.tambah();await PrinterBLE.cetak('\x1b@'+K.raw+'\r\n\r\n\r\n')}catch(err){if(err?.name!=='NotFoundError')msg(err?.message||'Gagal cetak')}},
  jpg:()=>{if(!K.raw)return;const ls=K.raw.split('\n'),c=document.createElement('canvas'),x=c.getContext('2d');x.font='13px monospace';c.width=Math.ceil(Math.max(280,...ls.map(l=>x.measureText(l).width)))+16;c.height=ls.length*18+16;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';x.font='13px monospace';x.textBaseline='top';ls.forEach((l,i)=>x.fillText(l,8,i*18+8));c.toBlob(b=>b&&dl(b,`pilkades_${Date.now()}.png`,'image/png'))},
  gps:()=>{const t=Q('[data-col="koordinat"]',D.fb);navigator.geolocation?.getCurrentPosition(p=>{if(t)t.value=`${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`},()=>msg('Gagal koordinat'),{enableHighAccuracy:1,timeout:5e3})},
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
      const idxs=matched();if(!idxs.length)return msg('Data kosong');
      if(!askConf('clear',`Hapus ${idxs.length} baris?`))return;
      idxs.map(i=>K.db[K.cur]?.[i]).filter(Boolean).forEach(r=>delRow(K.cur,r));
      K.conf=null;persist();render();
    }
  }
};

const _dbSig=d=>{if(!d)return'';let s='';for(const k in d){const r=d[k];let h=r?.length||0;if(r)for(let i=0;i<r.length;i++){const row=r[i];if(!row||typeof row!=='object'){h=(h*31+String(row).length)|0;continue}let v='';for(let j=0;j<row.length;j++)v+=String(row[j]??'')+'\x1f';h=(h*31+v.length+(v.charCodeAt(0)||0)+(v.charCodeAt(v.length>>1)||0)+(v.charCodeAt(v.length-1)||0))|0}s+=`${k}:${h}|`}return s};
const _appendOpts=(el,vals)=>{const fg=document.createDocumentFragment();for(const v of vals)fg.appendChild(mkEl('option',{value:v}));el.appendChild(fg)};
const _syncAc=inp=>{const pair=_ac.get(_k),len=inp.value.trim().length,mode=len===0?1:len>=3?2:0;if(!pair||_full===mode)return;if(mode===0)(_dl.textContent='',_full=0);else if(mode===1)(_dl.textContent='',_appendOpts(_dl,pair[0]),_full=1);else if(_full===1&&pair[1].length)(_appendOpts(_dl,pair[1]),_full=2);else(_dl.textContent='',_appendOpts(_dl,[...pair[0],...pair[1]]),_full=2)};

if(!globalThis._acBound){
  globalThis._acBound=1;
  addEventListener('focusin',({target:inp})=>{
    if(inp?.tagName!=='INPUT')return;
    const col=inp.dataset.col||inp.name,src=inp.dataset.ac?.trim()||'',sh=K?.cur||'',isNum=inp.type==='number',key=`${isNum?'n:':''}${src?`s:${src}`:`c:${sh}:${col}`}`;
    if(!D.fb.contains(inp)||!K?.db||(!src&&(K?.idx===null||!K?.u||regMode))||inp.readOnly||inp.disabled||!/^(|text|search|tel|url|email|number)$/.test(inp.type)||(!col&&!src)||(!src&&(!sh||PIC_RE.test(col))))return inp.removeAttribute('list');
    const sig=_dbSig(K.db);if(_sig!==sig)(_sig=sig,clearAcCache());
    _dl||=document.body.appendChild(mkEl('datalist',{id:'_ac'}));
    if(inp.getAttribute('list')!=='_ac')inp.setAttribute('list','_ac');
    if(!_ac.has(key)){
      const freq=new Map(),dbKeys=Object.keys(K.db),p=src.indexOf(':'),a=p<0?'':src.slice(0,p),r=(p<0?src:src.slice(p+1))||'0',idx0=src?-1:ci(sh,col),tSh=idx0>=0?(resolveRef(col)||sh):sh,tCol=src?(/^\d+$/.test(r)?+r:r):(idx0>=0&&tSh===sh?idx0:col);
      if(col==='jk')for(const v of['L','P'])freq.set(v.toLowerCase(),[v,999]);
      else if(col==='disabilitas')for(const v of['Tidak','Fisik','Netra','Rungu','Mental','Lansia'])freq.set(v.toLowerCase(),[v,999]);
      else if(col==='aktif')for(const v of['ya','tidak'])freq.set(v,[v,999]);
      else if(col==='mode')for(const v of['light','dark'])freq.set(v,[v,999]);
      for(const sSh of(src?(!a||a==='*'?dbKeys:[a]):[tSh])){
        const realSh=K.db[sSh]?sSh:dbKeys.find(k=>k.toLowerCase()===sSh.toLowerCase()),rows=realSh&&K.db[realSh],idx=realSh?(typeof tCol==='number'?tCol:ci(realSh,tCol)):-1;
        if(rows?.length&&idx>=0)for(const row of rows){
          const s=String(row?.[idx]??'').trim();
          if(s&&(!isNum||Number.isFinite(+s))){const low=s.toLowerCase(),h=freq.get(low);h?h[1]++:freq.set(low,[s,1])}
        }
      }
      const vals=[...freq.values()].sort((a,b)=>(b[1]-a[1])||(a[0]>b[0])||-1).map(([v])=>v);
      _ac.set(key,[vals.slice(0,7),vals.slice(7)]);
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
  addEventListener('resize',()=>fitBtns());
}

(() => {
  if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js?v=v6').catch(()=>{});
  try{const st=JSON.parse(L.sp_thema||'null');st?paintThema(st):paintThema({void:1,mode:L.theme==='dark'?'dark':'light'})}catch{paintThema({void:1,mode:'light'})}
  try{const d=JSON.parse(L.sp_st||'null');if(d){if(d.cur&&SHS.includes(d.cur))K.cur=d.cur;if(d.u)K.u=L.u=d.u;if(d.df)Object.assign(K.df,d.df);K.grid=d.grid?1:0}}catch{}
  document.querySelectorAll('button').forEach(b=>_btnRo.observe(b));
  _btnMo.observe(document.body,{childList:true,subtree:true});
  initDB(()=>K.u&&role()==='pemilih'?masukBilik(K.u):render());
})();