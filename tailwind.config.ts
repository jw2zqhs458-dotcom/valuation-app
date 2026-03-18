import type { Config } from 'tailwindcss'
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          900: '#042C53', 800: '#0C447C', 600: '#185FA5',
          100: '#B5D4F4', 50: '#E6F1FB',
        },
        teal:  { 800: '#085041', 600: '#0F6E56', 50: '#E1F5EE' },
        amber: { 800: '#633806', 600: '#854F0B', 50: '#FAEEDA' },
        success: { 600: '#3B6D11', 50: '#EAF3DE' },
        danger:  { 600: '#A32D2D', 50: '#FCEBEB' },
      },
    },
  },
  plugins: [],
}
export default config
