import type { Config } from 'tailwindcss'

const config: Config = {
  // ponytail: 라이트 전용. 'class' 유지 필수 — 지우면 기본값 media로 돌아가
  // 남아있는 dark: 유틸이 OS 다크에 반응함. 다크 재도입 시 html에 .dark만 붙이면 됨.
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    screens: {
      'xs': '475px',
      'sm': '640px',
      'md': '768px',
      'lg': '1024px',
      'xl': '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        subtle: "hsl(var(--subtle))",
        link: "hsl(var(--link))",
        "link-visited": "hsl(var(--link-visited))",
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        "warm-highlight": "hsl(var(--warm-highlight))",
      },
      borderRadius: {
        none: "0",
        sm: "0",
        DEFAULT: "0",
        md: "0",
        lg: "0",
        xl: "0",
        "2xl": "0",
        "3xl": "0",
        full: "9999px",
      },
      boxShadow: {
        'warm-sm': 'none',
        'warm-md': 'none',
        'warm-lg': 'none',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', "'Segoe UI'", 'Roboto', 'Helvetica', 'Arial', 'sans-serif', "'Apple Color Emoji'", "'Segoe UI Emoji'"],
        // 글 본문용 읽기 서체. 한글은 글리프 단위로 시스템 한글 폰트로 넘어간다.
        serif: ['Palatino', "'Palatino Linotype'", 'Georgia', 'Times', "'Times New Roman'", 'serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      maxWidth: {
        content: '800px',
      },
      typography: {
        DEFAULT: {
          css: {
            maxWidth: '65ch',
            color: 'hsl(var(--foreground))',
            lineHeight: '1.75',
          },
        },
      },
    },
  },
  plugins: [],
}
export default config

