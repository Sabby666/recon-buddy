// Runs only in the isolated world of the already scanned document. No extension state.
export function extractCompany() {
  const fields = [], seen = new Set()
  let partial = false
  function bounded(list,limit) {
    if (list.length>limit) partial = true
    return Array.from({length:Math.min(limit,list.length)},(_,i)=>list[i])
  }
  const many = x => Array.isArray(x) ? bounded(x,8) : [x]
  function clean(s) {
    if (typeof s!=='string') return ''
    if (s.length>400) { partial=true; return '' }
    return !/[\x00-\x08\x0e-\x1f\u202a-\u202e]|(?:sk-|gsk_|AIza)[\w-]{10}/.test(s)
      ? s.trim().replace(/\s+/g,' ') : ''
  }
  const roleMailbox = /^(?:info|contact|hello|sales|help|office|support|press|business|enquiries|service|admin)@/i
  const email = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,120}\.[a-z]{2,24}$/i
  const phone = /^\+?[\d(][\d. ()-]{5,24}\d$/
  const digits = s=>s.replace(/\D/g,'')
  function add(kind,raw,source) {
    let value = clean(raw)
    if (!value) return
    if (value.length>(kind==='Description'?320:200)) { partial=true; return }
    if (kind==='Email') {
      if (!email.test(value) || value.includes('..')) return
      value = value.toLowerCase()
    } else if (kind==='Phone') {
      if (!phone.test(value) || !/^\d{7,15}$/.test(digits(value))) return
      value = (value.startsWith('+')?'+':'')+digits(value)
    } else if (!['Social','Website','Contact page'].includes(kind) &&
      /@|https?:|www\.|(?:\d[ ().+-]*){7}|\b(?:street|avenue|road|boulevard|address)\b/i.test(value) && kind!=='Address') return
    if (kind==='Address' && /@|https?:|(?:\d[ ().+-]*){9}/i.test(value)) return
    const key = kind+'|'+(kind==='Phone'?digits(value):/^https?:/.test(value)?value:value.toLowerCase())
    if (seen.has(key)) return
    if (fields.length>=48 || fields.filter(f=>f.kind===kind).length>=10) { partial=true; return }
    fields.push({kind,value,source})
    seen.add(key)
  }
  function link(raw,source,role) {
    if (!clean(raw) || raw.length>350 || /[\s\\]/.test(raw)) return
    let u
    try { u = new URL(raw,location.href) } catch { return }
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port ||
        !/^[a-z0-9.-]+\.[a-z]{2,24}$/.test(u.hostname) || /\.(local|internal|lan|localhost)$/.test(u.hostname) ||
        !/^\/[\w./@~-]{0,140}$/.test(u.pathname)) return
    const host = u.hostname.replace(/^(www|m)\./,'')
    const path = u.pathname.replace(/\/$/,'')
    const social = {
      'linkedin.com':['LinkedIn',/^\/(?:company|school|showcase)\/[\w.-]+$/],
      'facebook.com':['Facebook',/^\/[\w.-]+$/],
      'instagram.com':['Instagram',/^\/[\w.]+$/],
      'youtube.com':['YouTube',/^\/(?:@[\w.-]+|(?:channel|user|c)\/[\w.-]+)$/],
      'x.com':['X',/^\/\w{1,15}$/], 'twitter.com':['X',/^\/\w{1,15}$/],
      'github.com':['GitHub',/^\/[a-z0-9-]{1,39}$/i]
    }[host]
    if (social) {
      if (social[1].test(path) && !/^\/(?:share|sharer|sharer\.php|profile\.php|intent|login|about|reel|explore|stories|home|watch|search|settings|p|events|groups|marketplace|orgs|topics|issues|features|pricing|signup|accounts|privacy|help|pages|status|hashtag|i)$/i.test(path))
        add('Social','https://'+(host==='twitter.com'?'x.com':host)+path,social[0]+' profile · '+source)
      return
    }
    if (role==='website' && !/@|(?:token|reset|account|admin|login|private)|(?:\d[-.]*){7}/i.test(path))
      add('Website',u.origin+path,source)
    else if (role==='contact' && u.origin===location.origin &&
      /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:contact(?:-?us)?|get-in-touch|support|kontakt)(?:\.html?)?$/i.test(path))
      add('Contact page',u.origin+path,source)
  }
  function contacts(obj,source) {
    for (const value of many(obj.email)) if (typeof value==='string') add('Email',value.replace(/^mailto:/i,''),source)
    for (const value of many(obj.telephone)) if (typeof value==='string') add('Phone',value.replace(/^tel:/i,''),source)
  }
  const types = new Set(['Organization','LocalBusiness','Corporation','Store','Restaurant','ProfessionalService',
    'EducationalOrganization','NGO','MedicalOrganization','GovernmentOrganization','NewsMediaOrganization','Hotel'])
  let budget=196608, remaining=80
  function schema(obj,depth=0) {
    if (depth>4 || --remaining<0) { partial=true; return }
    if (Array.isArray(obj)) { for (const entry of bounded(obj,24)) schema(entry,depth+1); return }
    if (!obj || typeof obj!=='object') return
    const kinds = many(obj['@type']).map(clean).map(t=>t.replace(/^https?:\/\/schema.org\//,''))
    if (kinds.includes('Person') || (typeof obj['@context']==='string' && !/^https?:\/\/schema\.org\/?$/i.test(obj['@context']))) return
    const type = kinds.find(t=>types.has(t))
    if (type) {
      const source = 'JSON-LD '+type
      add('Name',obj.name,source)
      add('Name',obj.legalName,source)
      add('Type',type,source)
      add('Description',obj.description,source)
      contacts(obj,source)
      for (const cp of many(obj.contactPoint))
        if (cp?.['@type']==='ContactPoint' && !cp.name) contacts(cp,source+' contact point')
      for (const addr of many(obj.address)) {
        if (typeof addr==='string') add('Address',addr,source)
        else if (addr && (!addr['@type'] || addr['@type']==='PostalAddress')) {
          const parts = [addr.streetAddress,addr.addressLocality,addr.addressRegion,addr.postalCode,
            addr.addressCountry?.name ?? addr.addressCountry].map(clean).filter(Boolean)
          if (parts.length>=2) add('Address',parts.join(', '),source)
        }
      }
      if (typeof obj.url==='string' && /^https?:\/\//i.test(obj.url)) link(obj.url,source,'website')
      for (const url of many(obj.sameAs)) link(url,source)
    }
    if (obj['@graph']) schema(obj['@graph'],depth+1)
    if (kinds.some(t=>['WebSite','WebPage','Article'].includes(t)) && obj.publisher)
      schema(obj.publisher,depth+1)
  }
  for (const script of bounded(document.querySelectorAll('script[type="application/ld+json" i]'),12)) {
    const text = script.textContent
    if (!text || text.length>65536 || text.length>budget) { partial=true; continue }
    budget-=text.length
    try { schema(JSON.parse(text)) } catch { partial=true }
  }
  for (const meta of bounded(document.querySelectorAll('meta[property="og:site_name" i],meta[property="og:url" i]'),8)) {
    if (meta.getAttribute('property').toLowerCase()==='og:site_name') add('Name',meta.content,'Open Graph site name')
    else if (/^https?:\/\/[^/]+\/?$/i.test(meta.content)) link(meta.content,'Open Graph site URL','website')
  }

  const region='footer,address,[role="contentinfo"],[id="contact" i],.contact,.contact-info,[itemtype$="/Organization"],[itemtype$="/LocalBusiness"]'
  function publicNode(el) {
    if (el.closest('[hidden],[inert],[aria-hidden="true"],[data-private],form,article,[contenteditable],[itemtype$="/Person"],.author,.profile,.team-member,.account,.private')) return false
    if (typeof el.checkVisibility==='function')
      return el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true,opacityProperty:true,visibilityProperty:true})
    return el.getClientRects().length>0 && getComputedStyle(el).visibility==='visible'
  }
  for (const a of bounded(document.querySelectorAll('a[href]'),350)) {
    const href=a.getAttribute('href')
    if (!href || href.length>350 || !publicNode(a)) continue
    const publicArea = a.closest(region+',header,nav') || /^\/(?:contact(?:-?us)?|support)\/?$/i.test(location.pathname)
    if (/^(mailto|tel):/i.test(href)) {
      const mail = /^mailto:/i.test(href)
      if (!publicArea && !(mail && roleMailbox.test(href.slice(7)))) continue
      add(mail?'Email':'Phone',href.replace(/^[^:]+:/,'').split(/[?#]/,1)[0],mail?'mailto link':'tel link')
    } else if (publicArea) {
      if (href==='/' || href===location.origin+'/') link(href,'Home link','website')
      else link(href,'Page link','contact')
    } else if (/contact|support|kontakt|get-in-touch/i.test(href)) {
      try {
        if (new URL(href,location.href).origin===location.origin) link(href,'Page link','contact')
      } catch { continue }
    }
  }
  // Never read the whole document, form fields or arbitrary ancestor text.
  let textBudget=8192
  for (const area of bounded(document.querySelectorAll(region),12)) {
    if (!publicNode(area)) continue
    const walker = document.createTreeWalker(area,4)
    let count=0, node
    while ((node=walker.nextNode())) {
      if (++count>100 || textBudget<=0) {partial=true; break}
      if (node.length>512) {partial=true; continue}
      const parent=node.parentElement
      if (!parent || parent.closest('script,style,template,textarea,a,button,noscript') || !publicNode(parent)) continue
      const text = node.data.trim()
      textBudget-=text.length
      const org = parent.closest('[itemtype$="/Organization"],[itemtype$="/LocalBusiness"]')
      if (org && parent.getAttribute('itemprop')==='name') add('Name',text,'Organization markup')
      if (org && parent.getAttribute('itemprop')==='address') add('Address',text,'Organization address')
      for (const match of text.matchAll(/\b(?:info|contact|hello|sales|help|office|support|press|business|enquiries|service|admin)@[\w.-]{1,120}\.[a-z]{2,24}\b/gi))
        add('Email',match[0],'Public contact text')
      const number = text.match(/^(?:tel(?:ephone)?|phone|office|call us)\s*[:. -]?\s*(\+?[\d(][\d ()-]{5,24}\d)$/i)
      if (number) add('Phone',number[1],'Labeled contact text')
    }
  }
  return {fields,partial}
}

export function companyExport(company,excluded) {
  return {partial:company.partial,notice:'Page evidence only. Not independently verified.',
    fields:company.fields.filter(f=>!excluded.includes(f.kind))}
}
