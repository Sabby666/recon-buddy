import {extraMarkers, mergeFingerprints} from './fingerprints.js'
import { match } from './catalog.js'
import { markers, properties } from './signals.js'
import { hostname } from './settings.js'

// Chrome serializes these functions into separate execution worlds.
function collect(selectors) {
  const asset = [], script = [], style = [], tag = []
  let limited = false
  const nodes = document.querySelectorAll('script[src],link[rel~="stylesheet"][href],img[src],iframe[src]')
  for (let i = 0; i < Math.min(nodes.length, 2500); i++) {
    try {
      const url = new URL(nodes[i].src || nodes[i].href)
      if (!/^https?:$/.test(url.protocol)) continue
      const resource = url.hostname + url.pathname
      if (resource.length > 1024) limited = true
      else {
        asset.push(resource)
        if (nodes[i].localName === 'script') script.push(resource)
        if (nodes[i].localName === 'link') style.push(resource)
      }
      if (nodes[i].localName === 'script' && url.hostname === 'www.googletagmanager.com' && url.pathname === '/gtag/js' &&
          /^G-[A-Z0-9]{1,32}$/.test(url.searchParams.get('id'))) tag.push('gtag G-ID')
    } catch { continue }
  }
  const marker = selectors.filter(s => document.querySelector(s))
  const angular = document.querySelectorAll('[ng-version]')
  for (let i = 0; i < Math.min(angular.length, 20); i++) {
    const v = angular[i].getAttribute('ng-version')
    marker.push('[ng-version]' + (/^\d{1,4}(?:\.\d{1,4}){1,3}$/.test(v) ? '=' + v : ''))
  }
  const meta = document.querySelectorAll('meta[name="generator" i]')
  return {
    title: document.title.slice(0,200),
    limited: limited || nodes.length > 2500 || angular.length > 20 || meta.length > 20,
    marker,
    host: location.hostname.replace(/\.$/,''),
    generator: Array.from({length:Math.min(20,meta.length)}, (_,i) => meta[i].content.trim().slice(0,100)),
    timing: performance.getEntriesByType('navigation')[0]?.serverTiming?.map(t => t.name) || [],
    asset, script, style, tag
  }
}

// Never call page methods, read accessors, stringify objects or return page objects.
function globals(fields) {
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
      if (path && typeof value === 'string' && /^\d{1,4}(?:\.\d{1,4}){1,3}$/.test(value))
        hits.push(key + '.' + path + '=' + value)
      else hits.push(key)
    } catch { partial = true }
  }
  return {hits,partial}
}

export async function scan(tabId, host) {
  const [page] = await chrome.scripting.executeScript({target:{tabId}, func:collect, args:[[...markers,...extraMarkers]]})
  if (!host || page.result.host !== host || hostname('https://' + host) !== host) throw Error()
  const gaps = page.result.limited ? ['Page sampling limit reached'] : []
  try {
    const [main] = await chrome.scripting.executeScript({
      target:{tabId,documentIds:[page.documentId]}, world:'MAIN', func:globals, args:[Object.entries(properties)]
    })
    const {hits,partial} = main.result
    if (!Array.isArray(hits) || hits.length > Object.keys(properties).length ||
        !hits.every(x => typeof x === 'string' && x.length <= 64)) throw Error()
    page.result.global = hits
    if (partial) gaps.push('Some window properties unavailable')
  } catch { gaps.push("Window properties unavailable") }
  const technologies = mergeFingerprints(page.result,match(page.result),gaps)
  return {
    host, title:page.result.title, timestamp:new Date().toISOString(),
    partial:gaps.length > 0, gaps, technologies,
    limitations:['Security response headers unavailable with current permissions.',
      'Top document only. Matches are best effort and cannot establish vulnerabilities.']
  }
}
