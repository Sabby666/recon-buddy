import {extractCompany} from './company.js'
import {api} from './platform.js'
import {extraMarkers, runtimePaths, mergeFingerprints, inferredRelationships} from './fingerprints.js'
import { match } from './catalog.js'
import { markers, properties } from './signals.js'
import { hostname } from './settings.js'

// Chrome serializes these functions into separate execution worlds.
function collect(selectors) {
  const image = [], asset = [], script = [], style = [], frame = [], tag = []
  let limited = false
  const nodes = document.querySelectorAll('script[src],link[rel~="stylesheet"][href],img[src],iframe[src]')
  for (let i = 0; i < Math.min(nodes.length, 2500); i++) {
    try {
      const address = nodes[i].src || nodes[i].href
      if (typeof address !== 'string' || address.length > 8192) { limited = true; continue }
      const url = new URL(address)
      if (!/^https?:$/.test(url.protocol) || url.username || url.password) continue
      const resource = url.hostname + url.pathname
      if (resource.length > 1024) { limited = true; continue }
      if (nodes[i].localName === 'iframe' && /^\d{1,16}\.fls\.doubleclick\.net\/activityi;src=\d{1,16};/.test(resource)) {
        tag.push('Floodlight activity iframe')
        continue
      }
      asset.push(resource)
      if (nodes[i].localName === 'img') image.push(resource)
      if (nodes[i].localName === 'script') script.push(resource)
      if (nodes[i].localName === 'link') style.push(resource)
      if (nodes[i].localName === 'iframe') frame.push(resource)
      if (nodes[i].localName === 'script' && url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js' &&
          /^G-[A-Z0-9]{6,16}$/.test(url.searchParams.get('id'))) tag.push('gtag G-ID')
    } catch { continue }
  }
  const marker = selectors.filter(s => document.querySelector(s))
  const versioned = [
    ['[ng-version]','ng-version'],
    ['style[data-styled][data-styled-version]','data-styled-version']
  ]
  for (const [selector,attribute] of versioned) {
    const matches = document.querySelectorAll(selector)
    if (matches.length > 20) limited = true
    for (let i = 0; i < Math.min(matches.length,20); i++) {
      const v = matches[i].getAttribute(attribute)
      marker.push(selector + (/^\d{1,4}(?:\.\d{1,4}){1,3}$/.test(v) ? '=' + v : ''))
    }
  }
  const navigation = performance.getEntriesByType('navigation')[0]
  const metrics = navigation?.serverTiming || []
  const host = location.hostname.replace(/\.$/,'')
  const meta = document.querySelectorAll('meta[name="generator" i]')
  return {
    title: document.title.slice(0,200),
    limited: limited || nodes.length > 2500 || metrics.length > 32 || meta.length > 20,
    marker,
    host, site:[host], protocol:navigation?.nextHopProtocol === 'h3' ? ['h3'] : [],
    generator: Array.from({length:Math.min(20,meta.length)}, (_,i) => meta[i].content.slice(0,100).trim()),
    timing: metrics.slice(0,32).map(t => t.name).filter(name => /^cf(?:CacheStatus|Edge|Origin)$/i.test(name)),
    image, asset, script, style, frame, tag
  }
}

// Never call page methods, read accessors, stringify objects or return page objects.
function globals(fields,selected) {
  const hits = []
  let partial = false
  for (const [key,path] of fields) {
    try {
      const root = Object.getOwnPropertyDescriptor(window,key)
      if (!root || !root.value || !['object','function'].includes(typeof root.value)) continue
      let value = root.value
      if (path) {
        for (const part of path.split('.')) {
          if (value == null) break
          value = Object.getOwnPropertyDescriptor(value,part)?.value
        }
      }
      if (path && typeof value === 'string' && value.length <= 19 && /^\d{1,4}(?:\.\d{1,4}){1,3}$/.test(value))
        hits.push(key + '.' + path + '=' + value)
      else hits.push(key)
    } catch { partial = true }
  }
  // Presence and numeric version slots only. Do not enumerate window or call accessors.
  const properties = []
  for (const [key,numeric] of selected) {
    if (properties.length>=256) { partial = true; break }
    try {
      let value = window
      for (const part of key.split('.')) {
        if (value==null || !['object','function'].includes(typeof value)) {
          value = undefined
          break
        }
        value = Object.getOwnPropertyDescriptor(value,part)?.value
      }
      if (numeric) {
        if (typeof value==='string' && value.length<=19 && /^\d{1,4}(?:\.\d{1,4}){1,3}$/.test(value))
          properties.push(key+'='+value)
      } else if (value && ['object','function'].includes(typeof value)) properties.push(key)
    } catch { partial = true }
  }
  return {hits,partial,properties}
}

export async function scan(tabId, host) {
  const [page] = await api.scripting.executeScript({target:{tabId}, func:collect, args:[[...markers,...extraMarkers]]})
  if (!host || page.result.host !== host || hostname('https://' + host) !== host) throw Error()
  const gaps = page.result.limited ? ['Page sampling limit reached'] : []
  try {
    if (!page.documentId) throw Error()
    const [main] = await api.scripting.executeScript({
      target:{tabId,documentIds:[page.documentId]}, world:'MAIN', func:globals, args:[Object.entries(properties),runtimePaths.slice(0,5500)]
    })
    const {hits,partial} = main.result
    if (!Array.isArray(hits) || hits.length > Object.keys(properties).length ||
        !hits.every(x => typeof x === 'string' && x.length <= 64)) throw Error()
    page.result.global = hits
    const extra = main.result.properties ?? []
    if (!Array.isArray(extra) || extra.length>256 ||
        !extra.every(x=>typeof x==='string' && x.length<=110)) throw Error()
    page.result.properties = extra
    if (runtimePaths.length>5500) gaps.push('Property check limit reached')
    if (partial) gaps.push('Some window properties unavailable')
  } catch { gaps.push("Window properties unavailable") }
  let company
  try {
    if (!page.documentId) throw Error()
    const [entry] = await api.scripting.executeScript({
      target:{tabId,documentIds:[page.documentId]},func:extractCompany,args:[]
    })
    if (!Array.isArray(entry?.result?.fields)) throw Error()
    company = entry.result
  } catch { company = {fields:[],error:true} }
  const technologies = mergeFingerprints(page.result,match(page.result),gaps)
  return {
    host, company, title:page.result.title, timestamp:new Date().toISOString(),
    partial:gaps.length > 0, gaps, technologies, inferred:inferredRelationships(technologies),
    limitations:['Security response headers unavailable with current permissions.',
      'Top document only. Matches are best effort and cannot establish vulnerabilities.']
  }
}
