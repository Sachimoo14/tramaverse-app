/* Same-origin Frappe adapter. The server enforces roles on every read/write. */
(()=>{
  if(new URLSearchParams(location.search).get('cmsPreview')==='1'){
    const originalFetch=window.fetch.bind(window);
    window.fetch=(input,init={})=>{const request=new Request(input,init);if(new URL(request.url).origin===location.origin&&request.url.includes('/api/')){const headers=new Headers(request.headers);headers.set('X-Tramaverse-Preview','1');return originalFetch(new Request(request,{headers}))}return originalFetch(request)};
  }
  let state,token='',initial,refreshing;
  const listeners=new Set(),copy=value=>value==null?value:JSON.parse(JSON.stringify(value));
  function errorMessage(data){try{const msgs=JSON.parse(data._server_messages||'[]');if(msgs.length){const msg=JSON.parse(msgs[0]).message;const el=document.createElement('div');el.innerHTML=msg;return el.textContent}}catch{}return data.message||'Permintaan gagal. Periksa koneksi dan izin akun.'}
  async function request(method,args,namespace='admin_panel'){const response=await fetch('/api/method/lms.lms.'+namespace+'.'+method,{method:args?'POST':'GET',credentials:'same-origin',headers:{...(args?{'Content-Type':'application/json'}:{}),...(token?{'X-Frappe-CSRF-Token':token}:{})},...(args?{body:JSON.stringify(args)}:{})});const data=await response.json();if(!response.ok||data.exc_type)throw Object.assign(new Error(errorMessage(data)),{code:response.status===403?'not_granted':'server_error'});return data.message}
  async function refresh(){if(refreshing)return refreshing;refreshing=request('snapshot?section='+encodeURIComponent(location.hash.slice(1)||'dashboard')).then(data=>{state=data;token=data.csrf;for(const fn of listeners)fn()}).finally(()=>{refreshing=null});return refreshing}
  function ready(){return initial||(initial=refresh())}
  const documents=col=>state?.collections?.[col]||[];
  function value(path){const i=path.indexOf('/');return documents(path.slice(0,i)).find(d=>d.id===path.slice(i+1))}
  function snap(path){const data=value(path);return {id:path.slice(path.indexOf('/')+1),exists:!!data,data:()=>copy(data)}}
  const db={
    doc(path){return {async set(data){await ready();const result=await request('write_record',{path,data,mode:'set',expected:data._panel_version||state.versions[path]||''});state.versions[path]=result.modified;await refresh();return result.data},async update(data){await ready();const result=await request('write_record',{path,data,mode:'update',expected:state.versions[path]||''});state.versions[path]=result.modified;await refresh();return result.data},async delete(){await ready();await request('write_record',{path,data:{},mode:'delete',expected:state.versions[path]||''});await refresh()},async get(){await ready();return snap(path)},onSnapshot(fn,onError){let active=true;const cb=()=>{if(active)fn(snap(path))};listeners.add(cb);ready().then(cb).catch(e=>onError?.(e));return()=>{active=false;listeners.delete(cb)}}}},
    collection(col){return {onSnapshot(fn,onError){let active=true;const cb=()=>{if(active)fn({docs:documents(col).map(d=>({id:d.id,data:()=>copy(d)})),metadata:{fromCache:false}})};listeners.add(cb);ready().then(cb).catch(e=>onError?.(e));return()=>{active=false;listeners.delete(cb)}}}}
  };
  const user={async id(){await ready();return state.user.id},async canEdit(){await ready();return state.user.canEdit},async me(){await ready();return state.user},async profiles(ids){await ready();return Object.fromEntries(ids.map(id=>[id,state.profiles[id]||{name:id}]))}};
  const assets={async upload(file,options={}){await ready();const form=new FormData();form.append('file',file);form.append('context',options.context||'');form.append('course',options.course||'');const response=await fetch('/api/method/lms.lms.admin_panel.upload_asset',{method:'POST',credentials:'same-origin',headers:{'X-Frappe-CSRF-Token':token},body:form});const data=await response.json();if(!response.ok||data.exc_type)throw new Error(errorMessage(data));return data.message}};
  window.tramaverse={async access(method,args){await ready();return request(method,args,'access')},async roadmap(method,args){await ready();return request(method,args,'roadmap')},async management(method,args){await ready();return request(method,args,'admin_management')},async content(method,args){await ready();return request(method,args,'admin_content')},async use(name){await ready();return {db,user,assets,downloads:null}[name]}};
  setInterval(()=>{if(state&&!document.hidden)refresh().catch(()=>{})},30000);
  addEventListener('DOMContentLoaded',()=>{const foot=document.getElementById('railFoot');if(foot){const link=document.createElement('a');link.textContent='← Kembali ke website LMS';link.href='/lms/courses?catalog=1&preview=1';link.target='_top';link.style.cssText='display:block;margin-top:12px;font-weight:600';foot.after(link)}});
})();
