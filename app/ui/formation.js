// Sơ đồ giao tranh. Đường nối vẽ bằng SVG, chân dung là HTML đặt theo cùng hệ tọa độ nên luôn khớp khi đổi cỡ màn hình.
import {html, Face, cx, useId} from './kit.js';

const R = 25, COLOR = {threat: '#F87171', mine: '#D9B66F', ally: '#60A5FA'}, NAME = {threat: 'Hướng đe dọa', mine: 'Việc của bạn', ally: 'Đồng đội mở giao tranh'};
function curve(a, b, k) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, bend = (k % 2 ? 1 : -1) * Math.min(34, d * 0.16), mx = (a.x + b.x) / 2 - dy / d * bend, my = (a.y + b.y) / 2 + dx / d * bend;
  const cut = (p, r) => { const l = Math.hypot(mx - p.x, my - p.y) || 1; return [p.x + (mx - p.x) / l * r, p.y + (my - p.y) / l * r]; }, [x1, y1] = cut(a, R), [x2, y2] = cut(b, R + 7);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
export function Formation({shape, focus, onPick}) {
  const {W, H, nodes, links, ring, me} = shape, key = useId().replace(/[^\w]/g, ''), at = n => nodes.find(x => x.name === n), hold = ring && at(ring), kinds = [...new Set(links.map(l => l.kind))];
  return html`<figure class="formation">
    <div class="field" style=${{aspectRatio: `${W} / ${H}`}}>
      <svg viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${links.map(l => l.text).join('. ')}>
        <defs>${Object.entries(COLOR).map(([k, c]) => html`<marker key=${k} id=${`${key}${k}`} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L8 4L0 8Z" fill=${c} /></marker>`)}</defs>
        <rect x="0" y="0" width=${W} height=${H / 2} fill="#302029" opacity=".55" /><rect x="0" y=${H / 2} width=${W} height=${H / 2} fill="#17283C" opacity=".6" />
        <path d=${`M0 ${H / 2}H${W}`} stroke="#303B49" stroke-width="1.5" stroke-dasharray="3 6" />
        ${hold && html`<circle cx=${hold.x} cy=${hold.y} r="46" fill="#D9B66F" fill-opacity=".07" stroke="#D9B66F" stroke-width="1.5" stroke-dasharray="5 5" />`}
        ${links.map((l, i) => html`<path key=${i} class=${cx('link', l.kind)} d=${curve(at(l.from), at(l.to), i)} fill="none" stroke=${COLOR[l.kind]} stroke-width=${l.kind === 'mine' ? 2.6 : 1.9} stroke-dasharray=${l.kind === 'ally' ? '5 4' : undefined} marker-end=${`url(#${key}${l.kind})`} />`)}
      </svg>
      ${nodes.map(n => { const foe = n.side === 'enemy', body = html`<${Face} name=${n.name} size=${42} tone=${n.name === me && !foe ? 'own' : foe ? 'enemy' : 'ally'} /><small>${n.name === me && !foe ? 'Bạn' : n.name}</small>`, style = {left: `${n.x / W * 100}%`, top: `${n.y / H * 100}%`};
        return foe && onPick ? html`<button key=${n.name} type="button" class=${cx('node foe', focus === n.name && 'on')} style=${style} aria-pressed=${focus === n.name} aria-label=${`Xem cách đối phó ${n.name}`} onClick=${() => onPick(n.name)}>${body}</button>` : html`<span key=${n.name} class=${cx('node', foe && 'foe')} style=${style}>${body}</span>`; })}
      <span class="side-tag top">Đội địch</span><span class="side-tag bottom">Đội ta</span>
    </div>
    <figcaption>${kinds.map(k => html`<span key=${k} class=${cx('fkey', `f-${k}`)}>${NAME[k]}</span>`)}${ring && html`<span class="fkey f-hold">Vùng cần bảo vệ</span>`}</figcaption>
    <ul class="link-list">${links.map((l, i) => html`<li key=${i} class=${`f-${l.kind}`}>${l.text}</li>`)}</ul>
  </figure>`;
}
