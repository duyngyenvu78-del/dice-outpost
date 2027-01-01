// Nút Back cứng Android: bấm hộ phần tử `data-back` nằm trên cùng (cuối DOM): đóng modal, tiếp tục trận,
// mở tạm dừng, về tab Tiền Đồn. Không còn gì thì trả false để thoát app.
export function handleBack(): boolean {
  const target = [...document.querySelectorAll<HTMLElement>('[data-back]')].at(-1);
  target?.click();
  return Boolean(target);
}
