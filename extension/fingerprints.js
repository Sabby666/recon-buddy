import units from './fingerprint-index.js'
import {catalog,validVersion} from './catalog.js'

const names = new Map(catalog.map(t=>[t.name.toLowerCase(), t.name]))
for (const [alias, canonical] of [
  ['Vue.js','Vue'], ['Stripe','Stripe.js'], ['Google Sign-in','Google Identity Services'],
  ['Microsoft Advertising','Microsoft Advertising UET']
]) {
  if (names.has(canonical.toLowerCase())) names.set(alias.toLowerCase(),canonical)
}
const canonical = name => names.get(name.toLowerCase()) ?? name
const groups = new Map(), categories = new Map(), products = new Map()
const index = new Map(), counts = new Map()
export const importedNames = new Set()
export const extraMarkers = []
export const coverage = {active:0, excluded:0}

for (const unit of units) {
  if (unit.source === 'groups.json') groups.set(unit.id,unit.record.name)
  else if (unit.source === 'categories.json') categories.set(unit.id,unit.record.name)
  else {
    for (const [name,[cats,ids]] of Object.entries(unit.products)) {
      products.set(name,{categories:cats.map(c=>categories.get(c)),groups:ids.map(g=>groups.get(g))})
    }
    for (const [key,entries] of Object.entries(unit.index)) {
      for (const [,path] of entries) {
        const literal = key + '|' + path
        counts.set(literal,(counts.get(literal) || 0)+1)
      }
    }
  }
}

for (const {index:rules} of units) {
  for (const [key,entries] of Object.entries(rules ?? {})) {
    for (const [name,path,version,confidence] of entries) {
      // Shared clues cannot resolve identities. A tag loader alone does not establish GA.
      if (counts.get(key+'|'+path)>1 || (key.startsWith('script:') && /\.(?:js|css)$/.test(key)) ||
          key === 'script:googletagmanager.com' && path === '/gtag/js' ||
          name === 'PayPal' && key === 'script:paypalobjects.com') {
        coverage.excluded++
        continue
      }
      const product = canonical(name)
      if (!index.has(key)) index.set(key,[])
      index.get(key).push({name:product,path,version,confidence,...products.get(name)})
      importedNames.add(product)
      coverage.active++
    }
  }
}
for (const key of index.keys()) if (key.startsWith('marker:')) extraMarkers.push(key.slice(7))

function values(signals,type,limit) {
  const list = signals[type]
  return Array.isArray(list) ? list.slice(0,limit).filter(v=>typeof v==='string' &&
    v.length<=1024 && !/[\x00-\x1f?#]/.test(v)) : []
}

const union = (a,b) => [...new Set([...a,...b])].sort()

// All evidence comes from approved literals and bounded numeric captures.
export function mergeFingerprints(signals, core, gaps=[]) {
  const results = new Map(core.map(t=>[t.name,t]))
  let work = 0
  function record(rule, clue, version) {
    const {name,categories,groups,confidence} = rule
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
  for (const value of values(signals,'script',2500)) {
    const slash = value.indexOf('/')
    if (slash<1 || slash>253) continue
    const host = value.slice(0,slash), path = value.slice(slash)
    for (const rule of candidates('script:'+host)) {
      if (rule.path.endsWith('/') ? path.startsWith(rule.path) : path===rule.path)
        record(rule,'Script host · '+host+(rule.path==='/' ? '' : ' · '+rule.path))
    }
  }
  for (const value of values(signals,'generator',20)) {
    if (value.length>100) continue
    const split = value.lastIndexOf(' ')
    for (const key of new Set([value.toLowerCase(),value.slice(0,split).toLowerCase()])) {
      if (split<0 && key!==value.toLowerCase()) continue
      for (const rule of candidates('generator:'+key)) {
        const suffix = value.slice(split+1)
        const version = suffix.slice(rule.path.length)
        const exact = key===value.toLowerCase()
        if (rule.version && (exact || !suffix.startsWith(rule.path) || !validVersion(version))) continue
        if (!rule.version && !exact && !validVersion(suffix)) continue
        record(rule,'Generator · '+key+(rule.version ? ' '+rule.path+version : ''),rule.version ? version : null)
      }
    }
  }
  for (const selector of values(signals,'marker',256))
    for (const rule of candidates('marker:'+selector)) record(rule,'DOM · '+selector)
  for (const prop of values(signals,'global',32))
    for (const rule of candidates('global:'+prop)) record(rule,'Window property · '+prop)
  return [...results.values()]
}
