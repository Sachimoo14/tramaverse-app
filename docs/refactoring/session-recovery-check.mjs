import assert from 'node:assert/strict'
import {installSessionRecovery} from '../../frontend/src/utils/sessionRecovery.js'
globalThis.location={origin:'http://localhost:8000'}
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}})
const token='new-token',user='fixture@example.com',url=location.origin+'/api/method/save'
async function scenario({error='CSRFTokenError',identity=user,retryStatus=200}={}){
 const seen=[]
 globalThis.window={fetch:async input=>{const request=input instanceof Request?input:new Request(input);seen.push(request);if(request.method==='GET')return json({message:{user:identity,csrf_token:token}});return seen.filter(r=>r.method==='POST').length===1?json({exc_type:error},400):json({saved:retryStatus===200},retryStatus)}}
 installSessionRecovery(()=>user)
 const response=await window.fetch(url,{method:'POST',headers:{'X-Frappe-CSRF-Token':'old-token'},body:JSON.stringify({lesson:'original-lesson'})})
 return {seen,response}
}
let run=await scenario();assert.equal(run.response.status,200);assert.equal(run.seen.length,3);assert.equal(run.seen[2].headers.get('X-Frappe-CSRF-Token'),token);assert.equal(await run.seen[2].clone().text(),JSON.stringify({lesson:'original-lesson'}))
run=await scenario({error:'ValidationError'});assert.equal(run.response.status,400);assert.equal(run.seen.length,1)
run=await scenario({identity:'different@example.com'});assert.equal(run.response.status,400);assert.equal(run.seen.length,2)
run=await scenario({retryStatus:400});assert.equal(run.response.status,400);assert.equal(run.seen.length,3)
console.log('PASS: identical request retried once after CSRF refresh; business errors and account changes never replay writes.')
