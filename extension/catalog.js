import {properties} from './signals.js'

// Match only fixed fragments safe to retain. The first capture is always a version.
const number = String.raw`\d{1,4}(?:\.\d{1,4}){1,3}`
export const validVersion = value => typeof value === 'string' && /^\d{1,4}(?:\.\d{1,4}){1,3}$/.test(value)
const generator = product => new RegExp('^' + product + '\\b(?: v?(' + number + ')(?=\\s|$))?', 'i')
const file = (product, suffix = 'js') => new RegExp('/' + product + '(?:[-.](' + number + '))?(?:\\.min)?\\.' + suffix + '$','i')
const pack = product => new RegExp('/' + product + '@(' + number + ')/','i')

// Bind each version to its own product. Do not echo arbitrary property values.
function runtime(key) {
  const path = properties[key]
  const property = path ? '\\.' + path.replaceAll('.', '\\.') + '=(' + number + ')' : ''
  return new RegExp('^' + key + (path ? '(?:' + property + ')?' : '') + '$')
}

// Independent literal file rules, verified against the package listings linked in README.
// The file extension selects the signal. Records cannot supply regexes or arbitrary fields.
export function cdnFiles(pkg, ...files) {
  if (typeof pkg !== 'string' || pkg.length > 48 || !/^[a-z0-9][a-z0-9.-]*$/.test(pkg) ||
      pkg.includes('..') || !files.length || files.length > 8) return {}
  const patterns = {}
  for (const path of files) {
    if (typeof path !== 'string' || path.length > 80 || path.includes('..') ||
        !/^(?:[a-z0-9-]+\/)?[a-z0-9][a-z0-9.-]*\.(?:css|js)$/.test(path)) return {}
    const type = path.endsWith('.css') ? 'style' : 'script'
    const literal = value => value.replaceAll('.', '\\.')
    const prefix = '(?<=^cdnjs\\.cloudflare\\.com)/ajax/libs/'
    const rule = new RegExp(prefix + literal(pkg) + '/(' + number + ')/' + literal(path) + '$')
    patterns[type] ??= []
    patterns[type].push(rule)
  }
  return patterns
}

