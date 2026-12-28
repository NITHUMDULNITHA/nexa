import { Globe2, SlidersHorizontal, X } from 'lucide-react'
import type { CategoryItem, CountryItem } from '../../types'

interface FilterBarProps {
  categories: CategoryItem[]
  countries: CountryItem[]
  selectedCategory: string
  selectedCountry: string
  onCategoryChange: (category: string) => void
  onCountryChange: (country: string) => void
  onReset: () => void
  hasActiveFilters: boolean
}

export function FilterBar({
  categories,
  countries,
  selectedCategory,
  selectedCountry,
  onCategoryChange,
  onCountryChange,
  onReset,
  hasActiveFilters,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
        <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#58b8ff]" />
          Category
        </span>
        <button
          type="button"
          onClick={() => onCategoryChange('All')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
            selectedCategory === 'All'
              ? 'bg-[#1d8eff] text-white shadow-[0_4px_16px_rgba(29,142,255,0.35)]'
              : 'glass-chip text-slate-300 hover:bg-white/[0.08] hover:text-white'
          }`}
        >
          All
        </button>
        {categories.map((cat) => {
          const active = selectedCategory === cat.name
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onCategoryChange(cat.name)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                active
                  ? 'bg-[#1d8eff] text-white shadow-[0_4px_16px_rgba(29,142,255,0.35)]'
                  : 'glass-chip text-slate-300 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {cat.name}
            </button>
          )
        })}
      </div>

      {/* Country Filter + Clear */}
      <div className="flex items-center gap-2">
        <div className="relative flex items-center">
          <Globe2 className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#58b8ff]" />
          <select
            id="country-filter-select"
            value={selectedCountry}
            onChange={(e) => onCountryChange(e.target.value)}
            aria-label="Filter channels by country"
            className="glass-input h-8.5 rounded-full pr-8 pl-8.5 text-xs font-medium text-slate-100"
          >
            <option value="All" className="bg-[#091224]">
              All Countries
            </option>
            {countries.map((country) => (
              <option key={country.id} value={country.name} className="bg-[#091224]">
                {country.name}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-8.5 items-center gap-1 rounded-full bg-white/[0.05] px-3 text-xs font-medium text-slate-300 ring-1 ring-white/10 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>
    </div>
  )
}
