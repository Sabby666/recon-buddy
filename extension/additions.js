// Original rules. docs/catalog.md pairs each catalog name with a public source and fixtures.
// CDN paths are product filenames, never remote code or an instruction to fetch an asset.
const distributions = [
  ['core-js','Utilities','Supplies JavaScript compatibility features.','core-js','minified.js'],
  ['Clipboard.js','Utilities','Provides copy and cut controls.','clipboard.js','clipboard.min.js'],
  ['Moment Timezone','Utilities','Handles dates across time zones.','moment-timezone','moment-timezone.min.js'],
  ['Day.js','Utilities','Parses and formats dates.','dayjs','dayjs.min.js'],
  ['Luxon','Utilities','Models dates, times and intervals.','luxon','luxon.min.js'],
  ['Underscore.js','Utilities','Provides collection and function helpers.','underscore.js','underscore-min.js'],
  ['RxJS','Utilities','Models asynchronous event streams.','rxjs','rxjs.umd.min.js'],
  ['Backbone.js','Framework','Organizes client models and views.','backbone.js','backbone-min.js'],
  ['Knockout','Framework','Binds interface elements to observable data.','knockout','knockout-latest.js'],
  ['Ant Design','Components','Provides application interface components.','antd','antd.min.js'],
  ['Semantic UI','Components','Adds interactive interface components.','semantic-ui','semantic.min.js'],
  ['UIkit','Components','Provides responsive UI components.','uikit','js/uikit.min.js'],
  ['Materialize','CSS','Implements Material Design styling.','materialize','css/materialize.min.css'],
  ['Pure CSS','CSS','Provides layout and form styles.','pure','pure-min.css'],
  ['JSS','CSS','Generates stylesheets in JavaScript.','jss','jss.min.js'],
  ['TypeScript compiler','Developer tools','The browser compiler file is referenced. This does not establish the site’s source language.','typescript','typescript.min.js'],
  ['Popper','Components','Positions floating elements.','popper.js','umd/popper.min.js'],
  ['Tippy.js','Components','Adds tooltips and popovers.','tippy.js','tippy.umd.min.js'],
  ['Lightbox2','Media','Displays images in an overlay.','lightbox2','js/lightbox.min.js'],
  ['Slick','Components','Provides carousel controls.','slick-carousel','slick.min.js'],
  ['Masonry','Components','Arranges elements in a tiled layout.','masonry','masonry.pkgd.min.js'],
  ['PhotoSwipe','Media','Provides image gallery styles.','photoswipe','photoswipe.min.css'],
  ['Lottie','Media','Renders vector animations.','lottie-web','lottie.min.js'],
  ['Shaka Player','Video','Plays adaptive media streams.','shaka-player','shaka-player.compiled.js'],
  ['HLS.js','Video','Plays HTTP Live Streaming media.','hls.js','hls.min.js'],
  ['Howler.js','Audio','Controls browser audio playback.','howler','howler.min.js'],
  ['WaveSurfer.js','Audio','Draws interactive audio waveforms.','wavesurfer.js','wavesurfer.min.js'],
  ['Apache ECharts','Charts','Renders interactive charts.','echarts','echarts.min.js'],
  ['D3','Charts','Builds data visualizations.','d3','d3.min.js'],
  ['CodeMirror','Editors','Provides an in-page code editor.','codemirror','codemirror.min.js'],
  ['Ace','Editors','Provides source editing controls.','ace','ace.js'],
  ['TinyMCE','Editors','Provides visual text editing.','tinymce','tinymce.min.js'],
  ['Marked','Utilities','Converts Markdown to HTML.','marked','lib/marked.esm.js'],
  ['MathJax','Media','Typesets mathematics.','mathjax','startup.js'],
  ['Mapbox GL JS','Maps','Displays interactive vector maps.','mapbox-gl','mapbox-gl.js'],
  ['OpenLayers','Maps','Renders geospatial layers.','openlayers','index.js']
]

