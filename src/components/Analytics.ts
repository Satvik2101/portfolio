import Script from "@satvik2101/lucid/tags/Script";

const ID = "G-WX57KF6HY8";

/** Google Analytics tags. Every page's <head> includes these. */
const analytics = () => [
    new Script().async().src(`https://www.googletagmanager.com/gtag/js?id=${ID}`),
    new Script(`
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${ID}');
`),
];

export default analytics;
