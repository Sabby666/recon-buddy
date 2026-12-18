import assert from 'node:assert/strict'
import {readFileSync, accessSync} from 'node:fs'
import {match,catalog,cdnFiles} from './extension/catalog.js'
const getURL = path => 'chrome-extension://test/' + path
globalThis.chrome = {runtime:{getURL}}
const {defaults,validate,hostname,providers,origin} = await import('./extension/settings.js')
const m = JSON.parse(readFileSync('extension/manifest.json'))
const root = JSON.parse(readFileSync('manifest.json'))
const expected = structuredClone(m)
expected.action.default_popup = 'extension/' + m.action.default_popup
expected.background.service_worker = 'extension/' + m.background.service_worker
expected.options_page = 'extension/' + m.options_page
for (const size in m.icons) expected.icons[size] = 'extension/' + m.icons[size]
assert.deepEqual(root,expected)
assert.equal(m.manifest_version,3)
for (const file of [m.options_page,m.action.default_popup,m.background.service_worker,...Object.values(m.icons)])
  accessSync('extension/'+file)
assert.deepEqual(m.optional_host_permissions,[...Object.keys(providers).map(origin),"https://*/*"])
assert.deepEqual(match({asset:['fakecdn.shopify.com/a'],script:['site.test/jquery-ui.js']}),[])
const hits = match({generator:['WordPress 6'],asset:['site.test/wp-content/a'],global:['Vue'],timing:['cfCacheStatus']})
assert.deepEqual(hits.map(t=>t.name),['WordPress','Vue','Cloudflare'])
assert.equal(hits[0].evidence.length,2)
assert.equal(hostname('https://Example.org:8080/path?q=1'),'example.org')
for(const bad of ['file:///a','https://a@b.test','https://a..b','javascript:alert(1)','https://-bad.test'])
  assert.equal(hostname(bad),'')
assert.deepEqual(validate(defaults),defaults)
for(const bad of [{provider:'__proto__'},{provider:'https://else.test'},{dns:1},{model:'bad model'}])
  assert.throws(()=>validate({...defaults,...bad}))

let listener, request, credential
const sender = {id:'test',url:getURL(root.action.default_popup)}
Object.assign(globalThis.chrome,{
  runtime:{id:'test',getManifest:()=>root,getURL,onMessage:{addListener:fn=>listener=fn}},
  permissions:{contains:async()=>true},
  storage:{local:{get:async()=>({})},session:{get:async()=>({credential}),set:async()=>{},remove:async()=>{}}}
})
globalThis.fetch = async (url,opts) => {
  request = {url,...opts}
  return Response.json({choices:[{message:{content:'Draft'}}]})
}
await import('./extension/worker.js')
import {review} from './extension/review.js'
import {preview,tasks} from './extension/assistant.js'
import {compare,report,markdown,snapshot,versionLabel} from './extension/reports.js'
const {scan} = await import('./extension/scan.js')

const technologies = match({
  script:['a.test/private/jquery-3.7.1.min.js','cdn.jsdelivr.net/npm/jquery@3.6.0/dist/jquery.js'],
  generator:['WordPress 6.5.2','Ghost 2.3.4-beta'],marker:['[ng-version]=17.1.0']
})
const get = name => technologies.find(t=>t.name === name)
assert.deepEqual(get('WordPress').versions,['6.5.2'])
assert.deepEqual(get('Angular').versions,['17.1.0'])
assert.equal(versionLabel(get('Ghost')),'Version not detected.')
assert.deepEqual(get('jQuery').versions,['3.6.0','3.7.1'])
assert.match(versionLabel(get('jQuery')),/Conflicting/)
assert.ok(get('jQuery').evidence.includes('Script · /jquery-3.7.1.min.js'))
assert.deepEqual(match({script:['x/jquery-1.2.3.js.png','x/vue@1.2.3-beta/app.js']}),[])
assert.doesNotMatch(JSON.stringify(technologies),/private/)
chrome.scripting = {executeScript:async ({world})=>{
  if (world) throw Error()
  return [{result:{title:'Private title',host:'demo.example',global:[],generator:['WordPress 6.4.0']}}]
}}
const prior = await scan(1,'demo.example')
assert.equal(prior.partial,true)
await assert.rejects(scan(1,'different.example'))
const current = {...prior,technologies}
for (const output of [JSON.stringify(report(current)),markdown(current)]) {
  for (const str of ['6.5.2','demo.example','Partial'.toLowerCase(),'High','Generator',prior.timestamp,'Security response headers'])
    assert.ok(output.toLowerCase().includes(str.toLowerCase()))
  assert.ok(!output.includes('Private title'))
}
assert.ok(!('title' in snapshot(current)))
assert.match(compare(snapshot(prior),current).join(' '),/Changed · WordPress.*6.4.0 → 6.5.2.*Added/s)
assert.ok(compare(snapshot(current),prior).includes('Removed · jQuery'))
assert.deepEqual(compare(snapshot(current),current),[])
assert.throws(()=>compare(snapshot(current),{...prior,host:'other.example'}))

