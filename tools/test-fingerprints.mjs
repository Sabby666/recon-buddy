import assert from 'node:assert/strict'
import units from '../extension/fingerprint-index.js'
import {directory,groups,categories,runtimePaths,resolve,coverage,extraMarkers,mergeFingerprints,importedNames} from '../extension/fingerprints.js'
import {match} from '../extension/catalog.js'
import {preview} from '../extension/assistant.js'
import {markdown,report,snapshot} from '../extension/reports.js'

const batches = units.filter(u=>u.index)
assert.equal(units.length,161)
assert.equal(batches.length,35)
assert.equal(batches.reduce((sum,b)=>sum+b.records,0),7728)
assert.equal(batches.reduce((sum,b)=>sum+b.rules,0),15909)
assert.equal(directory.size,7728)
assert.equal(groups.size,17)
assert.equal(categories.size,109)
const inventory = [...directory.values()]
assert.equal(inventory.reduce((n,t)=>n+t.converted+Object.values(t.skipped).reduce((a,b)=>a+b,0),0),15909)
assert.equal(inventory.reduce((n,t)=>n+t.converted,0),coverage.active+coverage.shared+coverage.excluded)
assert.equal(coverage.active,9032)
assert.equal(coverage.shared,162)
assert.ok(importedNames.size+inventory.filter(t=>t.blocked).length>=5103)
assert.ok(inventory.filter(t=>t.blocked).every(t=>!importedNames.has(t.name)))
assert.ok(runtimePaths.length<=5500)
for (const t of inventory) {
  assert.ok(t.categories.length && t.categories.every(Boolean))
  assert.ok(t.groups.length && t.groups.every(Boolean))
  assert.ok(t.requires.concat(t.excludes).every(n=>directory.has(n)))
  assert.ok(t.active+t.shared<=t.converted)
}
assert.ok(extraMarkers.length<=180)
for (const unit of units) {
  assert.match(unit.sha256,/^[a-f0-9]{64}$/)
  if (!unit.index) continue
  for (const [source,targets] of Object.entries(unit.related ?? {})) {
    assert.ok(Object.hasOwn(unit.directory,source))
    assert.ok(targets.every(name=>directory.has(name)))
    assert.equal(new Set(targets).size,targets.length)
  }
  assert.equal(unit.kept,Object.values(unit.index).flat().length)
  assert.equal(unit.rules,unit.kept+Object.values(unit.skipped).reduce((a,b)=>a+b,0))
}
const signals = {
  generator:['AbhiCMS 1.2.3','AbhiCMS 1.2.3','AbhiCMS 1.3.0','AbhiCMS 2.0-dev'],
  script:['app.11sight.com/private-id','app.11sight.com/secret','js.stripe.com/v3/'],
  marker:['model-viewer']
}
const items = mergeFingerprints(signals,match(signals))
const pick = name=>items.find(t=>t.name===name)
assert.deepEqual(pick('AbhiCMS').versions,['1.2.3','1.3.0'])
assert.deepEqual(pick('AbhiCMS').versionEvidence.map(e=>e.version),['1.2.3','1.3.0'])
assert.equal(pick('11Sight').evidence.length,1)
assert.deepEqual(pick('11Sight').categories,['CRM','Live chat'])
assert.ok(pick('11Sight').groups.includes('Marketing'))
assert.equal(items.filter(t=>t.name.startsWith('Stripe')).length,1)
assert.ok(pick('Stripe.js').groups.includes('Sales'))
assert.ok(pick('<model-viewer>'))
assert.deepEqual(mergeFingerprints({
  script:['app.11sight.com.fake/private','user@app.11sight.com/','app.11sight.com/?id=secret',
    'app.11sight.com/'+'a'.repeat(100000),'jquery.themepunch.revolution.min.js/',
    'googletagmanager.com/gtag/js','ads.adthrive.com/'],
  generator:['AbhiCMS 1.3-beta','AbhiCMS 1.2.3.4.5','AbhiCMS 1.2 private'],
  marker:['[data-lift-slot]'],cookies:['AbhiCMS'],headers:['AbhiCMS']
},[]),[])
const result = {host:'demo.example',timestamp:'2026-01-01',partial:false,limitations:[],technologies:items}
for (const data of [report(result),snapshot(result),markdown(result)])
  assert.doesNotMatch(JSON.stringify(data),/private-id|secret|https?:|2\.0-dev/)
assert.match(markdown(result),/Conflicting versions/)
assert.equal(report(result).technologies.find(t=>t.name==='11Sight').versionStatus,'Version not detected.')
const msg = {action:'summary',question:'',provider:'OpenAI',model:'test',
  findings:[{name:'11Sight',versions:[]}]}
assert.match(preview(msg),/11Sight/)
assert.throws(()=>preview({...msg,findings:[{name:'unlisted product',versions:[]}]}))
console.log('Imported index, aliases, limits, conflicts, privacy, metadata and AI preview passed.')
assert.match(markdown(result),/Groups — Business tools, Communication, Marketing/)
assert.match(markdown(result),/CRM, Live chat/)
assert.doesNotMatch(markdown(result),/<model-viewer>/)
assert.deepEqual(snapshot(result).technologies.find(t=>t.name==='11Sight').groups,pick('11Sight').groups)

