import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {binding,destination,parseModels,responseText,validateCustom,providerNames} from '../extension/providers.js'
import {review} from '../extension/review.js'

const manifest=JSON.parse(readFileSync('extension/manifest.json'))
let credential,settings,listener,access=true,calls=[],next
const getURL=path=>'chrome-extension://test/'+path
const session={
  get:async()=>({credential}),
  set:async v=>{credential=v.credential},
  remove:async()=>{credential=undefined}
}
globalThis.chrome={
  runtime:{id:'test',getManifest:()=>manifest,getURL,onMessage:{addListener:f=>listener=f}},
  storage:{session,local:{get:async()=>({settings}),set:async v=>{settings=v.settings}}},
  permissions:{contains:async p=>access && p.origins[0]===destination(settings).origin,request:async()=>access}
}
globalThis.fetch=async (url,init)=>{
  calls.push({url,...init})
  if (next instanceof Error) throw next
  return next instanceof Response ? next : Response.json(next)
}
const {validate,defaults}=await import('../extension/settings.js')
await import('../extension/worker.js')
const send=(msg,options=false)=>new Promise(resolve=>{
  const path=options?manifest.options_page:manifest.action.default_popup
  assert.equal(listener(msg,{id:'test',url:getURL(path)},resolve),true)
})
const list=()=>send({action:'models',binding:binding(settings)},true)
const confirmed=req=>({action:'send',request:req,confirmed:JSON.stringify(review(settings,req),null,2)})
const custom={base:'https://gateway.example.org/v1',protocol:'openai',list:'/available',field:'name'}
for (const host of ['localhost','a.local','host','router.lan','127.0.0.1','10.0.0.1','172.16.0.1','192.168.0.1',
  '169.254.169.254','127.1','0x7f000001','2130706433','[::1]','[fd01::1]','foo.internal','x..org','bad-.com',
  'foo.localhost','host:pass@api.example.org','gateway.example.org:8080','127.0.0.1.nip.io']) {
  assert.throws(()=>validateCustom({...custom,base:'https://'+host}),host)
}
for (const bad of [{base:'http://gateway.example.org'},{base:custom.base+'#'},{base:custom.base+'?key=abc'},
  {base:custom.base+'/../admin'},{list:'//other.example.org'},{list:'https://different.example.org/list'},
  {list:'invalid'},{protocol:'javascript'},{field:'__proto__'},{headers:{foo:'bar'}}])
  assert.throws(()=>validateCustom({...custom,...bad}))
