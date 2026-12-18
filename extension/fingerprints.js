import units from './fingerprint-index.js'
import {catalog,validVersion} from './catalog.js'

const names = new Map(catalog.map(t=>[t.name.toLowerCase(), t.name]))
for (const [alias, canonical] of [
  ['PayPal','PayPal SDK'], ['reCAPTCHA','Google reCAPTCHA'], ['Vue.js','Vue'], ['Stripe','Stripe.js'], ['Google Sign-in','Google Identity Services'],
  ['Microsoft Advertising','Microsoft Advertising UET']
]) {
  if (names.has(canonical.toLowerCase())) names.set(alias.toLowerCase(),canonical)
}
const canonical = name => names.get(name.toLowerCase()) ?? name
export const groups = new Map(), categories = new Map()
const index = new Map()
export const directory = new Map()
export const importedNames = new Set()
export const extraMarkers = []
export const runtimePaths = []
export const coverage = {active:0,shared:0,excluded:0}

for (const unit of units) {
  if (unit.source === 'groups.json') groups.set(unit.id,unit.record.name)
  else if (unit.source === 'categories.json') categories.set(unit.id,unit.record)
  else for (const [source,entry] of Object.entries(unit.directory)) {
    const [cats,requires,requiredCategories,excludes,converted,skipped] = entry
    if (!names.has(source.toLowerCase())) names.set(source.toLowerCase(),source)
    const ids = cats.map(id=>categories.get(id))
    directory.set(source,{
      name:canonical(source),source,file:unit.source,batch:unit.batch,cats,
      categories:ids.map(c=>c.name),groups:[...new Set(ids.flatMap(c=>c.groups.map(g=>groups.get(g))))],
      requires,requiredCategories,excludes,converted,skipped,active:0,shared:0,
      related:unit.related[source] ?? []
    })
  }
}

for (const unit of units) {
  for (const rules of [unit.index,unit.extra]) {
    for (const [key,entries] of Object.entries(rules ?? {})) {
      for (const [name,path,version,confidence] of entries) {
        // A bare filename is handled by the filename index, never as a host.
        if (key.startsWith('script:') && key.endsWith('.js')) continue
        if (index.get(key)?.some(r=>r.product.source===name && r.path===path && r.confidence===confidence)) continue
        if (key === 'script:.doubleclick.net' || key === 'image:cdn.cloudflare' ||
            key.endsWith('.amazonaws') || key === 'script:.googletagmanager.com' || key === 'object:googletag' ||
            key === 'object:google_tag_data' || (key === 'script:googletagmanager.com' && path === '/gtag/js') ||
            (name === 'PayPal' && key === 'script:paypalobjects.com')) {
          coverage.excluded++
          continue
        }
        if (!index.has(key)) index.set(key,[])
        index.get(key).push({product:directory.get(name),path,version,confidence})
      }
    }
  }
}
for (const [key,rules] of index) {
  for (const rule of rules) {
    rule.shared = rules.some(r=>r.path===rule.path && r.product.name!==rule.product.name)
    const type = rule.shared ? 'shared' : 'active'
    rule.product[type]++
    coverage[type]++
    if (!rule.shared) importedNames.add(rule.product.name)
  }
  if (key.startsWith('marker:')) extraMarkers.push(key.slice(7))
  if (key.startsWith('object:') || key.startsWith('numeric:'))
    runtimePaths.push([key.slice(key.indexOf(':')+1),key.startsWith('numeric:')])
}

// Only direct observations seed this one-hop list. It never feeds resolve().
const links = new Map()
for (const t of directory.values()) {
  if (!t.related.length) continue
  if (!links.has(t.name)) links.set(t.name,new Set())
  for (const name of t.related) links.get(t.name).add(name)
}

export function inferredRelationships(findings) {
  const direct = new Set(findings.map(t=>t.name))
  const suggestions = new Map()
  for (const source of direct) {
    for (const target of links.get(source) ?? []) {
      const name = canonical(target)
      if (direct.has(name) || directory.get(target).excludes.some(n=>direct.has(canonical(n)))) continue
      if (!suggestions.has(name)) suggestions.set(name,new Set())
      suggestions.get(name).add(source)
    }
  }
  return [...suggestions].map(([name,sources])=>({name,from:[...sources].sort()}))
    .sort((a,b)=>a.name.localeCompare(b.name))
}

