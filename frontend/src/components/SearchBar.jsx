import { Search, UserRound } from "lucide-react";

export default function SearchBar({ value, onChange, onSubmit, loading }) {
  return (
    <form onSubmit={onSubmit} className="flex gap-2">
      <div className="relative flex-1">
        <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Customer ID, e.g. 7590-VHVEG"
          className="h-10 w-full rounded-lg border border-slate-200 bg-[#f8fafc] pl-10 pr-3 text-xs outline-none transition focus:border-red-400 focus:bg-white focus:ring-2 focus:ring-red-50"
        />
      </div>
      <button disabled={loading} className="flex h-10 items-center gap-2 rounded-lg bg-[#d71920] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#b70f18] disabled:opacity-50">
        <UserRound size={15} /> {loading ? "Loading" : "Open"}
      </button>
    </form>
  );
}