assert.throws(()=>validate({...defaults,provider:'Custom'}))
assert.throws(()=>validate({...defaults,model:'../leak'}))
assert.throws(()=>validate({...defaults,custom}))
assert.throws(()=>parseModels(destination(defaults),{}))
assert.deepEqual(parseModels(destination(defaults),{data:[]}),[])
assert.equal(responseText('gemini',{candidates:[{content:{parts:[{thought:true,text:'hidden'},{text:'answer'}]}}]}),'answer')
const urls = {
  OpenAI:'https://api.openai.com/v1',Groq:'https://api.groq.com/openai/v1',
  DeepSeek:'https://api.deepseek.com',Anthropic:'https://api.anthropic.com/v1',
  Gemini:'https://generativelanguage.googleapis.com/v1beta',Custom:custom.base
}
assert.deepEqual(Object.keys(urls).sort(),[...providerNames].sort())
for (const [provider,protocol] of [...providerNames.map(name=>[name,'openai']),['Custom','anthropic']]) {
  const config={...defaults,provider,model:'fixture'}
  if (provider==='Custom') config.custom={...custom,protocol}
  settings=validate(config)
  const key=crypto.randomUUID()
  credential={provider,key,binding:binding(settings)}
  const gemini=provider==='Gemini'
  const claude=provider==='Anthropic'||config.custom?.protocol==='anthropic'
  const id=config.custom?.field ?? 'id'
  next=gemini?{models:[
    {name:'models/fixture',supportedGenerationMethods:['generateContent']},
    {name:'models/ignored',supportedGenerationMethods:['embedContent']}]}:
    {data:[{[id]:'fixture'},{[id]:'fixture'},{[id]:'bad id'},{[id]:key}]}
  assert.deepEqual((await list()).models,['fixture'])
  const get=calls.at(-1)
  assert.equal(get.method,'GET')
  assert.equal(get.body,undefined)
  assert.equal(get.url,provider==='Custom'?'https://gateway.example.org/available':urls[provider]+'/models')
  const req={action:'summary',provider,model:'fixture',question:'',findings:[{name:'Vue',versions:[]}]}
  const packet=confirmed(req)
  next=gemini?{candidates:[{content:{parts:[{text:'Draft'}]}}]}:claude?
    {content:[{type:'text',text:'Draft'}]}:{choices:[{message:{content:'Draft'}}]}
  assert.equal((await send(packet)).note,'Draft')
  const post=calls.at(-1)
  for (const attempt of [get,post]) {
    assert.equal(attempt.redirect,'error')
    assert.equal(attempt.credentials,'omit')
    assert.ok(!attempt.url.includes(key))
    assert.equal(attempt.headers[gemini?'x-goog-api-key':claude?'x-api-key':'Authorization'],
      gemini||claude?key:'Bearer '+key)
    if (claude) assert.equal(attempt.headers['anthropic-version'],'2023-06-01')
  }
  assert.equal(post.url,urls[provider]+(gemini?'/models/fixture:generateContent':claude?'/messages':'/chat/completions'))
  const body=JSON.parse(post.body)
  assert.deepEqual({url:post.url,body},JSON.parse(packet.confirmed))
  assert.ok(!post.body.includes(key))
  assert.match(gemini?body.contents[0].parts[0].text:body.messages.at(-1).content,/Vue/)
  if (claude) assert.ok(body.max_tokens && body.system)
  if (gemini) assert.ok(body.systemInstruction)
  assert.ok((await send({...packet,confirmed:'changed'})).error)
  assert.equal(calls.at(-1),post)
}
const n=calls.length
assert.match((await send({action:'models',binding:'stale'},true)).error,/changed/)
settings=validate({...settings,custom:{...custom,base:'https://changed.example.org/v1'}})
assert.ok((await list()).error)
assert.equal(calls.length,n)
settings=defaults
credential={provider:defaults.provider,key:crypto.randomUUID(),binding:binding(defaults)}
access=false
assert.match((await list()).error,/permission/i)
assert.equal(calls.length,n)
access=true
for (const status of [401,403,429,503]) {
  next=Response.json({error:credential.key},{status})
  const reply=await list()
  assert.ok(reply.error.includes(String(status)) && !reply.error.includes(credential.key))
}
next=new DOMException('','TimeoutError')
assert.match((await list()).error,/timed out/)
next={}
assert.match((await list()).error,/invalid/)
const company={action:'card',provider:defaults.provider,model:defaults.model,fields:[{kind:'Name',value:'Fixture'}]}
next={choices:[{message:{content:'{"fields":[1]}'}}]}
assert.match((await send(confirmed(company))).note,/Fixture/)
next={choices:[{message:{content:'fabricated contact'}}]}
assert.match((await send(confirmed(company))).error,/invalid/)

// Exercise settings handlers with a tiny offline view.
const controls=new Map()
function element(id) {
  if (!controls.has(id)) controls.set(id,{value:'',add(){},replaceChildren(){},append(){}})
  return controls.get(id)
}
globalThis.document={getElementById:element}
globalThis.Option=class {}
chrome.runtime.sendMessage=message=>send(message,true)
await import('../extension/options.js')
const submit=()=>element('settings').onsubmit({preventDefault(){},submitter:element('saveSettings')})
const key=crypto.randomUUID()
element('key').value=key
access=false
await submit()
assert.notEqual(credential.key,key)
assert.match(element('discovery').textContent,/denied/)
access=true
next={data:[{id:'fixture'}]}
await submit()
assert.equal(credential.key,key)
assert.ok(!JSON.stringify(settings).includes(key))
assert.match(element('discovery').textContent,/1 models/)
await element('clear').onclick()
assert.equal(credential,undefined)
assert.equal((await send({action:'status'})).ready,false)
element('key').value=key
await submit()
element('provider').value='Gemini'
element('provider').oninput()
assert.equal(element('key').value,'')
await submit()
assert.equal(credential,undefined)
assert.equal(settings.provider,'Gemini')
console.log('Five native providers, two custom protocols, key lifecycle, permission and API failures passed.')
