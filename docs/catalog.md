# Evidence index

Each link points to a public reference for a product signal. These are independent, synthetic test cases for the local rules. Version 3.2.1 is a test value and makes no claim about available releases. The near miss must not identify the named product. It may still identify a CDN.

The offline suite reads these rows. Each entry uses the catalog name as its key. Script, stylesheet, frame and asset examples use normalized host plus path. Tags are fixed labels produced after checking the corresponding element. The transport rule checks the [HTTP/3 ALPN identifier](https://www.rfc-editor.org/rfc/rfc9114.html#section-3.1) on the top navigation only. No reference is opened by the extension.

| Product and reference | Category | Signal | Match | Near miss |
| --- | --- | --- | --- | --- |
| [Ace](https://cdnjs.com/libraries/ace) | Editors | script | `cdnjs.cloudflare.com/ajax/libs/ace/3.2.1/ace.js` | `cdnjs.cloudflare.com/ajax/libs/ace/3.2.1/ace.js.map` |
| [Alpine.js](https://cdnjs.com/libraries/alpinejs) | Framework | script | `cdnjs.cloudflare.com/ajax/libs/alpinejs/3.2.1/cdn.js` | `cdnjs.cloudflare.com/ajax/libs/alpinejs/3.2.1/cdn.js.map` |
| [Amazon CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/LinkFormat.html) | CDN | asset | `demo.cloudfront.net/a` | `demo.cloudfront.net.example/a` |
| [Amazon S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/VirtualHosting.html) | Cloud services | asset | `example.s3.us-west-2.amazonaws.com/image` | `example.s3.us-west-2.amazonaws.com.test/image` |
| [AMP](https://amp.dev/documentation/guides-and-tutorials/optimize-and-measure/amp-optimizer-guide/explainer) | Framework | marker | `html[amp][i-amphtml-version]` | `html[amp]` |
| [Angular](https://github.com/angular/angular/issues/64916) | Framework | marker | `[ng-version]=3.2.1` | `[ng-version]=3.2.1-rc` |
| [Animate.css](https://cdnjs.com/libraries/animate.css) | CSS | style | `cdnjs.cloudflare.com/ajax/libs/animate.css/3.2.1/animate.min.css` | `cdnjs.cloudflare.com/ajax/libs/animate.css/3.2.1/animate.min.css.map` |
| [Ant Design](https://cdnjs.com/libraries/antd) | Components | script | `cdnjs.cloudflare.com/ajax/libs/antd/3.2.1/antd.min.js` | `cdnjs.cloudflare.com/ajax/libs/antd/3.2.1/antd.min.js.map` |
| [Apache ECharts](https://cdnjs.com/libraries/echarts) | Charts | script | `cdnjs.cloudflare.com/ajax/libs/echarts/3.2.1/echarts.min.js` | `cdnjs.cloudflare.com/ajax/libs/echarts/3.2.1/echarts.min.js.map` |
| [Astro](https://v5.docs.astro.build/en/reference/api-reference/) | Site generator | generator | `Astro v3.2.1` | `Astrology` |
| [Auth0.js](https://auth0.com/docs/libraries/auth0js) | Authentication | script | `cdn.auth0.com/js/auth0/3.2.1/auth0.min.js` | `cdn.auth0.com/js/auth0/3.2.1/auth0-react.js` |
| [AWS SDK for JavaScript](https://docs.aws.amazon.com/sdk-for-javascript/v2/developer-guide/loading-the-jssdk.html) | SDKs | script | `sdk.amazonaws.com/js/aws-sdk-3.2.1.min.js` | `sdk.amazonaws.com/js/aws-sdk-latest.min.js` |
| [Axios](https://cdnjs.com/libraries/axios) | Library | script | `cdnjs.cloudflare.com/ajax/libs/axios/3.2.1/axios.min.js` | `cdnjs.cloudflare.com/ajax/libs/axios/3.2.1/axios.min.js.map` |
| [Backbone.js](https://cdnjs.com/libraries/backbone.js) | Framework | script | `cdnjs.cloudflare.com/ajax/libs/backbone.js/3.2.1/backbone-min.js` | `cdnjs.cloudflare.com/ajax/libs/backbone.js/3.2.1/backbone-min.js.map` |
| [Bootstrap](https://cdnjs.com/libraries/twitter-bootstrap) | CSS | script | `cdnjs.cloudflare.com/ajax/libs/twitter-bootstrap/3.2.1/js/bootstrap.min.js` | `cdnjs.cloudflare.com/ajax/libs/twitter-bootstrap/3.2.1/js/bootstrap.min.js.map` |
| [Bulma](https://cdnjs.com/libraries/bulma) | CSS | style | `cdnjs.cloudflare.com/ajax/libs/bulma/3.2.1/css/bulma.min.css` | `cdnjs.cloudflare.com/ajax/libs/bulma/3.2.1/css/bulma.min.css.map` |
| [cdnjs](https://cdnjs.com/libraries/jquery) | CDN | asset | `cdnjs.cloudflare.com/ajax/libs/test` | `cdnjs.cloudflare.com/demo` |
| [Chart.js](https://cdnjs.com/libraries/Chart.js) | Charts | script | `cdnjs.cloudflare.com/ajax/libs/Chart.js/3.2.1/chart.min.js` | `cdnjs.cloudflare.com/ajax/libs/Chart.js/3.2.1/chart.min.js.map` |
| [Clipboard.js](https://cdnjs.com/libraries/clipboard.js) | Utilities | script | `cdnjs.cloudflare.com/ajax/libs/clipboard.js/3.2.1/clipboard.min.js` | `cdnjs.cloudflare.com/ajax/libs/clipboard.js/3.2.1/clipboard.min.js.map` |
| [Cloudflare](https://developers.cloudflare.com/fundamentals/reference/cdn-cgi-endpoint/) | CDN | asset | `site.test/cdn-cgi/scripts/app.js` | `site.test/cdn-cgi/scripts2/a` |
| [Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/direct-upload/) | Hosting | site | `demo.pages.dev` | `demo.pages.dev.test` |
| [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/) | Verification | script | `challenges.cloudflare.com/turnstile/v0/api.js` | `challenges.cloudflare.com/turnstile/v0/api.json` |
| [CodeMirror](https://cdnjs.com/libraries/codemirror) | Editors | script | `cdnjs.cloudflare.com/ajax/libs/codemirror/3.2.1/codemirror.min.js` | `cdnjs.cloudflare.com/ajax/libs/codemirror/3.2.1/codemirror.min.js.map` |
| [core-js](https://cdnjs.com/libraries/core-js) | Utilities | script | `cdnjs.cloudflare.com/ajax/libs/core-js/3.2.1/minified.js` | `cdnjs.cloudflare.com/ajax/libs/core-js/3.2.1/minified.js.map` |
| [Crisp](https://help.crisp.chat/en/article/how-to-troubleshoot-chatbox-visibility-issues-7v450s/) | Support | script | `client.crisp.chat/l.js` | `client.crisp.chat/a.js` |
| [D3](https://cdnjs.com/libraries/d3) | Charts | script | `cdnjs.cloudflare.com/ajax/libs/d3/3.2.1/d3.min.js` | `cdnjs.cloudflare.com/ajax/libs/d3/3.2.1/d3.min.js.map` |
| [Day.js](https://cdnjs.com/libraries/dayjs) | Utilities | script | `cdnjs.cloudflare.com/ajax/libs/dayjs/3.2.1/dayjs.min.js` | `cdnjs.cloudflare.com/ajax/libs/dayjs/3.2.1/dayjs.min.js.map` |
| [Docusaurus](https://github.com/Flipkart/fk-api-platform-docs/blob/gh-pages/docs/category/mp-api-2.0.0.html) | Site generator | generator | `Docusaurus v3.2.1` | `DocusaurusTheme` |
| [DoubleClick Floodlight](https://support.google.com/campaignmanager/answer/2823450?hl=en) | Advertising | tag | `Floodlight activity iframe` | `Floodlight iframe` |
| [Drupal](https://api.drupal.org/api/drupal/includes%21common.inc/function/_drupal_default_html_head/7.x) | CMS | generator | `Drupal 3.2.1` | `DrupalKit` |
| [Eleventy](https://github.com/11ty/buildawesome/issues/2293) | Site generator | generator | `Eleventy v3.2.1` | `EleventyPlus v3.2.1` |
| [Facebook Pixel](https://github.com/facebookincubator/Facebook-Pixel-for-Wordpress/blob/main/core/class-facebookpixel.php) | Advertising | script | `connect.facebook.net/en_US/fbevents.js` | `connect.facebook.net/en_US/sdk.js` |
| [Fathom Analytics](https://usefathom.com/docs/script/embed) | Analytics | script | `cdn.usefathom.com/script.js` | `cdn.usefathom.com/other.js` |
| [Firebase](https://firebase.google.com/docs/web/alt-setup) | SDKs | script | `www.gstatic.com/firebasejs/3.2.1/firebase-app.js` | `www.gstatic.com/firebasejs/3.2.1/not-app.js` |
| [Font Awesome](https://cdnjs.com/libraries/font-awesome) | Fonts | style | `cdnjs.cloudflare.com/ajax/libs/font-awesome/3.2.1/css/all.min.css` | `cdnjs.cloudflare.com/ajax/libs/font-awesome/3.2.1/css/all.min.css.map` |
| [Framer Motion](https://app.unpkg.com/framer-motion%4011.3.19/files/dist) | Components | script | `unpkg.com/framer-motion@3.2.1/dist/framer-motion.js` | `unpkg.com/motion@3.2.1/dist/framer-motion.js` |
| [Gatsby](https://github.com/gatsbyjs/gatsby/issues/22908) | Site generator | generator | `Gatsby 3.2.1` | `GatsbyCloud` |
| [Ghost](https://forum.ghost.org/t/remove-generator-meta-tag/14955) | CMS | generator | `Ghost 3.2.1` | `Ghostwriter` |
| [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) | Hosting | site | `demo.github.io` | `demo.github.io.test` |
| [Google Analytics](https://codelabs.developers.google.com/codelabs/accelerated-mobile-pages-advanced/index.html) | Analytics | script | `www.google-analytics.com/analytics.js` | `www.google-analytics.com/a.js` |
| [Google Analytics 4](https://developers.google.com/analytics/devguides/collection/ga4/events?client_type=gtag) | Analytics | tag | `gtag G-ID` | `gtag AW-ID` |
| [Google Fonts API](https://developers.google.com/fonts/docs/css2) | Fonts | style | `fonts.googleapis.com/css2` | `fonts.googleapis.com/css20` |
| [Google Identity Services](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) | Authentication | script | `accounts.google.com/gsi/client` | `accounts.google.com/gsi/client2` |
| [Google Maps](https://developers.google.com/maps/documentation/javascript/load-maps-js-api) | Maps | script | `maps.googleapis.com/maps/api/js` | `maps.googleapis.com/maps/api/staticmap` |
| [Google reCAPTCHA](https://developers.google.com/recaptcha/docs/display) | Verification | script | `www.google.com/recaptcha/api.js` | `www.google.com/recaptcha/api.js.map` |
| [Google Tag Manager](https://developers.google.com/tag-platform/tag-manager/protocol-relative-url) | Tag management | script | `www.googletagmanager.com/gtm.js` | `www.googletagmanager.com/gtag/js` |
| [GSAP](https://cdnjs.com/libraries/gsap) | Media | script | `cdnjs.cloudflare.com/ajax/libs/gsap/3.2.1/gsap.min.js` | `cdnjs.cloudflare.com/ajax/libs/gsap/3.2.1/gsap.min.js.map` |
| [Handlebars](https://cdnjs.com/libraries/handlebars.js) | Library | script | `cdnjs.cloudflare.com/ajax/libs/handlebars.js/3.2.1/handlebars.min.js` | `cdnjs.cloudflare.com/ajax/libs/handlebars.js/3.2.1/handlebars.min.js.map` |
| [hCaptcha](https://docs.hcaptcha.com/) | Verification | script | `js.hcaptcha.com/1/api.js` | `js.hcaptcha.com/1/api.json` |
| [Hexo](https://github.com/Hojondo/hojondo.github.io/blob/master/index.html) | Site generator | generator | `Hexo 3.2.1` | `Hexos` |
| [Highcharts](https://cdnjs.com/libraries/highcharts) | Charts | script | `cdnjs.cloudflare.com/ajax/libs/highcharts/3.2.1/highcharts.js` | `cdnjs.cloudflare.com/ajax/libs/highcharts/3.2.1/highcharts.js.map` |
| [Highlight.js](https://cdnjs.com/libraries/highlight.js) | Library | script | `cdnjs.cloudflare.com/ajax/libs/highlight.js/3.2.1/highlight.min.js` | `cdnjs.cloudflare.com/ajax/libs/highlight.js/3.2.1/highlight.min.js.map` |
| [Grav](https://github.com/getgrav/grav/issues/700) | CMS | generator | `GravCMS` | `GravCMSPlus` |
| [HLS.js](https://cdnjs.com/libraries/hls.js) | Video | script | `cdnjs.cloudflare.com/ajax/libs/hls.js/3.2.1/hls.min.js` | `cdnjs.cloudflare.com/ajax/libs/hls.js/3.2.1/hls.min.js.map` |
| [Howler.js](https://cdnjs.com/libraries/howler) | Audio | script | `cdnjs.cloudflare.com/ajax/libs/howler/3.2.1/howler.min.js` | `cdnjs.cloudflare.com/ajax/libs/howler/3.2.1/howler.min.js.map` |
| [htmx](https://cdnjs.com/libraries/htmx) | Library | script | `cdnjs.cloudflare.com/ajax/libs/htmx/3.2.1/htmx.min.js` | `cdnjs.cloudflare.com/ajax/libs/htmx/3.2.1/htmx.min.js.map` |
| [HTTP/3](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming/nextHopProtocol) | Transport | protocol | `h3` | `h2` |
| [Hugo](https://gohugo.io/functions/hugo/generator/) | Site generator | generator | `Hugo 3.2.1` | `Hugobox` |
| [Intercom](https://developers.intercom.com/installing-intercom/web/installation) | Support | script | `widget.intercom.io/widget/demo` | `widget.intercom.io/widgets/demo` |
| [Ionic](https://ionicframework.com/docs/intro/cdn) | Components | script | `cdn.jsdelivr.net/npm/@ionic/core@3.2.1/dist/ionic/ionic.esm.js` | `cdn.jsdelivr.net/npm/@ionic/core/dist/a.js` |
| [Jekyll](https://github.com/jekyll/jekyll-seo-tag/blob/master/lib/template.html) | Site generator | generator | `Jekyll v3.2.1` | `JekyllPlus` |
| [Joomla](https://forum.joomla.org/viewtopic.php?t=620110) | CMS | generator | `Joomla! 3.2.1` | `Joomlas` |
| [jQuery](https://cdnjs.com/libraries/jquery) | Library | script | `cdnjs.cloudflare.com/ajax/libs/jquery/3.2.1/jquery.min.js` | `cdnjs.cloudflare.com/ajax/libs/jquery/3.2.1/jquery.min.js.map` |
| [jsDelivr](https://www.jsdelivr.com/) | CDN | asset | `cdn.jsdelivr.net/npm/app` | `xcdn.jsdelivr.net/npm/app` |
| [JSS](https://cdnjs.com/libraries/jss) | CSS | script | `cdnjs.cloudflare.com/ajax/libs/jss/3.2.1/jss.min.js` | `cdnjs.cloudflare.com/ajax/libs/jss/3.2.1/jss.min.js.map` |
| [KaTeX](https://katex.org/docs/browser.html) | Media | style | `cdn.jsdelivr.net/npm/katex@3.2.1/dist/katex.min.css` | `cdn.jsdelivr.net/npm/katex@3.2.1/dist/main.css` |
| [Knockout](https://cdnjs.com/libraries/knockout) | Framework | script | `cdnjs.cloudflare.com/ajax/libs/knockout/3.2.1/knockout-latest.js` | `cdnjs.cloudflare.com/ajax/libs/knockout/3.2.1/knockout-latest.js.map` |
| [Leaflet](https://cdnjs.com/libraries/leaflet) | Maps | script | `cdnjs.cloudflare.com/ajax/libs/leaflet/3.2.1/leaflet.js` | `cdnjs.cloudflare.com/ajax/libs/leaflet/3.2.1/leaflet.js.map` |
| [Lightbox2](https://cdnjs.com/libraries/lightbox2) | Media | script | `cdnjs.cloudflare.com/ajax/libs/lightbox2/3.2.1/js/lightbox.min.js` | `cdnjs.cloudflare.com/ajax/libs/lightbox2/3.2.1/js/lightbox.min.js.map` |
| [LinkedIn Insight Tag](https://business.linkedin.com/content/dam/lem/business/en/advertise/ads/targeting/linkedIn-matched-audiences-final.pdf#page=13) | Advertising | script | `snap.licdn.com/li.lms-analytics/insight.min.js` | `snap.licdn.com/li.lms-analytics/insight.min.json` |
| [Lodash](https://cdnjs.com/libraries/lodash.js) | Library | script | `cdnjs.cloudflare.com/ajax/libs/lodash.js/3.2.1/lodash.min.js` | `cdnjs.cloudflare.com/ajax/libs/lodash.js/3.2.1/lodash.min.js.map` |
| [LogRocket](https://docs.logrocket.com/docs/quickstart) | Analytics | script | `cdn.logr-in.com/LogRocket.min.js` | `cdn.logr-in.com/demo.js` |
| [Lottie](https://cdnjs.com/libraries/lottie-web) | Media | script | `cdnjs.cloudflare.com/ajax/libs/lottie-web/3.2.1/lottie.min.js` | `cdnjs.cloudflare.com/ajax/libs/lottie-web/3.2.1/lottie.min.js.map` |
| [Luxon](https://cdnjs.com/libraries/luxon) | Utilities | script | `cdnjs.cloudflare.com/ajax/libs/luxon/3.2.1/luxon.min.js` | `cdnjs.cloudflare.com/ajax/libs/luxon/3.2.1/luxon.min.js.map` |
| [Mapbox GL JS](https://cdnjs.com/libraries/mapbox-gl) | Maps | script | `cdnjs.cloudflare.com/ajax/libs/mapbox-gl/3.2.1/mapbox-gl.js` | `cdnjs.cloudflare.com/ajax/libs/mapbox-gl/3.2.1/mapbox-gl.js.map` |
| [Marked](https://cdnjs.com/libraries/marked) | Utilities | script | `cdnjs.cloudflare.com/ajax/libs/marked/3.2.1/lib/marked.esm.js` | `cdnjs.cloudflare.com/ajax/libs/marked/3.2.1/lib/marked.esm.js.map` |
| [Masonry](https://cdnjs.com/libraries/masonry) | Components | script | `cdnjs.cloudflare.com/ajax/libs/masonry/3.2.1/masonry.pkgd.min.js` | `cdnjs.cloudflare.com/ajax/libs/masonry/3.2.1/masonry.pkgd.min.js.map` |
| [Materialize](https://cdnjs.com/libraries/materialize) | CSS | style | `cdnjs.cloudflare.com/ajax/libs/materialize/3.2.1/css/materialize.min.css` | `cdnjs.cloudflare.com/ajax/libs/materialize/3.2.1/css/materialize.min.css.map` |
| [MathJax](https://cdnjs.com/libraries/mathjax) | Media | script | `cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.1/startup.js` | `cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.1/startup.js.map` |
| [MediaWiki](https://www.mediawiki.org/wiki/User_talk%3AFereal) | CMS | generator | `MediaWiki 3.2.1` | `MediaWikiPlus` |
| [Microsoft Advertising UET](https://learn.microsoft.com/en-us/answers/questions/2289450/uet-tracking-not-working) | Advertising | script | `bat.bing.com/bat.js` | `bat.bing.com/bat.json` |
| [MkDocs](https://github.com/squidfunk/mkdocs-material/discussions/2789) | Site generator | generator | `mkdocs-3.2.1` | `mkdocsplus` |
| [Moment Timezone](https://cdnjs.com/libraries/moment-timezone) | Utilities | script | `cdnjs.cloudflare.com/ajax/libs/moment-timezone/3.2.1/moment-timezone.min.js` | `cdnjs.cloudflare.com/ajax/libs/moment-timezone/3.2.1/moment-timezone.min.js.map` |
| [Moment.js](https://cdnjs.com/libraries/moment.js) | Library | script | `cdnjs.cloudflare.com/ajax/libs/moment.js/3.2.1/moment.min.js` | `cdnjs.cloudflare.com/ajax/libs/moment.js/3.2.1/moment.min.js.map` |
| [Netlify](https://docs.netlify.com/manage/domains/domains-fundamentals/understand-domains/) | Hosting | site | `demo.netlify.app` | `demo.netlify.app.test` |
| [Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/assetPrefix) | Framework | asset | `site.test/_next/static/chunks/3a94.js` | `site.test/_next/staticish/a` |
| [Nuxt](https://nuxt.com/docs/4.x/api/nuxt-config) | Framework | asset | `site.test/_nuxt/app.js` | `site.test/_nuxtish/a` |
| [Open Graph](https://ogp.me/) | Metadata | marker | `meta[property="og:title"][content]` | `meta[name="title"]` |
| [OpenAI Ads Measurement Pixel](https://developers.openai.com/ads/measurement-pixel) | Advertising | script | `bzrcdn.openai.com/sdk/oaiq.min.js` | `bzrcdn.openai.com/sdk/other.js` |
| [OpenLayers](https://cdnjs.com/libraries/openlayers) | Maps | script | `cdnjs.cloudflare.com/ajax/libs/openlayers/3.2.1/index.js` | `cdnjs.cloudflare.com/ajax/libs/openlayers/3.2.1/index.js.map` |
| [PayPal SDK](https://developer.paypal.com/sdk/js/configuration/) | Payments | script | `www.paypal.com/sdk/js` | `www.paypal.com/sdk/json` |
| [PhotoSwipe](https://cdnjs.com/libraries/photoswipe) | Media | style | `cdnjs.cloudflare.com/ajax/libs/photoswipe/3.2.1/photoswipe.min.css` | `cdnjs.cloudflare.com/ajax/libs/photoswipe/3.2.1/photoswipe.min.css.map` |
| [Plausible](https://plausible.io/blog/track-404-errors) | Analytics | script | `plausible.io/js/script.js` | `plausible.io/js/other.js` |
| [Plyr](https://github.com/sampotts/plyr/blob/master/README.md) | Video | script | `cdn.plyr.io/3.2.1/plyr.js` | `cdn.plyr.io/3.2.1/other.js` |
| [Popper](https://cdnjs.com/libraries/popper.js) | Components | script | `cdnjs.cloudflare.com/ajax/libs/popper.js/3.2.1/umd/popper.min.js` | `cdnjs.cloudflare.com/ajax/libs/popper.js/3.2.1/umd/popper.min.js.map` |
| [PrestaShop](https://forum.prestashop.com/topic/397430-ins%C3%A9rer-code-de-suivi-dans-le-dune-page-prestashop-en-particulier/) | Commerce | generator | `PrestaShop 3.2.1` | `PrestaShops` |
| [Priority Hints](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/fetchpriority) | Performance | marker | `img[fetchpriority="high" i]` | `img[fetchpriority="urgent" i]` |
| [Prism](https://cdnjs.com/libraries/prism) | Library | script | `cdnjs.cloudflare.com/ajax/libs/prism/3.2.1/prism.min.js` | `cdnjs.cloudflare.com/ajax/libs/prism/3.2.1/prism.min.js.map` |
| [Pure CSS](https://cdnjs.com/libraries/pure) | CSS | style | `cdnjs.cloudflare.com/ajax/libs/pure/3.2.1/pure-min.css` | `cdnjs.cloudflare.com/ajax/libs/pure/3.2.1/pure-min.css.map` |
| [Quill](https://cdnjs.com/libraries/quill) | Editors | script | `cdnjs.cloudflare.com/ajax/libs/quill/3.2.1/quill.min.js` | `cdnjs.cloudflare.com/ajax/libs/quill/3.2.1/quill.min.js.map` |
| [React](https://react.dev/reference/react) | Library | global | `React.version=3.2.1` | `ReactDOM.version=3.2.1` |
| [RxJS](https://cdnjs.com/libraries/rxjs) | Utilities | script | `cdnjs.cloudflare.com/ajax/libs/rxjs/3.2.1/rxjs.umd.min.js` | `cdnjs.cloudflare.com/ajax/libs/rxjs/3.2.1/rxjs.umd.min.js.map` |
| [Semantic UI](https://cdnjs.com/libraries/semantic-ui) | Components | script | `cdnjs.cloudflare.com/ajax/libs/semantic-ui/3.2.1/semantic.min.js` | `cdnjs.cloudflare.com/ajax/libs/semantic-ui/3.2.1/semantic.min.js.map` |
| [Shaka Player](https://cdnjs.com/libraries/shaka-player) | Video | script | `cdnjs.cloudflare.com/ajax/libs/shaka-player/3.2.1/shaka-player.compiled.js` | `cdnjs.cloudflare.com/ajax/libs/shaka-player/3.2.1/shaka-player.compiled.js.map` |
| [Shopify](https://shopify.dev/docs/storefronts/themes/best-practices/performance/platform) | Commerce | asset | `cdn.shopify.com/s/files/product.png` | `cdn.shopify.com.example/x` |
| [Slick](https://cdnjs.com/libraries/slick-carousel) | Components | script | `cdnjs.cloudflare.com/ajax/libs/slick-carousel/3.2.1/slick.min.js` | `cdnjs.cloudflare.com/ajax/libs/slick-carousel/3.2.1/slick.min.js.map` |
| [Socket.IO](https://socket.io/docs/v3/client-installation) | SDKs | script | `cdn.socket.io/3.2.1/socket.io.min.js` | `cdn.socket.io/3.2.1/socket.min.js` |
| [SoundCloud](https://developers.soundcloud.com/docs/oembed) | Audio | frame | `w.soundcloud.com/player/` | `w.soundcloud.com/players/` |
| [Stripe.js](https://docs.stripe.com/payments/checkout/pricing-table) | Payments | script | `js.stripe.com/v3/` | `js.stripe.com/v30/` |
| [styled-components](https://github.com/styled-components/styled-components/blob/main/packages/styled-components/src/constants.ts) | CSS | marker | `style[data-styled][data-styled-version]=3.2.1` | `style[data-styled]` |
| [Supabase](https://supabase.com/docs/reference/javascript/installing) | SDKs | script | `unpkg.com/@supabase/supabase-js@3.2.1` | `unpkg.com/@supabase/auth-js@3.2.1` |
| [SweetAlert2](https://cdnjs.com/libraries/sweetalert2) | Components | script | `cdnjs.cloudflare.com/ajax/libs/sweetalert2/3.2.1/sweetalert2.min.js` | `cdnjs.cloudflare.com/ajax/libs/sweetalert2/3.2.1/sweetalert2.min.js.map` |
| [Swiper](https://cdnjs.com/libraries/Swiper) | Components | script | `cdnjs.cloudflare.com/ajax/libs/Swiper/3.2.1/swiper-bundle.min.js` | `cdnjs.cloudflare.com/ajax/libs/Swiper/3.2.1/swiper-bundle.min.js.map` |
| [Three.js](https://cdnjs.com/libraries/three.js) | Media | script | `cdnjs.cloudflare.com/ajax/libs/three.js/3.2.1/three.module.js` | `cdnjs.cloudflare.com/ajax/libs/three.js/3.2.1/three.module.js.map` |
| [TinyMCE](https://cdnjs.com/libraries/tinymce) | Editors | script | `cdnjs.cloudflare.com/ajax/libs/tinymce/3.2.1/tinymce.min.js` | `cdnjs.cloudflare.com/ajax/libs/tinymce/3.2.1/tinymce.min.js.map` |
| [Tippy.js](https://cdnjs.com/libraries/tippy.js) | Components | script | `cdnjs.cloudflare.com/ajax/libs/tippy.js/3.2.1/tippy.umd.min.js` | `cdnjs.cloudflare.com/ajax/libs/tippy.js/3.2.1/tippy.umd.min.js.map` |
| [TypeScript compiler](https://cdnjs.com/libraries/typescript) | Developer tools | script | `cdnjs.cloudflare.com/ajax/libs/typescript/3.2.1/typescript.min.js` | `cdnjs.cloudflare.com/ajax/libs/typescript/3.2.1/typescript.min.js.map` |
| [TYPO3](https://docs.typo3.org/m/typo3/tutorial-getting-started/main/en-us/Concepts/TypoScript/Index.html) | CMS | generator | `TYPO3 CMS 3.2.1` | `TYPO3 CMSX` |
| [UIkit](https://cdnjs.com/libraries/uikit) | Components | script | `cdnjs.cloudflare.com/ajax/libs/uikit/3.2.1/js/uikit.min.js` | `cdnjs.cloudflare.com/ajax/libs/uikit/3.2.1/js/uikit.min.js.map` |
| [Underscore.js](https://cdnjs.com/libraries/underscore.js) | Utilities | script | `cdnjs.cloudflare.com/ajax/libs/underscore.js/3.2.1/underscore-min.js` | `cdnjs.cloudflare.com/ajax/libs/underscore.js/3.2.1/underscore-min.js.map` |
| [unpkg](https://unpkg.com/) | CDN | asset | `unpkg.com/demo` | `unpkg.com.example/demo` |
| [Vercel](https://vercel.com/docs/domains/working-with-domains) | Hosting | site | `example.vercel.app` | `example.vercel.app.test` |
| [Video.js](https://docs.videojs.com/docs/guides/setup.html) | Video | script | `vjs.zencdn.net/3.2.1/video.min.js` | `vjs.zencdn.net/latest/video.min.js` |
| [Vimeo](https://developer.vimeo.com/player/sdk/basics) | Video | frame | `player.vimeo.com/video/12345` | `player.vimeo.com/videos/12345` |
| [VitePress](https://github.com/plus-pro-components/plus-pro-components.github.io/blob/gh-pages/components/form.html) | Site generator | generator | `VitePress v3.2.1` | `VitePressPlus v3.2.1` |
| [Vue](https://cdnjs.com/libraries/vue) | Framework | script | `cdnjs.cloudflare.com/ajax/libs/vue/3.2.1/vue.global.prod.js` | `cdnjs.cloudflare.com/ajax/libs/vue/3.2.1/vue.global.prod.js.map` |
| [WaveSurfer.js](https://cdnjs.com/libraries/wavesurfer.js) | Audio | script | `cdnjs.cloudflare.com/ajax/libs/wavesurfer.js/3.2.1/wavesurfer.min.js` | `cdnjs.cloudflare.com/ajax/libs/wavesurfer.js/3.2.1/wavesurfer.min.js.map` |
| [web-vitals](https://github.com/GoogleChrome/web-vitals) | Performance | script | `unpkg.com/web-vitals@3.2.1/dist/web-vitals.iife.js` | `unpkg.com/web-vitals@3.2.1/dist/demo.js` |
| [Webflow](https://discourse.webflow.com/t/data-wf-page-data-wfe-site-attributes/43700) | CMS | marker | `html[data-wf-site][data-wf-page]` | `html[data-wf-site]` |
| [Wix Media](https://dev.wix.com/docs/overview/site-features-tools/media-manager) | CDN | asset | `static.wixstatic.com/media/demo` | `static.wixstatic.com/other/demo` |
| [WooCommerce](https://woocommerce.github.io/code-reference/packages/WooCommerce-Functions.html) | Commerce | generator | `WooCommerce 3.2.1` | `WooCommercePlus` |
| [WordPress](https://developer.wordpress.org/reference/functions/wp_generator/) | CMS | generator | `WordPress 3.2.1` | `WordPressish` |
| [YouTube](https://developers.google.com/youtube/player_parameters) | Video | frame | `www.youtube.com/embed/abcdefghijk` | `www.youtube.com/watch/abcdefghijk` |
| [Zendesk](https://developer.zendesk.com/documentation/classic-web-widget-sdks/web-widget/integrating-with-google/csp/) | Support | script | `static.zdassets.com/ekr/snippet.js` | `static.zdassets.com/ekr/snippet.js.map` |
| [Zone.js](https://www.jsdelivr.com/package/npm/zone.js) | Utilities | script | `cdn.jsdelivr.net/npm/zone.js@3.2.1/bundles/zone.umd.min.js` | `cdn.jsdelivr.net/npm/zone.js@3.2.1/bundles/demo.js` |
