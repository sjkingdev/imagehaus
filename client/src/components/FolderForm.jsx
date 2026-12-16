import { useState } from 'react';

export default function FolderForm({ initial, submitLabel, pending, error, onSubmit, onCancel }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, description });
      }}
    >
      <label className="form__field">
        <span className="form__label">Folder name</span>
        <input className="form__input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required autoFocus />
      </label>
      <label className="form__field">
        <span className="form__label">Description (optional)</span>
        <textarea className="form__input form__input--area" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} />
      </label>
      {error && <p className="form__error" role="alert">{error}</p>}
      <div className="form__actions">
        <button type="button" className="button button--quiet" onClick={onCancel}>Cancel</button>
        <button type="submit" className="button" disabled={pending || !name.trim()}>{pending ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  );
}
