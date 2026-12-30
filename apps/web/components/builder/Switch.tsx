/** An on/off setting: the whole row is the control. */
export default function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="group flex w-full items-center justify-between gap-3 py-1 text-[13px]">
      {label}
      <span aria-hidden="true" className="flex h-5 w-9 items-center rounded-full bg-[#4a4a55] p-0.5 transition-colors group-aria-checked:bg-[#8b8cf8]">
        <span className="h-4 w-4 rounded-full bg-white transition-transform group-aria-checked:translate-x-4" />
      </span>
    </button>
  );
}
