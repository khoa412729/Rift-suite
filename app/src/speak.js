// Cách gọi chiêu trên màn hình, theo bản tiếng Việt của Riot: chiêu 1, chiêu 2, chiêu 3, chiêu cuối, nội tại.
// Dữ liệu, Core và Lab vẫn ghi Q, W, E, R; chỉ đổi một lần, ở chỗ kết quả sắp lên màn hình.
export const ABILITY = {P: 'nội tại', Q: 'chiêu 1', W: 'chiêu 2', E: 'chiêu 3', R: 'chiêu cuối'};
/** Nhãn ngắn trong ô nâng kỹ năng. */
export const KEY = {P: 'Nội tại', Q: '1', W: '2', E: '3', R: 'Cuối'};

const LETTER = /(?<![\p{L}\p{N}'’&.-])(?:(nhóm )?chiêu )?([PQWER])(?![\p{L}\p{N}'’]| ngại| rằng)/giu;
const say = s => s.replace(LETTER, (all, group, key, at) => {
  if (key !== key.toUpperCase()) return all;
  const text = `${group ?? ''}${ABILITY[key]}`, first = !at || /[.!?…]\s+$/.test(s.slice(0, at));
  return first ? text[0].toUpperCase() + text.slice(1) : text;
});
/** Đổi mọi câu trong một kết quả. Mã chiêu đứng một mình (`skill`, `levels`) giữ nguyên để màn hình tự vẽ nhãn. */
export function speak(x) {
  if (typeof x === 'string') return x.includes(' ') ? say(x) : x;
  if (Array.isArray(x)) return x.map(speak);
  if (!x || typeof x !== 'object') return x;
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, speak(v)]));
}
