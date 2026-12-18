/* Configuration Tailwind (reprise de sarah.html, polices système).
   Génération du CSS : dans le dossier design, lancer « npm run css ».
   Relancer après chaque ajout de classes Tailwind dans une page ou un JS. */
module.exports = {
  darkMode: 'class',
  content: ['./pages/**/*.html', './pages/assets/js/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Georgia', 'serif']
      },
      colors: {
        navy: {
          950: '#030718', 900: '#050B2A', 850: '#08124A', 800: '#0B1850',
          750: '#101F5C', 700: '#16276E', 600: '#1F3484'
        },
        amberbrand: { 300: '#FFC07A', 400: '#FFA040', 500: '#FF8A1F', 600: '#E06F08' },
        tealbrand: { 300: '#7DE8F8', 400: '#38DDF5', 500: '#12D6F5' }
      }
    }
  }
};
