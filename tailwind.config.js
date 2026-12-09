/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        clinical: {
          bg: '#F8FAFC',
          surface: '#FFFFFF',
          border: '#E2E8F0',
          text: '#0F172A',
          muted: '#475569',
          teal: '#0F766E',
          'teal-hover': '#115E59',
          'teal-soft': '#F0FDFA',
          wa: '#15803D',
          'wa-bg': '#ECFDF5',
          danger: '#DC2626',
          'danger-bg': '#FEF2F2',
        },
      },
    },
  },
  plugins: [],
};
