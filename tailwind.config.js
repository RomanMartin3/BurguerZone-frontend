/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          base: '#000000',
          card: '#161616',
          line: '#2C2C2C',
        },
        ink: {
          primary: '#FFFFFF',
          secondary: '#B5B5B5',
        },
        brand: {
          orange: '#F8A020',
          cyan: '#58E8E8',
          veggie: '#78D858',
          warning: '#FACC15',
          danger: '#F83828',
        },
        payment: {
          cash: '#0BF423',
          transfer: '#009EE3',
        },
      },
      fontFamily: {
        sans: ['Barlow', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        condensed: ['"Barlow Condensed"', 'Barlow', 'ui-sans-serif', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