const send = msg => new Promise(resolve=>listener(msg,sender,resolve))
const confirmed = request=>send({action:'send',request,confirmed:JSON.stringify(review(defaults,request),null,2)})
const base = {action:'summary',provider:defaults.provider,model:defaults.model,
  question:'',findings:[{name:'Vue',versions:['3.2.1']}]}
assert.equal((await send({action:'status'})).ready,false)
assert.ok((await send(base)).error)
credential = {provider:'OpenAI',key:crypto.randomUUID()}
assert.equal(listener({}, {...sender,url:'https://site.test'},()=>{}),undefined)
for (const bad of [null,{}, {action:'__proto__'},{findings:[]},{findings:['Vue']},
  {findings:[{name:'Vue',versions:['site.test']}]},{host:'demo.example'},
  {action:'question',question:'https://demo.example'}, {provider:'Groq'}])
  assert.ok((await send(bad && Object.keys(bad).length ? {...base,...bad} : bad)).error)
assert.equal(request,undefined)
for (const action of Object.keys(tasks)) {
  const msg = {...base,action,question:action==='question'?'What does Vue do?':''}
  assert.equal((await confirmed(msg)).note,'Draft')
  assert.equal(request.url,providers.OpenAI)
  assert.equal(request.redirect,'error')
  assert.equal(JSON.parse(request.body).messages[1].content,preview(msg))
  assert.ok(request.body.includes('Vue') && !request.body.includes(credential.key))
}
globalThis.fetch = async () => Response.json({error:credential.key},{status:401})
assert.match((await confirmed(base)).error,/401/)
globalThis.fetch = async () => Response.json({})
assert.match((await confirmed(base)).error,/invalid/)
globalThis.fetch = async () => {throw new DOMException('','TimeoutError')}
assert.match((await confirmed(base)).error,/timed out/)
console.log('Both manifests, detection, reports, compare, settings and six mocked AI actions passed.')

// Match specific resource types and explicit versions. Never infer a runtime from a dependency.
const named = (signals,name) => match(signals).find(t=>t.name === name)
assert.deepEqual(named({generator:['Docusaurus v3.5.1']},'Docusaurus').versions,['3.5.1'])
assert.equal(named({global:['React']},'React').confidence,'Medium')
assert.equal(named({marker:['astro-island[component-url]']},'Astro').confidence,'High')
assert.deepEqual(named({script:['js.stripe.com/v3/']},'Stripe.js').versions,[])
assert.deepEqual(named({style:['example.org/bulma-1.0.2.min.css']},'Bulma').versions,['1.0.2'])
assert.deepEqual(named({asset:['x.cloudfront.net/file']},'Amazon CloudFront').evidence,
  ['Resource · .cloudfront.net/'])
