// خلفية المنصة: ورق فاتح دافي + شبكة رفيعة زي ورق الكراسة + ضوء جولد واحد باهت.
// الكحلي بقى في النص والهيدر، مش في كل السطح.
export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[#f5f2ea]" />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(15,26,43,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,26,43,0.045) 1px, transparent 1px)",
          backgroundSize: "30px 30px",
        }}
      />
      <div className="absolute -top-56 start-[-8%] h-[40rem] w-[52rem] bg-[radial-gradient(closest-side,rgba(193,148,52,0.14),transparent)]" />
      <div className="absolute inset-x-0 bottom-0 h-64 bg-[linear-gradient(to_top,rgba(245,242,234,0.95),transparent)]" />
    </div>
  );
}
