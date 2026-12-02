/**
 * @type {import('next-sitemap').IConfig}
 * @see https://github.com/iamvishnusankar/next-sitemap#readme
 */
module.exports = {
  siteUrl: 'https://sanjaysoundarajan.dev',
  generateRobotsTxt: true,
  // changefreq/priority are ignored by Google; omit them.
  changefreq: null,
  priority: null,
  exclude: ['/404', '/api/*'],
  robotsTxtOptions: {
    policies: [{ userAgent: '*', allow: '/' }],
  },
};
