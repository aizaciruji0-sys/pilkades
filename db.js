'use strict';

const PrinterBLE=(()=>{
  const UUIDS=['000018f0-0000-1000-8000-00805f9b34fb','49535343-fe7d-4ae5-8fa9-9fafd205e455','e7810a71-73ae-499d-8c15-faa9aef0c3f2'],KEY_LIST='saved_printers',KEY_LAST='last_selected_printer',state=new Map();
  let aktifId=L.getItem(KEY_LAST)||'',isPrinting=false,switchSeq=0,initSeq=0,onChange=()=>{};

  const getState=()=>({aktifId,isPrinting,printers:[...state.values()].map(({id,name,device,char})=>({id,name,hasSession:Boolean(device),connected:Boolean(device?.gatt?.connected&&char)}))});
  const emit=(status,error=null)=>onChange({status,error,...getState()});
  const getStored=()=>{
    const tbl=(K.db.printer||[]).map(r=>({id:cv(r,'printer','idprinter')||r[0],name:cv(r,'printer','nama'),aktif:S(cv(r,'printer','aktif'),1)==='ya'})).filter(x=>x.id);
    if(tbl.length)return tbl;
    try{const d=JSON.parse(L.getItem(KEY_LIST)||'[]');return Array.isArray(d)?d:[]}catch{return[]}
  };
  const syncTable=(activeOnly=0)=>{
    if(!COLS.printer)return;
    K.db.printer=K.db.printer||[];
    if(activeOnly){
      K.db.printer.forEach(r=>{const did=cv(r,'printer','idprinter')||r[0],ia=ci('printer','aktif');if(ia!==-1){const nv=did===aktifId?'ya':'tidak';if(r[ia]!==nv){r[ia]=nv;save(r,'printer',1)}}});
      return persist();
    }
    const curRole=role()||'admin',existing=new Map(K.db.printer.map(r=>[cv(r,'printer','idprinter')||r[0],r]));
    state.forEach(({id,name})=>{
      const actStr=id===aktifId?'ya':'tidak',old=existing.get(id);
      if(old){
        const iname=ci('printer','nama'),iact=ci('printer','aktif'),irole=ci('printer','role');let ch=0;
        if(iname!==-1&&name&&old[iname]!==name){old[iname]=name;ch=1}
        if(iact!==-1&&old[iact]!==actStr){old[iact]=actStr;ch=1}
        if(irole!==-1&&!old[irole]){old[irole]=curRole;ch=1}
        if(ch)save(old,'printer',1);
      }else{
        const row=COLS.printer.map(c=>c==='idprinter'?id:c==='nama'?name:c==='role'?curRole:c==='aktif'?actStr:'');
        K.db.printer.push(row);save(row,'printer',2);
      }
    });
    persist();
  };
  const saveStored=()=>{L.setItem(KEY_LIST,JSON.stringify([...state.values()].map(({id,name})=>({id,name}))));syncTable(0)};
  const setAktif=(id,persistTbl=1)=>{aktifId=id||'';aktifId?L.setItem(KEY_LAST,aktifId):L.removeItem(KEY_LAST);if(persistTbl)syncTable(1)};
  const upsert=(id,name,device=null)=>{
    const e=state.get(id)||{id,name:name||`Printer (${String(id).slice(0,6)})`,device:null,char:null,connecting:null,watchAc:null,devAc:null};
    if(name)e.name=name;
    if(device&&e.device!==device){
      e.devAc?.abort();e.device=device;e.char=e.connecting=null;
      const ac=(e.devAc=new AbortController());
      device.addEventListener('gattserverdisconnected',()=>{if(e.device!==device)return;e.char=e.connecting=null;if(e.id===aktifId&&state.has(id))emit(`Koneksi ${e.name} terputus.`)},{signal:ac.signal});
    }
    state.set(id,e);return e;
  };
  async function hubungkanGATT(e){
    if(!e?.device)throw new Error('Sesi perangkat belum aktif.');
    if(e.device.gatt.connected&&e.char)return e.char;
    if(e.connecting)return e.connecting;
    const dev=e.device;
    const task=(async()=>{
      try{
        const srv=await dev.gatt.connect();
        if(!state.has(e.id)||e.device!==dev)throw new Error('Perangkat dibatalkan.');
        for(const svc of await srv.getPrimaryServices()){const c=(await svc.getCharacteristics()).find(x=>x.properties.writeWithoutResponse||x.properties.write);if(c)return(e.char=c)}
        throw new Error('Karakteristik tulis printer tidak ditemukan.');
      }finally{if(e.connecting===task)e.connecting=null}
    })();
    return(e.connecting=task);
  }
  const abortWatchers=()=>state.forEach(e=>{e.watchAc?.abort();e.watchAc=null});
  async function pantauDanSambungkan(e){
    if(!e.device)return;
    e.watchAc?.abort();const ac=(e.watchAc=new AbortController());
    const connect=async()=>{if(!state.has(e.id)||ac.signal.aborted)return;if(e.id===aktifId)emit(`Menghubungkan ke ${e.name}...`);await hubungkanGATT(e);if(e.id===aktifId&&state.has(e.id)&&!ac.signal.aborted)emit(`Terhubung ke ${e.name}.`)};
    if(typeof e.device.watchAdvertisements==='function'){
      e.device.addEventListener('advertisementreceived',()=>{ac.abort();e.watchAc=null;connect().catch(()=>{})},{once:true,signal:ac.signal});
      try{await e.device.watchAdvertisements({signal:ac.signal});if(e.id===aktifId)emit(`Menunggu sinyal ${e.name}...`);return}catch(err){if(err.name==='AbortError'||ac.signal.aborted)return}
    }
    try{await connect()}catch{if(e.id===aktifId&&state.has(e.id)&&!ac.signal.aborted)emit(`${e.name} belum merespons.`)}
  }
  async function init(listener){
    const seq=++initSeq;if(typeof listener==='function')onChange=listener;
    abortWatchers();
    const stored=getStored(),validIds=new Set(stored.map(p=>p.id));
    [...state.keys()].forEach(id=>{if(!validIds.has(id)){const e=state.get(id);e?.watchAc?.abort();e?.devAc?.abort();state.delete(id)}});
    stored.forEach(p=>p?.id&&upsert(p.id,p.name));
    const dbAktif=stored.find(p=>p.aktif)?.id;if(dbAktif)setAktif(dbAktif,0);
    if(!navigator.bluetooth)return emit('Browser tidak mendukung Web Bluetooth.',new Error('UNSUPPORTED'));
    if(typeof navigator.bluetooth.getDevices==='function'){
      try{
        const devs=await navigator.bluetooth.getDevices();if(seq!==initSeq)return;
        const ids=new Set(devs.map(d=>d.id));
        state.forEach(e=>{if(!ids.has(e.id)){e.devAc?.abort();e.device=e.char=e.connecting=null}});
        devs.forEach(d=>upsert(d.id,d.name,d));if(devs.length)saveStored();
      }catch(err){if(seq!==initSeq)return;emit('Gagal membaca perangkat tersimpan.',err)}
    }
    if(!aktifId&&state.size)setAktif(state.keys().next().value,0);
    if(!state.has(aktifId))setAktif('',0);
    if(!state.size)return emit('Belum ada printer tersimpan.');
    state.forEach(e=>e.device&&pantauDanSambungkan(e));
    const aktif=state.get(aktifId);
    emit(aktif&&!aktif.device?`"${aktif.name}" butuh aktivasi ulang.`:'Siap.');
  }
  async function tambah(){
    if(!navigator.bluetooth)throw new Error('Web Bluetooth tidak tersedia.');
    emit('Mencari perangkat Bluetooth...');
    const dev=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:UUIDS});
    const e=upsert(dev.id,dev.name,dev);e.watchAc?.abort();e.watchAc=null;
    setAktif(dev.id,0);saveStored();emit(`Menghubungkan ke ${e.name}...`);
    await hubungkanGATT(e);
    if(aktifId===dev.id&&state.has(dev.id))emit(`Terhubung dengan ${e.name}.`);
    return e;
  }
  async function pilih(id){
    const seq=++switchSeq;setAktif(id,1);const e=state.get(aktifId);
    if(!e){emit('Tidak ada printer dipilih.');return null}
    if(!e.device){emit(`"${e.name}" butuh aktivasi ulang.`);return e}
    emit(`Menghubungkan ke ${e.name}...`);await hubungkanGATT(e);
    if(seq===switchSeq&&aktifId===e.id)emit(`Aktif: ${e.name}`);return e;
  }
  function hapus(id=aktifId){
    if(!id)return false;++switchSeq;const e=state.get(id);
    if(e){e.watchAc?.abort();e.devAc?.abort();if(e.device?.gatt?.connected)e.device.gatt.disconnect();state.delete(id)}
    L.setItem(KEY_LIST,JSON.stringify([...state.values()].map(({id:i,name})=>({id:i,name}))));
    if(id===aktifId)setAktif('',1);emit('Printer dihapus.');return true;
  }
  async function cetak(payload,chunkSize=50){
    if(isPrinting)throw new Error('Proses cetak sedang berjalan.');
    const e=state.get(aktifId);if(!e)throw new Error('Pilih atau tambahkan printer dahulu.');
    const step=Math.max(1,Number(chunkSize)||50);isPrinting=true;emit(`Mencetak ke ${e.name}...`);
    try{
      const char=await hubungkanGATT(e),data=payload instanceof Uint8Array?payload:new TextEncoder().encode(String(payload??''));
      for(let i=0;i<data.length;i+=step){const chunk=data.slice(i,i+step);char.properties.writeWithoutResponse&&typeof char.writeValueWithoutResponse==='function'?await char.writeValueWithoutResponse(chunk):await char.writeValue(chunk)}
      emit(`Berhasil dicetak ke ${e.name}.`);
    }catch(err){emit('Gagal mencetak.',err);throw err}finally{isPrinting=false}
  }
  addEventListener('beforeunload',abortWatchers);
  return{init,tambah,pilih,hapus,cetak,getState,abortWatchers};
})();