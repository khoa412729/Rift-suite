// Khởi động: vẽ giao diện vào trang. Một phần gặp lỗi thì người chơi vẫn mở lại được mà không mất trận đã lưu.
import {html, render, Component} from './kit.js';
import {Root} from './shell.js';
import {KEY, drop} from './store.js';

class Guard extends Component {
  constructor() { super(); this.state = {bad: false}; }
  static getDerivedStateFromError() { return {bad: true}; }
  render({children}, {bad}) {
    if (!bad) return children;
    return html`<div class="boot"><h1>Rift Strat Ω</h1><p>Có lỗi khi hiển thị trận này. Dữ liệu đã nhập vẫn được lưu.</p><button type="button" class="btn gold" onClick=${() => this.setState({bad: false})}><span>Thử lại</span></button><button type="button" class="btn ghost" onClick=${() => { drop(KEY.match); this.setState({bad: false}); }}><span>Bắt đầu trận mới</span></button></div>`;
  }
}
/** `extra`: các phần của bản dùng với AI. Bản offline không có. */
export function start(base, pictures, extra = null) {
  const el = document.getElementById('app');
  el.textContent = '';
  const draw = more => render(html`<${Guard}><${Root} base=${base} pictures=${pictures} extra=${more} /><//>`, el);
  draw(extra);
  return draw;
}
