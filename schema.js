'use strict';

export const API={d1:'https://pilkades.aizaciruji0.workers.dev',gas:'https://script.google.com/macros/s/AKfycbwMgNHMVHV69CBnSh68cmjUiw7gKplrfbP0EBz0QbbLAgB6n2WeBi1Lrw_Q-D5MTd7SfA/exec',dukcapil:''};
export const DESA={nama:'PANITIA PILKADES CILILITAN',kec:'Kec. Picung, Kab. Pandeglang, Prov. Banten',ketua:'H. Ahmad Fauzi, S.Pd',footer:'Sah & Rahasia - Dokumen Resmi Panitia'};

export const DB_DEF={
  calon:['idcalon,nourut,nama,panggilan,nik,pendidikan,pekerjaan,visi_misi,foto,status','nourut,nama,pendidikan,status','','','nourut:number,nik:number,visi_misi:textarea'],
  users:['user,password,role,nik,kk,nama,jk,tgl_lahir,dusun,rt_rw,tps,disabilitas,status_pilih,jam_hadir,petugas,foto_verif','nama,nik,role,tps,status_pilih','','role:roles:role,jk:users:jk,dusun:tps:dusun,rt_rw:users:rt_rw,tps:tps:kode_tps,disabilitas:users:disabilitas','password:password,nik:number,kk:number,tgl_lahir:date'],
  suara:['idsuara,tps,dusun,idcalon,nourut,namacalon,jenis,waktu,petugas,hash','tps,nourut,namacalon,jenis,waktu','','tps:tps:kode_tps,dusun:tps:dusun,idcalon:calon:idcalon','nourut:number'],
  rekap_tps:['idrekap,tps,dusun,dpt_hadir,suara_sah,suara_tidak_sah,total_surat,sisa_surat,saksi_ok,lokasi,foto_c1,status,waktu','tps,dusun,suara_sah,suara_tidak_sah,status','','tps:tps:kode_tps,dusun:tps:dusun','dpt_hadir:number,suara_sah:number,suara_tidak_sah:number,total_surat:number,sisa_surat:number'],
  tps:['idtps,kode_tps,dusun,lokasi_tps,ketua_kpps,hp_kpps,target_dpt,koordinat,status','kode_tps,dusun,ketua_kpps,target_dpt,status','','','hp_kpps:tel,target_dpt:number'],
  saksi:['idsaksi,nama,nik,hp,idcalon,tps,mandat_no,hadir,foto','nama,idcalon,tps,hadir','','idcalon:calon:idcalon,tps:tps:kode_tps','nik:number,hp:tel'],
  logistik:['idlogistik,nama_barang,tps,jumlah_kirim,jumlah_kembali,kondisi,penerima,waktu,foto','nama_barang,tps,jumlah_kirim,kondisi','','tps:tps:kode_tps','jumlah_kirim:number,jumlah_kembali:number'],
  pengaduan:['idpengaduan,tanggal,pelapor,hp,tps,kategori,kronologi,bukti_foto,status,tindak_lanjut','tanggal,tps,kategori,status','','tps:tps:kode_tps','tanggal:date,hp:tel,kronologi:textarea,tindak_lanjut:textarea'],
  anggaran:['idanggaran,tanggal,pos_anggaran,masuk,keluar,uraian,pj,foto_kwitansi','tanggal,pos_anggaran,masuk,keluar','','','tanggal:date,masuk:number,keluar:number,uraian:textarea'],
  jadwal:['idjadwal,tahapan,tgl_mulai,tgl_selesai,pj,status,keterangan','tahapan,tgl_mulai,tgl_selesai,status','','','tgl_mulai:date,tgl_selesai:date,keterangan:textarea'],
  roles:['role,hide,validasi','role,hide,validasi','','','hide:textarea,validasi:textarea'],
  desa:['id,nama,kec,periode,ketua,footer','nama,kec,ketua','','',''],
  skema:['sheet,kolom,visual,form,datalist,type','sheet,visual,kolom','','','kolom:textarea,visual:textarea,form:textarea,datalist:textarea,type:textarea']
};

export const L=localStorage;
export const $=id=>document.getElementById(id);
export const Q=(s,p=document)=>p.querySelector(s);
export const D={h:$('h'),q:$('q'),msg:$('msg'),tl:$('tools'),sb:$('sb'),sv:$('sv'),fc:$('fc'),fi:$('fi'),sh:$('sh-sel'),st:$('st-sel'),act:$('act-sel'),fb:$('box-form'),db:$('box-dash'),bb:$('bb'),ls:$('list'),ft:$('ft'),bnft:$('bn-ft'),tp:$('tape'),bn:$('box-nota')};
export const QA=(s,p=D.fb)=>[...p.querySelectorAll(s)];
export const K={u:L.u||'',cur:'users',v:'dash',idx:null,page:1,sort:0,dir:1,grid:0,conf:null,raw:'',slice:'',bilikIdx:null,pickBilik:0,df:{tps:'',dusun:''},db:{}};

