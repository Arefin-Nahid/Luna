/** The Luna app icon, used for the logo everywhere so it matches installer, shortcut and favicon. */
export default function LunaMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return <img src={`${import.meta.env.BASE_URL}moon.svg`} width={size} height={size} alt="" aria-hidden="true" className={className} />
}
