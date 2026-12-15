/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Public Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'] },
      colors: {
        ink: '#0f2a24',
        brand: {
          50: '#eef7f3', 100: '#d6ede3', 200: '#b0dbc9', 400: '#4fae8c', 500: '#2f8f6f',
          600: '#1f7a5c', 700: '#17614a', 800: '#134d3c', 900: '#0f3a2e',
        },
      },
    },
  },
  plugins: [],
};
