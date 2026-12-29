/** Class strings shared by the builder's own chrome (not the themed canvas). */
const BUTTON_BASE =
  'inline-flex items-center justify-center gap-1.5 rounded-md text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9b9cff] disabled:cursor-not-allowed disabled:opacity-50';

export const BUTTON = `${BUTTON_BASE} h-8 border border-[#34343c] px-3 text-[#ededf0] hover:bg-[#22222a]`;
export const BUTTON_PRIMARY = `${BUTTON_BASE} h-8 bg-[#ededf0] px-3.5 text-[#101013] hover:bg-white`;
export const BUTTON_QUIET = `${BUTTON_BASE} h-8 px-2 text-[#a9a9b4] hover:bg-[#22222a] hover:text-[#ededf0]`;
export const INPUT =
  'w-full rounded-md border border-[#62626e] bg-[#101013] px-2.5 py-1.5 text-[13px] text-[#ededf0] placeholder:text-[#8d8d99] focus:border-[#9b9cff] focus:outline-none';
export const MUTED = 'text-[#a9a9b4]';
