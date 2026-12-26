/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        espresso: {
          50: '#faf6f2',
          100: '#f2e8dc',
          200: '#e4ceb5',
          500: '#8b5e34',
          600: '#6f4724',
          700: '#563419',
          800: '#3c2310',
          900: '#241409',
        },
      },
    },
  },
  plugins: [],
};