assert.deepEqual(match({
  headers:{server:'nginx'},cookies:['Vue'],dns:['cdn.jsdelivr.net'],html:['WordPress'],
  script:['js.stripe.com.example/v3/','demo.test/axios-1.2.3.min.js.png','demo.test/bulma.css'],
  style:['demo.test/axios.js'],asset:['demo.test/.cloudfront.net/x','js.stripe.com/v3/'],
  global:['React.version=1.2-beta','Vue.version=1.2.3.4.5','axios.VERSION=secret'],
  generator:['MediaWikiPlus','x'.repeat(1025)],marker:'astro-island[component-url]'
}),[])
assert.deepEqual(match({marker:['#__NEXT_DATA__']}).map(t=>t.name),['Next.js'])

// Exercise both injected functions in separate simulated page contexts.
import {runInNewContext} from 'node:vm'
let getterCalls = 0
const windowStub = {
  jQuery:{fn:{jquery:'3.7.1'}}, axios:{VERSION:'1.7.2'},
  React:{get version(){ getterCalls++; return '1.0.0' }},
  get Vue(){ getterCalls++; return {version:'2.1.0'} }
}
const resources = [
  {localName:'script',src:'https://demo.example/jquery-3.6.0.min.js?token=private'},
  {localName:'img',src:'https://js.stripe.com/v3/'},
  {localName:'link',href:'https://demo.example/bulma.min.css'},
  {localName:'script',src:'https://demo.example/axios-1.7.2.min.js'}
]
const isolated = {
  URL,location:{hostname:'demo.example'},performance:{getEntriesByType:()=>[]},
  document:{title:'Sample',querySelector:()=>null,
    querySelectorAll:selector=>selector.startsWith('script') ? resources : []}
}
chrome.scripting.executeScript = async ({world,func,args,target})=>{
  if (world) assert.deepEqual(target.documentIds,['sample'])
  const context = world ? {window:windowStub} : isolated
  const result = runInNewContext('(' + func.toString() + ')(...args)',{...context,args})
  return [{result:structuredClone(result),documentId:'sample'}]
}
const sample = await scan(1,'demo.example')
const finding = name => sample.technologies.find(t=>t.name === name)
assert.equal(getterCalls,0)
assert.equal(sample.partial,false)
assert.equal(finding('Stripe.js'),undefined)
assert.equal(finding('Vue'),undefined)
assert.equal(versionLabel(finding('React')),'Version not detected.')
assert.equal(versionLabel(finding('Bulma')),'Version not detected.')
assert.deepEqual(finding('jQuery').versions,['3.6.0','3.7.1'])
assert.match(versionLabel(finding('jQuery')),/Conflicting/)
assert.deepEqual(finding('Axios').versions,['1.7.2'])
assert.equal(finding('Axios').evidence.length,2)
assert.doesNotMatch(JSON.stringify(sample),/token|private/)
console.log('Typed resources, runtime clues, unsupported evidence and simulated page collection passed.')

// Both extension roots must resolve the same popup, options, worker and icon.
for (const file of [root.action.default_popup,root.options_page,root.background.service_worker,...Object.values(root.icons)])
  accessSync(file)
assert.equal(new Set(catalog.map(t=>t.name)).size,catalog.length)
const cdn = 'cdnjs.cloudflare.com/ajax/libs/'
const fixtures = [
  ['Leaflet','leaflet','leaflet.js'], ['Leaflet','leaflet','leaflet.css'],
  ['Highlight.js','highlight.js','highlight.min.js'], ['Animate.css','animate.css','animate.min.css'],
  ['Font Awesome','font-awesome','css/all.min.css'], ['GSAP','gsap','gsap.min.js'],
  ['Quill','quill','quill.snow.css'], ['SweetAlert2','sweetalert2','sweetalert2.min.js'],
  ['Three.js','three.js','three.module.min.js'], ['Vue','vue','vue.global.prod.js'],
  ['jQuery','jquery','jquery.min.js'], ['Bootstrap','twitter-bootstrap','js/bootstrap.min.js']
]
for (const [name,pkg,path] of fixtures) {
  const type = path.endsWith('.css') ? 'style' : 'script'
  const hit = named({[type]:[cdn + pkg + '/1.2.3/' + path]},name)
  assert.deepEqual(hit.versions,['1.2.3'])
  assert.equal(hit.versionEvidence.length,1)
  assert.equal(hit.versionEvidence[0].evidence,hit.evidence[0])
  assert.ok(hit.evidence[0].startsWith(type === 'style' ? 'Stylesheet · ' : 'Script · '))
}

