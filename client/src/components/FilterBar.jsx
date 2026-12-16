export default function FilterBar({ tags, q, selected, onSearch, onToggle, onClear }) {
  const active = q || selected.length > 0;
  return (
    <div className="filter">
      <input
        className="form__input filter__search"
        type="search"
        value={q}
        placeholder="Search by name"
        aria-label="Search images by name"
        onChange={(e) => onSearch(e.target.value)}
      />
      {tags.length > 0 && (
        <ul className="filter__tags" aria-label="Filter by tag">
          {tags.map((tag) => (
            <li key={tag.name}>
              <button
                type="button"
                className={`chip chip--button${selected.includes(tag.name) ? ' chip--active' : ''}`}
                aria-pressed={selected.includes(tag.name)}
                onClick={() => onToggle(tag.name)}
              >
                {tag.name} <span className="chip__count">{tag.count}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {active && <button type="button" className="button button--quiet filter__clear" onClick={onClear}>Clear filters</button>}
    </div>
  );
}
