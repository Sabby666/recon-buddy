// Load the actual archived module graph against one browser namespace at a time.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const firefox = process.argv[2] === 'firefox'
const manifest = JSON.parse(readFileSync('manifest.json'))
const getURL = file => (firefox ? 'moz' : 'chrome') + '-extension://test/' + file
const sender = {id:'test',url:getURL(manifest.action.default_popup)}
let listener, grants, lookup
const api = {
  runtime:{id:'test',getURL,getManifest:()=>manifest,onMessage:{addListener:fn=>listener=fn}},
  permissions:{
    contains:async request => { grants = request; return false },
    request:async request => { lookup = request; return false }
  },
  storage:{local:{get:async()=>({})}}
}
globalThis[firefox ? 'browser' : 'chrome'] = api
const entry = manifest.background.service_worker ?? manifest.background.scripts[0]
await import(pathToFileURL(entry))
await import(pathToFileURL('scan.js'))
await import(pathToFileURL('reports.js'))
const status = () => new Promise(resolve=>{
  assert.equal(listener({action:'status'},sender,resolve),true)
})
assert.equal(listener({}, {...sender,url:getURL('options.html')},()=>{}),undefined)
assert.match((await status()).reason,/storage is unavailable/)
api.storage.session = {
  get:async()=>({credential:{provider:'OpenAI',key:crypto.randomUUID()}}),
  set:async()=>{},remove:async()=>{}
}
assert.equal((await status()).ready,false)
const expected = {origins:['https://api.openai.com/*']}
if (firefox) expected.data_collection = ['authenticationInfo','websiteContent']
assert.deepEqual(grants,expected)
const {allowLookup} = await import(pathToFileURL('platform.js'))
assert.equal(await allowLookup(),!firefox)
assert.deepEqual(lookup,firefox ? {data_collection:['browsingActivity']} : undefined)
api.permissions.contains = async()=>true
assert.equal((await status()).ready,true)

const {providerNames,destination} = await import(pathToFileURL('providers.js'))
const hosts=providerNames.filter(p=>p!=='Custom').map(provider=>destination({provider}).origin)
assert.deepEqual(manifest.optional_host_permissions,[...hosts,'https://*/*'])
assert.equal(manifest.host_permissions,undefined)
assert.match(manifest.content_security_policy.extension_pages,/script-src 'self';.*connect-src https:;/)
const {companyAccess} = await import(pathToFileURL('platform.js'))
const dataGrant=companyAccess({fields:[{kind:'Website'}]})
if (firefox) {
  assert.deepEqual(dataGrant.data_collection,['personallyIdentifyingInfo','browsingActivity'])
  const optional=manifest.browser_specific_settings.gecko.data_collection_permissions.optional
  for (const field of dataGrant.data_collection) assert.ok(optional.includes(field))
} else assert.equal(dataGrant,null)
assert.equal(listener({action:'models'},sender,()=>{}),undefined)