export function additions(cdnFiles, number, npmVersion) {
  // Version slots only occur in known release paths. A partial tag such as @2 is not a release.
  const release = (prefix,suffix) => new RegExp('^' + prefix + '(' + number + ')' + suffix + '$')
  const npm = (pkg,path) => new RegExp(
    '^(?:cdn\\.jsdelivr\\.net/npm|unpkg\\.com)/' + pkg +
    '(?:@' + npmVersion + ')?/' + path + '$')
  return [
    ...distributions.map(([name,family,description,pkg,path]) =>
      [name,family,description,cdnFiles(pkg,path)]),
    ['Zone.js','Utilities','Tracks asynchronous work in execution contexts.',{script:npm('zone\\.js','bundles/zone\\.umd(?:\\.min)?\\.js')}],
    ['Socket.IO','SDKs','Loads a real-time messaging client.',{script:[
      release('cdn\\.socket\\.io/','/socket\\.io(?:\\.esm)?(?:\\.min)?\\.js'),
      ...cdnFiles('socket.io','socket.io.js','socket.io.min.js').script]}],
    ['Ionic','Components','Loads the Ionic web components.',{script:npm('@ionic/core','dist/ionic/ionic\\.esm\\.js')}],
    ['styled-components','CSS','Generates component-scoped styles.',{
      ...cdnFiles('styled-components','styled-components.min.js'),
      marker:/^style\[data-styled\]\[data-styled-version\](?:=(\d{1,4}(?:\.\d{1,4}){1,3}))?$/}],
    ['Framer Motion','Components','Loads the animation library’s browser distribution.',{script:npm('framer-motion','dist/framer-motion\\.js')}],
    ['web-vitals','Performance','Measures user experience metrics.',{script:[
      npm('web-vitals','dist/web-vitals\\.iife\\.js'),...cdnFiles('web-vitals','web-vitals.js').script]}],
    ['KaTeX','Media','Typesets mathematical notation.',{
      script:[npm('katex','dist/katex(?:\\.min)?\\.js'),...cdnFiles('KaTeX','katex.min.js').script],
      style:npm('katex','dist/katex(?:\\.min)?\\.css')}],
    ['Plyr','Video','Provides media playback controls.',{script:[
      release('cdn\\.plyr\\.io/','/plyr\\.js'),...cdnFiles('plyr','plyr.min.js').script]}],
    ['Video.js','Video','Loads a browser video player.',{script:release('vjs\\.zencdn\\.net/','/video(?:\\.min)?\\.js')}],
    ['YouTube','Video','Embeds a YouTube player.',{frame:/^www\.youtube\.com\/embed\/(?=[\w-]{11}$)/}],
    ['Vimeo','Video','Embeds a Vimeo player.',{frame:/^player\.vimeo\.com\/video\/(?=\d{1,15}\/?$)/}],
    ['SoundCloud','Audio','Embeds the SoundCloud player.',{frame:/^w\.soundcloud\.com\/player\/$/}],
    ['Google Maps','Maps','Loads the Maps JavaScript API.',{script:/^maps\.googleapis\.com\/maps\/api\/js$/}],
    ['Google Fonts API','Fonts','References a Google Fonts stylesheet.',{style:/^fonts\.googleapis\.com\/css2?$/}],
    ['Open Graph','Metadata','Declares a title for shared links.',{marker:/^meta\[property="og:title"\]\[content\]$/}],
    ['Priority Hints','Performance','Explicitly sets a resource fetch priority.',{marker:/^(?:img|script|link)\[fetchpriority="(?:high|low|auto)" i\]$/}],
    ['HTTP/3','Transport','The browser reported h3 for this document navigation.',{protocol:/^h3$/}],
    ['Google Analytics 4','Analytics','The Google tag references a GA4 measurement ID.',{tag:/^gtag G-ID$/}],
    ['LogRocket','Analytics','Loads a session analytics client.',{script:/^cdn\.logr-in\.com\/LogRocket\.min\.js$/}],
    ['Facebook Pixel','Advertising','Loads Meta’s advertising event library.',{script:/^connect\.facebook\.net\/[a-z]{2}_[A-Z]{2}\/fbevents\.js$/}],
    ['LinkedIn Insight Tag','Advertising','Loads LinkedIn conversion analytics.',{script:/^snap\.licdn\.com\/li\.lms-analytics\/insight\.min\.js$/}],
    ['DoubleClick Floodlight','Advertising','References a Campaign Manager activity frame.',{tag:/^Floodlight activity iframe$/}],
    ['Microsoft Advertising UET','Advertising','Loads Universal Event Tracking.',{script:/^bat\.bing\.com\/bat\.js$/}],
    ['OpenAI Ads Measurement Pixel','Advertising','Loads the OpenAI campaign measurement SDK.',{script:/^bzrcdn\.openai\.com\/sdk\/oaiq\.min\.js$/}],
    ['Intercom','Support','Embeds the customer messenger.',{script:/^widget\.intercom\.io\/widget\/(?=[a-z0-9]{3,48}$)/}],
    ['Crisp','Support','Loads a customer chat widget.',{script:/^client\.crisp\.chat\/l\.js$/}],
    ['Zendesk','Support','Loads a customer service widget.',{script:/^static\.zdassets\.com\/ekr\/snippet\.js$/}],
    ['Firebase','SDKs','Loads the Firebase app SDK. Backend services are unknown.',{script:release('www\\.gstatic\\.com/firebasejs/','/firebase-app(?:-compat)?\\.js')}],
    ['Supabase','SDKs','Loads the Supabase browser client.',{script:new RegExp('^(?:cdn\\.jsdelivr\\.net/npm|unpkg\\.com)/@supabase/supabase-js@' + npmVersion + '$')}],
    ['AWS SDK for JavaScript','SDKs','Loads an AWS browser SDK. This does not identify the origin host.',{script:release('sdk\\.amazonaws\\.com/js/aws-sdk-','\\.min\\.js')}],
    ['Google Identity Services','Authentication','Loads Google sign-in components.',{script:/^accounts\.google\.com\/gsi\/client$/}],
    ['Auth0.js','Authentication','Loads the Auth0 browser client.',{script:release('cdn\\.auth0\\.com/js/auth0/','/auth0\\.min\\.js')}],
    ['Google reCAPTCHA','Verification','Loads Google’s verification widget.',{script:/^www\.google\.com\/recaptcha\/api\.js$/}],
    ['hCaptcha','Verification','Loads a human verification widget.',{script:/^js\.hcaptcha\.com\/1\/api\.js$/}],
    ['Cloudflare Turnstile','Verification','Loads the Turnstile widget.',{script:/^challenges\.cloudflare\.com\/turnstile\/v0\/api\.js$/}],
    ['unpkg','CDN','Serves a package resource.',{asset:/^unpkg\.com\//}],
    ['cdnjs','CDN','Serves a library resource.',{asset:/^cdnjs\.cloudflare\.com\/ajax\/libs\//}],
    ['Amazon S3','Cloud services','A resource references an AWS regional S3 endpoint.',{asset:/(?<=^[a-z0-9-]{3,63})\.s3\.[a-z]{2}-[a-z]{2,12}-\d\.amazonaws\.com\//}],
    ['Wix Media','CDN','A resource uses the Wix media service.',{asset:/^static\.wixstatic\.com\/media\//}],
    ['GitHub Pages','Hosting','Uses the default Pages domain.',{site:/\.github\.io$/}],
    ['Cloudflare Pages','Hosting','Uses a Pages deployment domain.',{site:/\.pages\.dev$/}],
    ['Netlify','Hosting','Uses a Netlify deployment domain.',{site:/\.netlify\.app$/}]
  ]
}