const js = cdn + 'leaflet/1.9.4/leaflet.js'
const css = cdn + 'leaflet/1.9.4/leaflet.css'
const layers = match({script:[js,js],style:[css,css.replace('1.9.4','1.8.0')]})
assert.equal(layers.length,1)
assert.deepEqual(layers[0].versions,['1.8.0','1.9.4'])
assert.deepEqual(layers[0].versionEvidence.map(x=>x.version),['1.9.4','1.8.0','1.9.4'])
assert.equal(layers[0].evidence.length,3)
const exported = {...sample, technologies:layers}
assert.match(markdown(exported),/Conflicting versions/)
assert.deepEqual(report(exported).technologies[0].versionEvidence,layers[0].versionEvidence)
assert.doesNotMatch(JSON.stringify(report(exported)),/cloudflare\.com/)
assert.deepEqual(match({
  script:[css, 'other.'+js, js+'.map',js+'?private=1',js.replace('1.9.4','latest'),
    js.replace('1.9.4','1.9.4-beta'),js.replace('1.9.4','1'.repeat(100000)),
    cdn+'highlightXjs/1.2.3/highlight.min.js',cdn+'leaflet/1.9.4/'+ 'a'.repeat(950)+'.js'],
  style:[js],asset:[js],cookies:[js],headers:[js],html:[js],dns:[js]
}).map(t=>t.name),['cdnjs'])
for (const invalid of [
  ['leaflet','(a+)+.js'],['leaflet','[.css'],['.*','a.js'],['pkg','../a.js'],
  ['pkg','a.js','a.html'],['x'.repeat(49),'a.js'],['pkg','a'.repeat(81)+'.css'],
  ['pkg',{scriptSrc:'a.js'}],[null,'a.js'],['pkg',...Array(9).fill('a.js')]
]) assert.deepEqual(cdnFiles(...invalid),{})
const weak = named({global:['Prism'],script:['unpkg.com/prismjs@1.2.3/a.js']},'Prism')
assert.equal(weak.confidence,'Medium')
console.log('CDN rules, malformed inputs, duplicate and conflicting evidence, and exports passed.')

// The evidence index is also a version-controlled fixture for every catalog entry.
const rows = readFileSync('docs/catalog.md','utf8').split('\n').filter(line=>line.startsWith('| ['))
const covered = new Set()
for (const row of rows) {
  const [,ref,category,key,yes,no] = row.split('|').map(s=>s.trim())
  const [,name,link] = ref.match(/^\[(.+)\]\((https:\/\/.+)\)$/)
  assert.equal(new URL(link).protocol,'https:')
  const positive = yes.slice(1,-1)
  const negative = no.slice(1,-1)
  const item = named({[key]:[positive]},name)
  assert.equal(item?.category,category,name + ' missing or wrong category')
  assert.ok(['High','Medium'].includes(item.confidence) && item.description && item.evidence.length)
  assert.equal(named({[key]:[negative]},name),undefined,name + ' near miss')
  const versions = positive.includes('3.2.1') ? ['3.2.1'] : []
  assert.deepEqual(item.versions,versions,name)
  for (const v of versions)
    assert.ok(item.versionEvidence.some(pair=>pair.version===v && pair.evidence.includes(v) && item.evidence.includes(pair.evidence)))
  if (positive.startsWith(cdn)) {
    assert.equal(named({[key]:[positive.replace('3.2.1','build-deadbeef')]},name)?.versions.length ?? 0,0)
    assert.equal(named({[key]:[positive.replace('3.2.1','1.2.3-beta')]},name)?.versions.length ?? 0,0)
  }
  covered.add(name)
}
assert.deepEqual(covered,new Set(catalog.map(t=>t.name)))
console.log(covered.size + ' referenced technologies with positive and negative fixtures passed.')