// A record can have valid literals yet depend on an unavailable server signal.
// Compute reachability for the directory without treating any prerequisite as observed.
const possible = new Set(catalog.map(t=>t.name))
const possibleCats = new Set()
for (const name of possible) for (const id of directory.get(name)?.cats ?? []) possibleCats.add(id)
const conditional = []
for (const t of directory.values()) {
  if (!t.active) continue
  if (t.requires.length || t.requiredCategories.length) conditional.push(t)
  else {
    possible.add(t.name)
    for (const id of t.cats) possibleCats.add(id)
  }
}
for (let pass=0; pass<16; pass++) {
  const before = possible.size + possibleCats.size
  for (const t of conditional) {
    if (t.requires.every(n=>possible.has(canonical(n))) && t.requiredCategories.every(id=>possibleCats.has(id))) {
      possible.add(t.name)
      for (const id of t.cats) possibleCats.add(id)
    }
  }
  if (possible.size + possibleCats.size===before) break
}
for (const t of conditional) {
  t.blocked = !possible.has(t.name)
  if (t.blocked) importedNames.delete(t.name)
}

// Resolve prerequisites from independent observations only. Cycles cannot bootstrap a finding.
export function resolve(matches, core) {
  const known = new Set(core.map(t=>t.name)), ids = new Set()
  const observed = new Set([...known,...matches.map(m=>m.rule.product.name)])
  for (const name of known) for (const id of directory.get(name)?.cats ?? []) ids.add(id)
  const accepted = []
  let pending = matches.filter(m=>!m.rule.product.excludes.some(n=>observed.has(canonical(n))))
  for (let pass=0; pass<16 && pending.length; pass++) {
    const unresolved = []
    for (const match of pending) {
      const {product:p,shared} = match.rule
      if ((shared && !known.has(p.name)) || !p.requires.every(n=>known.has(canonical(n))) ||
          !p.requiredCategories.every(id=>ids.has(id))) {
        unresolved.push(match)
        continue
      }
      accepted.push(match)
      known.add(p.name)
      for (const id of p.cats) ids.add(id)
    }
    if (pending.length===unresolved.length) break
    pending = unresolved
  }
  return accepted
}

