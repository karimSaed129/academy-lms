// خلفية المنصة: كحلي غامق + شبكة رفيعة زي ورق الكراسة + ضوء جولد واحد باهت.
// الزجاج بياخد بلوره من الشبكة، والجولد هو لون الحركة الوحيد.
export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[#080d17]" />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "30px 30px",
        }}
      />
      <div className="absolute -top-56 start-[-8%] h-[40rem] w-[52rem] bg-[radial-gradient(closest-side,rgba(216,180,95,0.13),transparent)]" />
      <div className="absolute inset-x-0 bottom-0 h-64 bg-[linear-gradient(to_top,rgba(3,6,12,0.9),transparent)]" />
    </div>
  );
}
