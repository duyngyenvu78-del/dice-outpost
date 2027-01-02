// Mảnh Skin: tiền đổi skin sự kiện. Pha lê tím gắn sao, khác hẳn Mảnh Thẻ.
export function SkinShardIcon({ size = 20 }: { size?: number }) {
  return (
    <svg className="skin-shard" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <path d="M16 1L29 11L24 27L16 31L8 27L3 11Z" fill="#a55cf0" stroke="#2c221d" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M16 1L9 11L16 31L23 11Z" fill="#d6a8ff" />
      <path d="M16 8Q17 15 24 16Q17 17 16 24Q15 17 8 16Q15 15 16 8Z" fill="#fff6c0" stroke="#7a4a00" strokeWidth="1" />
    </svg>
  );
}
