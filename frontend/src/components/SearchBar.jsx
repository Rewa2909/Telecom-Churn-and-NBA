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
          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
        />
      </div>
      <button disabled={loading} className="flex h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50">
        <UserRound size={16} /> {loading ? "Loading" : "Open"}
      </button>
    </form>
  );
}