const product = (name,requires=[],excludes=[],shared=false) => ({
  rule:{product:{name,requires,excludes,cats:[1],requiredCategories:[]},shared}
})
const one=product('One'), two=product('Two',['One'])
assert.deepEqual(resolve([two,one],[]),[one,two])
assert.deepEqual(resolve([product('One',['Two']),two],[]),[])
assert.deepEqual(resolve([product('Two',[],['One']),one],[]),[one])
assert.deepEqual(resolve([product('One',[],[],true)],[]),[])
const gated = product('Gated')
gated.rule.product.requiredCategories=[1]
assert.deepEqual(resolve([gated],[]),[])
assert.deepEqual(resolve([gated,one],[]),[one,gated])
const plugin = 'store.example/wp-content/plugins/akismet/private.min.js'
assert.deepEqual(mergeFingerprints({script:[plugin]},[]),[])
const active = mergeFingerprints({script:[plugin,'cdn.33across.com/foo'],generator:['WordPress 6.5.1'],
  properties:['AFRAME.version=1.2.3','AFRAME.version=2.1.0','AFRAME.version=private','elevensight']},[])
assert.ok(active.some(t=>t.name==='Akismet'))
assert.ok(active.some(t=>t.name==='33Across'))
assert.deepEqual(active.find(t=>t.name==='A-Frame').versions,['1.2.3','2.1.0'])
assert.doesNotMatch(JSON.stringify(active),/private|store\.example/)
assert.deepEqual(mergeFingerprints({script:['fake33across.com/test','x.33across.com.test/a'],
  properties:['AFRAME.version=private','elevensight=','elevensight.apiKey']},[]),[])

const {runInNewContext} = await import('node:vm')
let called = 0
const windowStub = {AFRAME:{version:'1.2.3'},get elevensight(){called++;return {}}}
const getURL = path=>'chrome-extension://sample/'+path
globalThis.chrome = {runtime:{getURL},scripting:{executeScript:async({func,args,world})=>{
  if (!world) return [{documentId:'1',result:{title:'Test',host:'example.test'}}]
  const result = runInNewContext('('+func.toString()+')(...args)',{window:windowStub,args})
  return [{result:structuredClone(result)}]
}}}
const {scan} = await import('../extension/scan.js')
const scanned = await scan(1,'example.test')
assert.equal(called,0)
assert.deepEqual(scanned.technologies.find(t=>t.name==='A-Frame').versions,['1.2.3'])
assert.ok(!scanned.technologies.some(t=>t.name==='11Sight'))
console.log('Directory, direct prerequisites, exclusions, property isolation and conflicts passed.')
assert.equal(mergeFingerprints({properties:['Modernizr._version=3.6.1']},[])[0].versions[0],'3.6.1')
assert.equal(mergeFingerprints({marker:['input[type="hidden"][name="__VIEWSTATE"]']},[])[0].name,'Microsoft ASP.NET')
assert.deepEqual(mergeFingerprints({marker:['input[name="__VIEWSTATE"]']},[]),[])
assert.equal(mergeFingerprints({marker:['script[data-requiremodule^="oroui/"]']},[])[0].name,'OroCommerce')
assert.equal(mergeFingerprints({marker:['link[rel~="stylesheet"][href*="catalog/view/theme/rgen-opencart/"]']},[])[0].name,'OpenCart')

const {inferredRelationships} = await import('../extension/fingerprints.js')
assert.equal(inventory.reduce((sum,t)=>sum+t.related.length,0),1413)
const wp = {name:'WordPress'}
const inferred = inferredRelationships([wp,{name:'Drupal'}])
assert.deepEqual(inferred.find(t=>t.name==='PHP'),{name:'PHP',from:['Drupal','WordPress']})
assert.ok(!inferredRelationships([wp,{name:'PHP'}]).some(t=>t.name==='PHP'))
assert.deepEqual(inferredRelationships([]),[])
for (const product of inventory) {
  const suggestions = inferredRelationships([product])
  assert.ok(suggestions.every(t=>!('versions' in t) && !('confidence' in t) && t.name!==product.name))
}
const scanWithHints = {...result,technologies:[{...pick('11Sight'),name:wp.name}],inferred}
assert.deepEqual(report(scanWithHints).inferred,inferred)
assert.match(markdown(scanWithHints),/Inferred associations[\s\S]+PHP/)
assert.ok(!('inferred' in snapshot(scanWithHints)))
assert.equal(report(scanWithHints).technologies.length,1)
const demo = {generator:['WordPress 6.5.2'],
  style:['my.example/wp-content/plugins/amp/private.css'],
  script:['my.example/wp-content/plugins/add-to-any/addtoany.min.js']}
const converted = mergeFingerprints(demo,match(demo))
for (const name of ['AMP for WordPress','AddToAny Share Buttons'])
  assert.ok(converted.find(t=>t.name===name),name)
assert.doesNotMatch(JSON.stringify(converted),/private|my\.example/)
const miss = {script:['demo.example/wp-content/plugins/add-to-any/other.js'],
  style:['demo.example/wp-content/plugins/amp-test/sample.css'],generator:demo.generator}
assert.ok(!mergeFingerprints(miss,match(miss)).some(t=>['AMP for WordPress','AddToAny Share Buttons'].includes(t.name)))
console.log('All source links, separate inferences, typed WordPress paths and report isolation passed.')