function values(signals,type,limit) {
  const list = signals[type]
  return Array.isArray(list) ? list.slice(0,limit).filter(v=>typeof v==='string' &&
    v.length<=1024 && !/[\x00-\x1f]/.test(v) && (type==='marker' || !/[?#]/.test(v))) : []
}

const union = (a,b) => [...new Set([...a,...b])].sort()

// All evidence comes from approved literals and bounded numeric captures.
export function mergeFingerprints(signals, core, gaps=[]) {
  const results = new Map(core.map(t=>[t.name,t]))
  let work = 0
  function record(rule, clue, version) {
    const {product:{name,categories,groups},confidence} = rule
    let item = results.get(name)
    if (!item) {
      if (results.size>=300) {
        if (!gaps.includes('Finding limit reached')) gaps.push('Finding limit reached')
        return
      }
      item = {name,category:categories[0],confidence:'Medium',versions:[],evidence:[],versionEvidence:[],
        description:'A local fingerprint matched a page reference or marker. Usage is unverified.'}
      results.set(name,item)
    }
    item.categories = union(item.categories ?? [item.category],categories)
    item.groups = union(item.groups ?? [],groups)
    if (confidence !== null) clue += ' · rule confidence ' + confidence
    item.evidence = union(item.evidence,[clue])
    if (version && !item.versionEvidence.some(x=>x.evidence===clue)) {
      item.versions = union(item.versions,[version])
      item.versionEvidence.push({version,evidence:clue})
    }
  }
  function candidates(key) {
    const rules = index.get(key) ?? []
    work += rules.length
    if (work<=10000) return rules
    if (!gaps.includes('Fingerprint work limit reached')) gaps.push('Fingerprint work limit reached')
    return []
  }
  const matches = new Map()
  function observe(rule,clue,version) {
    if (!matches.has(rule)) matches.set(rule,new Map())
    matches.get(rule).set(clue,{rule,clue,version})
  }
  const labels = {script:'Script',style:'Stylesheet',frame:'Frame',image:'Image'}
  for (const [kind,label] of Object.entries(labels)) {
    for (const value of values(signals,kind,2500)) {
      const slash = value.indexOf('/')
      if (slash<1 || slash>253) continue
      const host = value.slice(0,slash), path = value.slice(slash)
      if (!/^[a-z0-9.-]+$/.test(host) || host.includes('..')) continue
      const domains = [host]
      for (let dot=host.indexOf('.'); dot>0 && domains.length<10; dot=host.indexOf('.',dot+1))
        domains.push(host.slice(dot))
      for (const domain of domains) {
        for (const rule of candidates(kind+':'+domain)) {
          if (rule.path.endsWith('/') ? path.startsWith(rule.path) : path===rule.path)
            observe(rule,label+' host · '+domain+(rule.path==='/' ? '' : ' · '+rule.path))
        }
      }
      if (kind==='script' || kind==='style') {
        const wp = path.match(/\/wp-content\/((?:themes|plugins)\/[a-z0-9_-]{3,64})\/(.+)$/)
        if (wp) for (const rule of candidates(kind+'WP:'+wp[1])) {
          const tail = rule.path
          if (!tail || (tail.endsWith('/') ? wp[2].startsWith(tail) : wp[2]===tail))
            observe(rule,label+' · /wp-content/'+wp[1]+'/'+tail)
        }
      }
      if (kind!=='script') continue
      const file = path.slice(path.lastIndexOf('/')+1)
      for (const rule of candidates('file:'+file)) observe(rule,'Script file · '+file)
      const slug = path.match(/\/wp-content\/plugins\/([a-z0-9-]{4,70})\/.+\.js$/)?.[1]
      if (slug) for (const rule of candidates('plugin:'+slug)) observe(rule,'Script · /wp-content/plugins/'+slug+'/')
      const prefix = host==='unpkg.com' ? '//unpkg.com/' :
        host==='cdn.jsdelivr.net' && path.startsWith('/npm/') ? '/npm/' : null
      if (!prefix) continue
      const pkg = path.slice(prefix==='/npm/' ? 5 : 1).match(/^((?:@[\w-]+\/)?[\w.-]+)@(\d{1,4}\.\d{1,4}\.\d{1,4})(?:\/|$)/)
      if (pkg) for (const rule of candidates('package:'+pkg[1]))
        if (rule.path===prefix) observe(rule,'Script package · '+pkg[1]+'@'+pkg[2],pkg[2])
    }
  }
  for (const value of values(signals,'generator',20)) {
    if (value.length>100) continue
    const split = value.lastIndexOf(' ')
    for (const type of ['generator','optional']) {
      for (const key of split<0 ? [value.toLowerCase()] : [value.toLowerCase(),value.slice(0,split).toLowerCase()]) {
        for (const rule of candidates(type+':'+key)) {
          const suffix = value.slice(split+1)
          const exact = key===value.toLowerCase()
          const version = !exact && rule.version ? suffix.slice(rule.path.length) : null
          if (exact && rule.version && type!=='optional') continue
          if (!exact && (!suffix.startsWith(rule.path) || !validVersion(version ?? suffix))) continue
          observe(rule,'Generator · '+key+(version ? ' '+rule.path+version : ''),version)
        }
      }
    }
  }
  for (const selector of values(signals,'marker',256))
    for (const rule of candidates('marker:'+selector)) observe(rule,'DOM · '+selector)
  for (const prop of values(signals,'global',32))
    for (const rule of candidates('global:'+prop)) observe(rule,'Window property · '+prop)
  for (const value of values(signals,'properties',256)) {
    const [key,version,...rest] = value.split('=')
    if (rest.length || (version!==undefined && !validVersion(version))) continue
    for (const rule of candidates((version?'numeric:':'object:')+key))
      observe(rule,'Window property · '+value,version)
  }
  for (const {rule,clue,version} of resolve([...matches.values()].flatMap(m=>[...m.values()]),core))
    record(rule,clue,version)
  return [...results.values()]
}
