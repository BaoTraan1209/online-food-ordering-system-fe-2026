// Logo SushiZen: chữ 寿 trong vòng tròn đỏ + chữ "Sushi" trắng, "Zen" đỏ
export default function Brand({ small = false, tagline = false }) {
  return (
    <div className={`brand ${small ? 'brand-sm' : ''}`}>
      <img src="/images/logo-mark.png" alt="" className="brand-mark" />
      <div className="brand-text">
        <span className="brand-name">
          Sushi<em>Zen</em>
        </span>
        {tagline && <small className="brand-tagline">Tinh hoa ẩm thực Nhật Bản</small>}
      </div>
    </div>
  );
}
