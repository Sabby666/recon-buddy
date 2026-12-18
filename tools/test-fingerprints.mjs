import assert from 'node:assert/strict'
import units from '../extension/fingerprint-index.js'
import {coverage,extraMarkers,mergeFingerprints,importedNames} from '../extension/fingerprints.js'
import {match} from '../extension/catalog.js'
import {preview} from '../extension/assistant.js'
import {markdown,report,snapshot} from '../extension/reports.js'

const batches = units.filter(u=>u.index)
assert.equal(units.length,161)
assert.equal(batches.length,35)
assert.equal(batches.reduce((sum,b)=>sum+b.records,0),7728)
assert.equal(batches.reduce((sum,b)=>sum+b.rules,0),15909)
assert.equal(batches.reduce((sum,b)=>sum+b.kept,0),coverage.active+coverage.excluded)
assert.equal(coverage.active,1980)
assert.equal(importedNames.size,1915)
assert.ok(extraMarkers.length<=64)
for (const unit of units) {
  assert.match(unit.sha256,/^[a-f0-9]{64}$/)
  if (!unit.index) continue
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