export let SHS=Object.keys(DB_DEF),COLS={},VIS={},FORMS={},DLS={},TYPES={},CASCADE={};
let seq=0,prevCols={};

export const S=(v,l)=>{const s=String(v??'').trim();return l?s.toLowerCase():s};
export const N=v=>{const n=parseFloat(String(v??'').replace(/[^\d.-]/g,''));return isFinite(n)&&n>0?n:0};
export const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
export const IMG_RE=/^(https?:\/\/|data:(image|application|text)\/[a-zA-Z0-9.\-_+]+;base64,)/i;
export const PIC_RE=/foto|bukti/i;
export const dl=(c,f,m='text/plain;charset=utf-8')=>{const u=URL.createObjectURL(new Blob([c],{type:m})),a=Object.assign(document.createElement('a'),{href:u,download:f});document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u)},300)};
export const ci=(s,k)=>(COLS[s]||[]).indexOf(k);
export const cv=(r,s,k)=>{const i=ci(s,k);return r&&i>-1&&r[i]!==undefined?String(r[i]):''};
export const gid=(p=K.cur.slice(0,2).toUpperCase()+'-')=>p+Date.now().toString(36).slice(-4).toUpperCase()+(++seq).toString(36).padStart(2,'0').slice(-2).toUpperCase()+Math.random().toString(36).slice(2,4).toUpperCase();
export const nextSeq=()=>++seq;
export const fmt=n=>N(n).toLocaleString('id-ID');
export const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
export const now=()=>new Date().toTimeString().slice(0,8);
export const desa=()=>{const r=K.db.desa?.[0]||[];return Object.fromEntries(['nama','kec','ketua','footer'].map(k=>[k,cv(r,'desa',k)||DESA[k]]))};

export const parsePairs=str=>{const m={};String(str||'').split(',').forEach(x=>{const p=x.indexOf(':');if(p>0)m[x.slice(0,p).trim()]=x.slice(p+1).trim()});return m};
export const seedSkemaRows=()=>Object.entries(DB_DEF).map(([sh,[kolom,visual,form,datalist,type]])=>[sh,kolom,visual,form,datalist,type]);

export const applySchema=()=>{
  const defs={},skRows=K.db.skema||[];
  if(!skRows.length)Object.assign(defs,DB_DEF);
  else{
    skRows.forEach(r=>{
      const t=String(r?.[0]??'').trim().toLowerCase();if(!/^[a-z0-9_]+$/.test(t))return;
      const is6=r.length>=4||String(r?.[1]??'').includes(',')&&String(r?.[1]??'').split(',').length>=String(r?.[2]??'').split(',').length;
      const c=String(is6?(r?.[1]??''):(r?.[2]??'')).trim();if(!c)return;
      const v=String(is6?(r?.[2]??''):(r?.[1]??'')).trim()||c.split(',').slice(0,4).join(',');
      const f=is6?String(r?.[3]??'').trim():'';
      const dlv=is6?String(r?.[4]??'').trim():(DB_DEF[t]?.[3]||'');
      const tp=is6?String(r?.[5]??'').trim():(DB_DEF[t]?.[4]||'');
      defs[t]=[c,v,f,dlv,tp];
    });
    for(const[t,cfg]of Object.entries(DB_DEF))if(!defs[t])defs[t]=cfg;
  }
  const oldCols={...prevCols};
  SHS=Object.keys(defs);COLS={};VIS={};FORMS={};DLS={};TYPES={};
  SHS.forEach(s=>{
    const[c,v,f,dlv,tp]=defs[s];
    const nextC=c.split(',').map(x=>x.trim()).filter(Boolean);
    const oldC=oldCols[s];
    if(oldC&&oldC.length&&K.db[s]?.length&&(oldC.length!==nextC.length||oldC.some((x,i)=>x!==nextC[i]))){
      const idxMap=new Map(oldC.map((col,i)=>[col.toLowerCase(),i]));
      K.db[s]=K.db[s].map(r=>nextC.map((col,i)=>{const j=idxMap.get(col.toLowerCase());return j!==undefined?(r[j]??''):(i<r.length&&!oldC[i]?r[i]:'')}));
    }
    COLS[s]=nextC;
    prevCols[s]=nextC.slice();
    VIS[s]=v.split(',').map(x=>x.trim()).filter(Boolean);
    FORMS[s]=f?f.split(',').map(x=>x.trim()).filter(Boolean):[];
    DLS[s]=parsePairs(dlv);
    TYPES[s]=parsePairs(tp);
    K.db[s]=K.db[s]||[];
  });
  for(const k of Object.keys(K.db))if(!SHS.includes(k))delete K.db[k];
  CASCADE=Object.fromEntries(['tps','calon'].map(p=>[p,SHS.filter(s=>s!==p&&s!=='users'&&s!=='suara').flatMap(s=>COLS[s].map((c,i)=>((p==='tps'&&c==='tps')||(p==='calon'&&c==='idcalon'))?[s,i]:null)).filter(Boolean)]));
  if(D.sh)D.sh.dataset.s='';if(D.st)D.st.dataset.c='';
};

applySchema();