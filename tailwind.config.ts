import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
  content: [
    './app/**/*.{vue,ts,tsx}',
    './shared/**/*.ts',
  ],
  theme: {
    extend: {
      colors: {
        cosmos: {
          deep: '#080716',
          twilight: '#1b1033',
          plum: '#3a1a4e',
        },
        rosevelvet: '#ff5d8f',
        candlelight: '#f7cf78',
        paper: '#fffdf9',
      },
      fontFamily: {
        display: ['"Dancing Script"', 'cursive'],
        sans: ['"Quicksand"', 'system-ui', 'sans-serif'],
        handwriting: ['"Dancing Script"', 'cursive'],
      },
    },
  },
}
