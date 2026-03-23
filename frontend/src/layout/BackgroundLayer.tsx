import backgroundImg from '@/assets/background.png';

export default function BackgroundLayer() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      <img
        src={backgroundImg}
        alt=""
        className="w-full h-full object-cover"
        aria-hidden="true"
      />
      {/* Dark gradient overlay — rgba(0,0,0,0.55) per VISUAL-RULES Layer 2 */}
      <div className="absolute inset-0" style={{ background: 'rgba(0,0,0,0.55)' }} />
    </div>
  );
}