for (const text of ['Vue 9.0.1','React and Vue','Vue is deployed on Nginx','Node.js']) {
  globalThis.fetch = async () => Response.json({choices:[{message:{content:text}}]})
  assert.match((await confirmed(base)).error,/observations/)
}
globalThis.fetch = async () => Response.json({choices:[{message:{content:'Vue 3.2.1'}}]})
assert.equal((await confirmed(base)).note,'Vue 3.2.1')
assert.ok((await confirmed({...base,findings:[{name:'Vue',versions:[]}]})).error)

const ga = 'https://www.googletagmanager.com/gtag/js?id=G-ABCDEF1234'
const flood = 'https://123.fls.doubleclick.net/activityi;src=123;type=private'
const scriptNode = src => ({localName:'script',src})
resources.splice(0,resources.length,
  scriptNode(ga),{localName:'iframe',src:flood},
  scriptNode('https://example.org/_next/static/3.2.1/hash.js?v=1.2.3'),
  scriptNode('https://widget.intercom.io/widget/secretapp'),
  scriptNode('https://user:pass@bat.bing.com/bat.js'),
  scriptNode('ftp://cdn.logr-in.com/LogRocket.min.js'))
isolated.performance.getEntriesByType = type => [{nextHopProtocol:type==='navigation'?'h3':'h2'}]
isolated.document.querySelector = s => ['meta[property="og:title"][content]','img[fetchpriority="high" i]'].includes(s)
isolated.document.querySelectorAll = s => s.startsWith('script') ? resources :
  s.startsWith('style[') ? ['5.1.2','5.1.2','6.0.0','private'].map(v=>({getAttribute:()=>v})) : []
const observed = await scan(1,'demo.example')
const lookup = name=>observed.technologies.find(t=>t.name===name)
for (const name of ['Google Analytics 4','DoubleClick Floodlight','HTTP/3','Priority Hints','Open Graph','Next.js','Intercom'])
  assert.deepEqual(lookup(name).versions,[],name)
assert.deepEqual(lookup('styled-components').versions,['5.1.2','6.0.0'])
for (const name of ['Google Tag Manager','Microsoft Advertising UET','LogRocket']) assert.equal(lookup(name),undefined)
for (const output of [report(observed),markdown(observed),snapshot(observed)])
  assert.doesNotMatch(JSON.stringify(output),/ABCDEF|private|secretapp|123\.fls|https?:|user:pass|hash\.js/)
resources.splice(0,resources.length,
  scriptNode(ga.replace('G-','AW-')),scriptNode(flood),{localName:'img',src:ga},
  scriptNode(ga.replace('.com/','.com.example/')),scriptNode('https://demo.example/'+'x'.repeat(1100)))
isolated.performance.getEntriesByType = type => [{nextHopProtocol:type==='navigation'?'h2':'h3'}]
const limited = await scan(1,'demo.example')
assert.ok(limited.partial)
assert.ok(!limited.technologies.some(t=>['Google Analytics 4','DoubleClick Floodlight','HTTP/3'].includes(t.name)))
for (const [name,signal] of [
  ['Socket.IO','socket.io/3.2.1/socket.io.min.js'],['styled-components','styled-components/3.2.1/styled-components.min.js'],
  ['KaTeX','KaTeX/3.2.1/katex.min.js'],['Plyr','plyr/3.2.1/plyr.min.js'],['web-vitals','web-vitals/3.2.1/web-vitals.js']
]) {
  assert.deepEqual(named({script:[cdn+signal]},name).versions,['3.2.1'])
  assert.equal(named({script:[cdn+signal+'.map']},name),undefined)
}
assert.deepEqual(named({generator:['Webflow 3.2.1']},'Webflow').versions,['3.2.1'])
assert.deepEqual(named({script:['cdn.jsdelivr.net/npm/@supabase/supabase-js@2']},'Supabase').versions,[])
console.log('AI reply checks, page signals, redaction and alternate release paths passed.')
for (const range of ['3','3.2']) {
  assert.deepEqual(named({script:['unpkg.com/react@'+range+'/index.js']},'React').versions,[])
  assert.deepEqual(named({script:['unpkg.com/katex@'+range+'/dist/katex.min.js']},'KaTeX').versions,[])
}
