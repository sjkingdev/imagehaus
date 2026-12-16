import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';

const clean = (value) => value.trim().toLowerCase().replace(/\s+/g, ' ');

export default function TagInput({ value, onChange }) {
  const [text, setText] = useState('');
  const listId = useId();
  const { data } = useQuery({ queryKey: ['tags'], queryFn: api.tags });
  const suggestions = (data?.tags ?? []).filter((t) => !value.includes(t.name));

  const add = (raw) => {
    const names = raw.split(',').map(clean).filter(Boolean);
    const next = [...value];
    names.forEach((n) => !next.includes(n) && next.length < 20 && next.push(n));
    onChange(next);
    setText('');
  };

  return (
    <div className="tag-input">
      <ul className="tag-input__chips">
        {value.map((tag) => (
          <li key={tag} className="chip chip--removable">
            {tag}
            <button type="button" className="chip__remove" aria-label={`Remove tag ${tag}`} onClick={() => onChange(value.filter((t) => t !== tag))}>×</button>
          </li>
        ))}
      </ul>
      <input
        className="form__input"
        value={text}
        list={listId}
        maxLength={30}
        placeholder="Type a tag and press Enter"
        onChange={(e) => (e.target.value.endsWith(',') ? add(e.target.value) : setText(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); add(text); }
          if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => text.trim() && add(text)}
      />
      <datalist id={listId}>
        {suggestions.map((t) => <option key={t.name} value={t.name} />)}
      </datalist>
    </div>
  );
}
