// Hai câu hỏi chung cho mọi vòng vẽ: có nên giảm chuyển động không, và canvas có đang bị che không.
const reducedQuery = typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)');

export function calmFor(el: Element): boolean {
  return Boolean(reducedQuery?.matches) || el.closest('.reduced') !== null;
}

/** Tab ẩn, hoặc lớp phủ trên cùng (hộp thoại, bản đồ, màn thưởng) không chứa phần tử này. */
export function hiddenFor(el: Element): boolean {
  if (document.hidden) return true;
  const covers = document.querySelectorAll('.veil, .overlay, .fx-veil');
  return covers.length > 0 && !covers[covers.length - 1]!.contains(el);
}
