/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        cartoon: ['"Fredoka"', '"Nunito"', 'system-ui', 'sans-serif'],
        display: ['"Luckiest Guy"', '"Fredoka"', 'cursive'],
      },
      boxShadow: {
        cartoon: '0 6px 0 0 #1E1B24',
        'cartoon-sm': '0 3px 0 0 #1E1B24',
        'cartoon-lg': '0 10px 0 0 #1E1B24',
        portal: '0 0 36px rgba(181, 89, 247, 0.55), 0 8px 0 0 #1E1B24',
      },
      colors: {
        ink: '#1E1B24',
        portalPurple: '#A84CF5',
        portalAcid: '#C5F846',
        ticketGold: '#FFCF48',
        woodDark: '#3A1F3D',
      },
    },
  },
  plugins: [],
};
