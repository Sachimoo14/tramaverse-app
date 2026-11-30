/* Windows simulation helpers. No commands execute on the host or a real VM. */
(()=>{
 const isWindows=lab=>/windows/i.test(lab?.os||'');
 const home=lab=>'C:\\Users\\'+(lab.user||'student');
 function resolve(cwd,path,lab){
  let value=String(path||'').trim().replace(/^['"]|['"]$/g,'');
  value=value.replace(/\$env:USERPROFILE|%USERPROFILE%/gi,home(lab));
  if(!value||value==='~')return home(lab);
  value=value.replaceAll('/','\\');
  if(/^\\home\\[^\\]+(?:\\|$)/i.test(value))value=value.replace(/^\\home\\[^\\]+/i,home(lab));
  if(!/^[a-z]:/i.test(value))value=value.startsWith('\\')?'C:'+value:cwd+'\\'+value;
  const drive=value.slice(0,2).toUpperCase(),parts=[];
  for(const piece of value.slice(2).split('\\')){if(!piece||piece==='.')continue;if(piece==='..')parts.pop();else parts.push(piece)}
  return drive+'\\'+parts.join('\\');
 }
 function filesystem(lab){
  const files=new Map(),dirs=new Map([['c:\\','C:\\'],['c:\\users','C:\\Users'],[home(lab).toLowerCase(),home(lab)]]);
  for(const file of lab.files||[]){if(!file.path)continue;const path=resolve(home(lab),file.path,lab);files.set(path.toLowerCase(),{path,content:String(file.content||'')});const parts=path.split('\\');for(let i=1;i<parts.length;i++){const dir=parts.slice(0,i).join('\\')+(i===1?'\\':'');dirs.set(dir.toLowerCase(),dir)}}
  return{files,dirs};
 }
 function run(lab,state,line){
  const fs=filesystem(lab),segments=line.split('|').map(value=>value.trim());let output=null;
  try{
   for(const segment of segments){
    const args=segment.match(/"[^"]*"|'[^']*'|\S+/g)?.map(value=>value.replace(/^['"]|['"]$/g,''))||[];
    const cmd=(args.shift()||'').toLowerCase(),named=name=>{const index=args.findIndex(value=>value.toLowerCase()===name);return index>=0?args[index+1]:null};
    const positional=args.filter((value,index)=>!value.startsWith('-')&&!(index>0&&['-path','-literalpath','-pattern'].includes(args[index-1].toLowerCase())));
    const fileContent=path=>{const resolved=resolve(state.cwd,path,lab),file=fs.files.get(resolved.toLowerCase());if(!file)throw 'File tidak ditemukan: '+resolved;return file.content};
    switch(cmd){
     case'help':output='Simulasi Windows/PowerShell. Perintah: Get-Location (pwd), Set-Location (cd), Get-ChildItem (dir/ls), Get-Content (type/cat), Select-String, whoami, hostname, ver, Get-Date, Write-Output (echo), Get-History, Clear-Host (cls). Perintah skenario lain mengikuti output yang ditetapkan admin.';break;
     case'pwd':case'get-location':output=state.cwd;break;
     case'cd':case'set-location':{const target=resolve(state.cwd,named('-path')||named('-literalpath')||positional[0],lab);if(!fs.dirs.has(target.toLowerCase()))throw 'Folder tidak ditemukan: '+target;state.cwd=fs.dirs.get(target.toLowerCase());output='';break}
     case'dir':case'ls':case'get-childitem':{
      const target=resolve(state.cwd,named('-path')||named('-literalpath')||positional[0]||'.',lab),key=target.toLowerCase();
      if(fs.files.has(key)){output=fs.files.get(key).path;break}if(!fs.dirs.has(key))throw 'Folder tidak ditemukan: '+target;
      const prefix=key.endsWith('\\')?key:key+'\\',children=new Map();for(const record of [...fs.dirs.values(),...[...fs.files.values()].map(file=>file.path)]){if(!record.toLowerCase().startsWith(prefix))continue;const rest=record.slice(prefix.length);if(rest&&!rest.includes('\\'))children.set(rest.toLowerCase(),rest+(fs.dirs.has(record.toLowerCase())?'\\':''))}output=[...children.values()].sort().join('\n');break}
     case'type':case'cat':case'get-content':output=fileContent(named('-path')||named('-literalpath')||positional[0]);break;
     case'select-string':case'findstr':{const pattern=named('-pattern')||positional[0];if(!pattern)throw 'Isi pola pencarian.';const source=named('-path')||positional[1];const text=source?fileContent(source):output;if(text==null)throw 'Pilih file atau gunakan pipe dari Get-Content.';output=text.split('\n').filter(value=>value.toLowerCase().includes(pattern.toLowerCase())).join('\n');break}
     case'whoami':output=(lab.hostname||'lab')+'\\'+(lab.user||'student');break;
     case'hostname':output=lab.hostname||'lab';break;
     case'ver':case'systeminfo':output=(lab.os||'Windows')+' (simulasi)\nHost: '+(lab.hostname||'lab');break;
     case'get-date':case'date':output=new Date().toString();break;
     case'echo':case'write-output':output=args.join(' ');break;
     case'get-history':case'history':output=(state.hist||[]).map((value,index)=>(index+1)+'  '+value).join('\n');break;
     case'cls':case'clear':case'clear-host':state.lines=[];return[{clear:true}];
     default:throw 'Perintah belum tersedia dalam simulasi Windows: '+cmd+'. Ketik help atau tambahkan output skenario di editor lab.';
    }
   }
   return output?String(output).split('\n').map(t=>({t})):[];
  }catch(error){return[{t:String(error.message||error),c:'err'}]}
 }
 window.TramaLabPlatforms={isWindows,home,resolve,run};
})();
