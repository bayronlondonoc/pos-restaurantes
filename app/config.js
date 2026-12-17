/* Mise: dirección de la función de IA del plano (Vercel, proyecto mise-pos-medellin).
   En Vercel la app usa la función de su mismo sitio. Desde cualquier otro lugar
   (por ejemplo GitHub Pages) usa la del proyecto de Vercel. */
window.MISE_API = /\.vercel\.app$/.test(location.hostname) ? '' : 'https://mise-pos-medellin.vercel.app';
