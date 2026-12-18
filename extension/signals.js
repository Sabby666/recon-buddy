// Local inventory fields only. No page-selected property names or selectors.
export const markers = [
  '#__NEXT_DATA__', '#__NUXT_DATA__', '[data-reactroot]', '[data-v-app]',
  'html[data-wf-site][data-wf-page]', 'astro-island[component-url]', 'html[amp][i-amphtml-version]',
  'meta[property="og:title"][content]',
  ...['img','link','script'].flatMap(tag => ['high','low','auto'].map(priority =>
    tag + '[fetchpriority="' + priority + '" i]'))
]

// Only numeric data properties are eligible. A null path means presence only.
export const properties = {
  React:'version', Vue:'version', jQuery:'fn.jquery', Drupal:null,
  Shopify:null, Alpine:'version', axios:'VERSION', moment:'version',
  Handlebars:'VERSION', Prism:null, Highcharts:'version', htmx:'version'
}
