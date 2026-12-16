import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import TagInput from '../components/TagInput';

export default function ImagePage() {
  const { imageId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: '', description: '', tags: [] });

  const { data, isPending, error } = useQuery({ queryKey: ['image', imageId], queryFn: () => api.image(imageId) });
  const folderId = data?.folder.id;
  const prevId = data?.prevId;
  const nextId = data?.nextId;

  useEffect(() => setEditing(false), [imageId]);

  // Arrow keys move between images, Escape goes back to the folder.
  useEffect(() => {
    const onKey = (e) => {
      if (editing || ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowLeft' && prevId) navigate(`/images/${prevId}`);
      if (e.key === 'ArrowRight' && nextId) navigate(`/images/${nextId}`);
      if (e.key === 'Escape' && folderId) navigate(`/folders/${folderId}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, prevId, nextId, folderId, navigate]);

  const save = useMutation({
    mutationFn: () => api.updateImage(imageId, draft),
    onSuccess: () => {
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ['image', imageId] });
      queryClient.invalidateQueries({ queryKey: ['tags'] });
      queryClient.invalidateQueries({ queryKey: ['folder', String(folderId)] });
    },
  });

  const remove = useMutation({
    mutationFn: () => api.deleteImage(imageId),
    onSuccess: ({ folderId: id }) => {
      queryClient.removeQueries({ queryKey: ['image', imageId] });
      queryClient.invalidateQueries({ queryKey: ['folder', String(id)] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      navigate(`/folders/${id}`, { replace: true });
    },
  });

  if (isPending) return <p className="status">Loading image…</p>;
  if (error) {
    return (
      <div className="empty">
        <h1 className="empty__title">{error.status === 404 ? 'Image not found' : 'Couldn’t load this image'}</h1>
        <Link className="button" to="/">Back to folders</Link>
      </div>
    );
  }

  const { image, folder } = data;
  const startEdit = () => {
    setDraft({ title: image.title, description: image.description, tags: image.tags });
    setEditing(true);
  };

  return (
    <article className="viewer">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Folders</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/folders/${folder.id}`}>{folder.name}</Link>
      </nav>

      <div className="viewer__stage">
        {prevId ? <Link className="viewer__nav viewer__nav--prev" to={`/images/${prevId}`} aria-label="Previous image">‹</Link> : <span />}
        <img className="viewer__img" src={image.url} alt={image.title || 'Untitled image'} width={image.width} height={image.height} />
        {nextId ? <Link className="viewer__nav viewer__nav--next" to={`/images/${nextId}`} aria-label="Next image">›</Link> : <span />}
      </div>

      <div className="viewer__details">
        {editing ? (
          <form className="form" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
            <label className="form__field">
              <span className="form__label">Name</span>
              <input className="form__input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={120} autoFocus />
            </label>
            <label className="form__field">
              <span className="form__label">Description</span>
              <textarea className="form__input form__input--area" rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} maxLength={1000} />
            </label>
            <div className="form__field">
              <span className="form__label">Tags</span>
              <TagInput value={draft.tags} onChange={(tags) => setDraft({ ...draft, tags })} />
              <span className="form__hint">Use tags to filter this folder later.</span>
            </div>
            {save.error && <p className="form__error" role="alert">{save.error.message}</p>}
            <div className="form__actions">
              <button type="button" className="button button--quiet" onClick={() => setEditing(false)}>Cancel</button>
              <button className="button" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        ) : (
          <>
            <h1 className="viewer__title">{image.title || 'Untitled'}</h1>
            {image.description && <p className="viewer__text">{image.description}</p>}
            {image.tags.length > 0 && (
              <ul className="chips">
                {image.tags.map((tag) => (
                  <li key={tag}><Link className="chip chip--link" to={`/folders/${folder.id}?tag=${encodeURIComponent(tag)}`}>{tag}</Link></li>
                ))}
              </ul>
            )}
            <div className="viewer__actions">
              <button className="button" onClick={startEdit}>Edit details</button>
              <a className="button button--quiet" href={image.url} download>Download</a>
              <button
                className="button button--danger"
                disabled={remove.isPending}
                onClick={() => window.confirm('Delete this image? This can’t be undone.') && remove.mutate()}
              >
                Delete
              </button>
            </div>
          </>
        )}
      </div>
    </article>
  );
}
