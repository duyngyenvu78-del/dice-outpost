// Tạm dừng / quay lại app theo vòng đời trang. Dùng chung cho mọi adapter; Node (test) thì không làm gì.
export function onVisibility(hidden: boolean, handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const visibility = () => { if (document.hidden === hidden) handler(); };
  const page = hidden ? 'pagehide' : 'pageshow';
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener(page, handler);
  return () => {
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener(page, handler);
  };
}