export const catalog = [
  ['WordPress','CMS','Manages site content.',{generator:generator('WordPress'), asset:/\/wp-(?:content|includes)\//i}],
  ['Drupal','CMS','Organizes and publishes content.',{generator:generator('Drupal'), global:runtime('Drupal')}],
  ['Joomla','CMS','Publishes articles and extensions.',{generator:generator('Joomla!?')}],
  ['Ghost','CMS','Publishes articles and newsletters.',{generator:generator('Ghost')}],
  ['Hugo','Site generator','Builds static pages.',{generator:generator('Hugo')}],
  ['Gatsby','Site generator','Builds React sites.',{generator:generator('Gatsby')}],
  ['MediaWiki','CMS','Publishes collaborative wiki pages.',{generator:generator('MediaWiki')}],
  ['TYPO3','CMS','Manages editorial content.',{generator:generator('TYPO3 CMS')}],
  ['Webflow','CMS','Publishes visually designed sites.',{generator:generator('Webflow'),marker:/^html\[data-wf-site\]\[data-wf-page\]$/}],
  ['Jekyll','Site generator','Builds static pages from templates.',{generator:generator('Jekyll')}],
  ['Docusaurus','Site generator','Builds documentation sites.',{generator:generator('Docusaurus')}],
  ['MkDocs','Site generator','Publishes Markdown documentation.',{generator:generator('MkDocs')}],
  ['Hexo','Site generator','Builds static blogs.',{generator:generator('Hexo')}],
  ['Astro','Site generator','Renders pages with optional interactive components.',{generator:generator('Astro'),marker:/^astro-island\[component-url\]$/}],
  ['AMP','Framework','Uses AMP page components.',{marker:/^html\[amp\]\[i-amphtml-version\]$/}],
  ['Shopify','Commerce','Powers storefronts and checkout.',{asset:/^cdn\.shopify\.com\//, global:runtime('Shopify')}],
  ['WooCommerce','Commerce','Adds shopping to WordPress.',{generator:generator('WooCommerce'),asset:/\/plugins\/woocommerce\//}],
  ['PrestaShop','Commerce','Manages products and orders.',{generator:generator('PrestaShop')}],
  ['Next.js','Framework','Renders and routes React pages.',{asset:/\/_next\/static\//, marker:/^#__NEXT_DATA__$/}],
  ['Nuxt','Framework','Renders and routes Vue pages.',{asset:/\/_nuxt\//, marker:/^#__NUXT_DATA__$/}],
  ['React','Library','Builds interfaces from components.',{global:runtime('React'), marker:/^\[data-reactroot\]$/,asset:[file('react'),pack('react'),/\/react-dom(?:\.min)?\.js$/,/\/react-dom\.(?:production\.min|development)\.js$/]}],
  ['Vue','Framework','Renders reactive interfaces.',{...cdnFiles('vue','vue.global.js','vue.global.prod.js'),global:runtime('Vue'),marker:/^\[data-v-app\]$/,asset:[pack('vue'),file('vue')]}],
  ['Angular','Framework','Structures client applications.',{marker:/^\[ng-version\](?:=(\d{1,4}(?:\.\d{1,4}){1,3}))?$/}],
  ['jQuery','Library','Simplifies DOM manipulation.',{...cdnFiles('jquery','jquery.min.js'),global:runtime('jQuery'),asset:[file('jquery'),pack('jquery')]}],
  ['Bootstrap','Library','Provides layout and UI styles.',{...cdnFiles('twitter-bootstrap','js/bootstrap.min.js'),asset:[file('bootstrap(?:\\.bundle)?','(?:css|js)'),pack('bootstrap')]}],
  ['Lodash','Library','Provides data utilities.',{asset:[file('lodash'),pack('lodash')]}],
  ['Alpine.js','Framework','Adds interactive behavior to HTML.',{asset:pack('alpinejs'),global:runtime('Alpine')}],
  ['Chart.js','Library','Draws interactive charts.',{asset:[pack('chart\\.js'),file('chart\\.umd')]}],
  ['Axios','Library','Makes HTTP requests from application code.',{script:[file('axios'),pack('axios')],global:runtime('axios')}],
  ['Moment.js','Library','Formats dates and times.',{script:[file('moment'),pack('moment')],global:runtime('moment')}],
  ['Handlebars','Library','Renders templates.',{script:[file('handlebars'),pack('handlebars')],global:runtime('Handlebars')}],
  ['Highcharts','Library','Renders interactive charts.',{script:[file('highcharts'),pack('highcharts')],global:runtime('Highcharts')}],
  ['htmx','Library','Updates page fragments through HTML attributes.',{script:[file('htmx'),pack('htmx\\.org')],global:runtime('htmx')}],
  ['Prism','Library','Highlights source code.',{script:pack('prismjs'),global:runtime('Prism')},'Medium'],
  ['Swiper','Library','Provides touch-enabled carousels.',{script:[file('swiper-bundle'),pack('swiper')],style:file('swiper-bundle','css')}],
  ['Bulma','Library','Provides CSS layout and component styles.',{style:[file('bulma','css'),pack('bulma')]}],
  ['Leaflet','Library','Displays interactive maps.',cdnFiles('leaflet','leaflet.js','leaflet.css')],
  ['Quill','Library','Provides a rich text editor.',cdnFiles('quill','quill.js','quill.min.js','quill.snow.css')],
  ['Highlight.js','Library','Highlights code examples.',cdnFiles('highlight.js','highlight.min.js')],
  ['Animate.css','Library','Provides CSS animations.',cdnFiles('animate.css','animate.min.css')],
  ['Font Awesome','Library','Displays scalable icons.',cdnFiles('font-awesome','css/all.min.css')],
  ['GSAP','Library','Animates interface elements.',cdnFiles('gsap','gsap.min.js')],
  ['SweetAlert2','Library','Displays modal dialogs.',cdnFiles('sweetalert2','sweetalert2.min.js')],
  ['Three.js','Library','Renders interactive 3D graphics.',cdnFiles('three.js','three.module.js','three.module.min.js')],
  ['Google Analytics','Analytics','Measures visits and events.',{asset:/^(?:www\.)?google-analytics\.com\/(?:analytics|ga)\.js$/,tag:/^gtag G-ID$/}],
  ['Google Tag Manager','Analytics','Loads configured marketing tags.',{asset:/^www\.googletagmanager\.com\/(?:gtm\.js|ns\.html)$/}],
  ['Plausible','Analytics','Measures page visits.',{asset:/^plausible\.io\/js\/script\.js$/}],
  ['Fathom Analytics','Analytics','Measures site traffic.',{script:/^cdn\.usefathom\.com\/script\.js$/}],
  ['Stripe.js','Payments','Provides browser payment components.',{script:/^js\.stripe\.com\/v3\/?$/}],
  ['PayPal SDK','Payments','Provides browser checkout components.',{script:/^www\.paypal\.com\/sdk\/js$/}],
  ['Cloudflare','CDN','May deliver or cache this page.',{timing:/^cf(?:CacheStatus|Edge|Origin)$/i,asset:/\/cdn-cgi\/scripts\//},'Medium'],
  ['Amazon CloudFront','CDN','May serve page resources.',{asset:/(?<=^[a-z0-9-]{1,63})\.cloudfront\.net\//,timing:/^cdn-(?:hit|miss)-cloudfront$/},'Medium'],
  ['jsDelivr','CDN','Delivers packaged resources.',{asset:/^cdn\.jsdelivr\.net\//},'Medium'],
  ['Vercel','Hosting','May provide hosting or performance tools.',{asset:/\/_vercel\/(?:insights|speed-insights)\//},'Medium']
].map(([name,category,description,patterns,confidence='High']) =>
  ({name,category,description,patterns,confidence}))

const labels = {
  generator:'Generator', asset:'Resource', global:'Window property',
  script:'Script', style:'Stylesheet', marker:'DOM', timing:'Server-Timing', tag:'Measurement tag'
}

export function match(signals) {
  const findings = []
  for (const {patterns,...info} of catalog) {
    const evidence = new Set(), versionSources = new Map()
    let nameOnly = true
    for (const [key,rules] of Object.entries(patterns)) {
      const alternatives = Array.isArray(rules) ? rules : [rules]
      if (!Array.isArray(signals[key])) continue
      for (const value of signals[key]) {
        if (typeof value !== 'string' || value.length > 1024) continue
        for (const rule of alternatives) {
          const hit = rule.exec(value)
          if (!hit) continue
          if (key !== 'global' || hit[1]) nameOnly = false
          const clue = labels[key] + ' · ' + hit[0]
          evidence.add(clue)
          if (validVersion(hit[1])) versionSources.set(clue,hit[1])
        }
      }
    }
    if (!evidence.size) continue
    // A standalone window name may just be a named DOM element.
    const clues = [...evidence].sort()
    findings.push({...info, confidence:nameOnly ? 'Medium' : info.confidence,
      versions:[...new Set(versionSources.values())].sort(), evidence:clues,
      versionEvidence:clues.filter(e => versionSources.has(e)).map(e =>
        ({version:versionSources.get(e), evidence:e}))})
  }
  return findings
}
