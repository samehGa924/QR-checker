import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          bg: '#0A0E13',
          surface: '#111820',
          surface2: '#171F2A',
          border: '#232C39',
          text: '#E7ECF3',
          muted: '#8B97A8',
          faint: '#5B6779'
        },
        brand: {
          DEFAULT: '#4FD1C5',
          dim: '#2E8A80',
          glow: '#7EE8DC'
        },
        risk: {
          safe: '#34D399',
          moderate: '#FBBF24',
          suspicious: '#FB923C',
          dangerous: '#F0555A'
        }
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        body: ['var(--font-body)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace']
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.03) inset, 0 20px 40px -24px rgba(0,0,0,0.6)',
        glow: '0 0 0 1px rgba(79,209,197,0.25), 0 0 40px -8px rgba(79,209,197,0.35)'
      },
      keyframes: {
        sweep: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' }
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' }
        }
      },
      animation: {
        sweep: 'sweep 6s linear infinite',
        fadeUp: 'fadeUp 0.5s ease-out both',
        pulseSoft: 'pulseSoft 2.4s ease-in-out infinite'
      }
    }
  },
  plugins: []
};

export default config;
