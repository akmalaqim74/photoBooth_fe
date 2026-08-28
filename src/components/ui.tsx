import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function Shell({ children, background = '#1C0F0D' }: { children: ReactNode; background?: string }) {
  return (
    <main
      style={{
        minHeight: '100svh',
        background,
        padding: '52px 22px 32px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        color: '#F0E3C8',
        fontFamily: 'Archivo, system-ui, sans-serif',
      }}
    >
      {children}
    </main>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement>

export function PrimaryButton({ style, ...props }: BtnProps) {
  return (
    <button
      {...props}
      style={{
        background: 'linear-gradient(180deg,#E8B65A,#A9741F)',
        color: '#2A1512',
        border: 0,
        borderRadius: 4,
        padding: 15,
        font: "700 11px Archivo",
        letterSpacing: '.18em',
        textTransform: 'uppercase',
        cursor: props.disabled ? 'default' : 'pointer',
        opacity: props.disabled ? 0.55 : 1,
        width: '100%',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.5)',
        ...style,
      }}
    />
  )
}

export function SecondaryButton({ style, ...props }: BtnProps) {
  return (
    <button
      {...props}
      style={{
        background: 'transparent',
        color: '#F0E3C8',
        border: '1px solid rgba(240,227,200,.3)',
        borderRadius: 4,
        padding: 14,
        font: "700 11px Archivo",
        letterSpacing: '.16em',
        textTransform: 'uppercase',
        cursor: props.disabled ? 'default' : 'pointer',
        opacity: props.disabled ? 0.55 : 1,
        ...style,
      }}
    />
  )
}

export function GhostButton({ style, ...props }: BtnProps) {
  return (
    <button
      {...props}
      style={{
        marginTop: 14,
        background: 'transparent',
        color: 'rgba(240,227,200,.45)',
        border: 0,
        font: "600 11px Archivo",
        letterSpacing: '.16em',
        textTransform: 'uppercase',
        cursor: 'pointer',
        padding: 10,
        ...style,
      }}
    />
  )
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <p style={{ color: '#E8879A', fontSize: 12.5, marginTop: 10 }}>{children}</p>
}

// 44x44 minimum touch target for icon-only actions (back arrows, pill
// buttons) -- several screens previously used 30-34px squares, which is
// below the minimum comfortable mobile tap size.
export function IconButton({ style, children, ...props }: BtnProps) {
  return (
    <button
      {...props}
      style={{
        width: 44,
        height: 44,
        display: 'grid',
        placeItems: 'center',
        background: 'transparent',
        border: '1px solid rgba(240,227,200,.28)',
        borderRadius: 4,
        color: '#F0E3C8',
        fontSize: 15,
        cursor: props.disabled ? 'default' : 'pointer',
        opacity: props.disabled ? 0.5 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  )
}

export function LoadingScreen({ label = 'Loading…', background = '#1A0D0B' }: { label?: string; background?: string }) {
  return (
    <main
      style={{
        minHeight: '100svh',
        background,
        color: 'rgba(240,227,200,.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 52,
        boxSizing: 'border-box',
        fontFamily: 'Archivo, system-ui, sans-serif',
        fontSize: 13.5,
      }}
    >
      {label}
    </main>
  )
}

export function ErrorScreen({
  message,
  onRetry,
  background = '#1A0D0B',
}: {
  message: string
  onRetry: () => void
  background?: string
}) {
  return (
    <main
      style={{
        minHeight: '100svh',
        background,
        color: '#F0E3C8',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 52,
        boxSizing: 'border-box',
        fontFamily: 'Archivo, system-ui, sans-serif',
        textAlign: 'center',
        gap: 16,
      }}
    >
      <p style={{ fontSize: 13.5, color: 'rgba(240,227,200,.65)', margin: 0 }}>{message}</p>
      <SecondaryButton onClick={onRetry} style={{ width: 'auto', padding: '12px 24px' }}>
        Try again
      </SecondaryButton>
    </main>
  )
}

export function EyebrowLabel({ children }: { children: ReactNode }) {
  return (
    <div style={{ font: "700 9.5px Archivo", letterSpacing: '.22em', textTransform: 'uppercase', color: '#C08A2E' }}>
      {children}
    </div>
  )
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      style={{
        width: '100%',
        boxSizing: 'border-box',
        background: 'rgba(240,227,200,.06)',
        border: '1px solid rgba(240,227,200,.28)',
        borderRadius: 4,
        color: '#F0E3C8',
        padding: 14,
        fontSize: 14,
        fontFamily: 'Archivo, system-ui, sans-serif',
        ...props.style,
      }}
    />
  )
}

export function TabBar({ active, onNavigate }: { active: 'today' | 'archive' | 'us'; onNavigate: (tab: 'today' | 'archive' | 'us') => void }) {
  const tabs: Array<{ key: 'today' | 'archive' | 'us'; label: string; icon: string }> = [
    { key: 'today', label: 'Today', icon: '▣' },
    { key: 'archive', label: 'Drawer', icon: '▤' },
    { key: 'us', label: 'Us', icon: '◎' },
  ]

  return (
    <div
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        height: 82,
        background: 'rgba(18,8,7,.94)',
        backdropFilter: 'blur(14px)',
        borderTop: '1px solid rgba(192,138,46,.35)',
        display: 'flex',
        padding: '14px 26px 0',
        boxSizing: 'border-box',
      }}
    >
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onNavigate(t.key)}
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            background: 'transparent',
            border: 0,
            cursor: 'pointer',
            font: "600 9px Archivo",
            letterSpacing: '.16em',
            textTransform: 'uppercase',
            color: active === t.key ? '#E8B65A' : 'rgba(240,227,200,.35)',
          }}
        >
          <span style={{ fontSize: 15 }}>{t.icon}</span>
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function BulbRow() {
  return (
    <div
      style={{
        marginTop: 14,
        height: 7,
        background: 'radial-gradient(circle at 3.5px 3.5px,#FFD08A 2px,transparent 2.4px) repeat-x',
        backgroundSize: '19px 7px',
        opacity: 0.75,
        filter: 'drop-shadow(0 0 4px rgba(255,208,138,.6))',
      }}
    />
  )
}
