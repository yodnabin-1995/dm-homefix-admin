interface LogoProps { size?: 'xs' | 'sm' | 'md' | 'lg' }

const heights = { xs: 24, sm: 32, md: 40, lg: 56 }

export default function Logo({ size = 'md' }: LogoProps) {
  const h = heights[size]
  return (
    <img
      src="/images/logo-transparent.png"
      alt="DM HomeFix"
      height={h}
      width={h * 3}
      style={{ height: h, width: h * 3, objectFit: 'contain' }}
      onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
    />
  )
}
