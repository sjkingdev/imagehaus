import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import Dropzone from '../components/Dropzone';
import FilterBar from '../components/FilterBar';
import FolderForm from '../components/FolderForm';
import Masonry from '../components/Masonry';
import Modal from '../components/Modal';

export default function FolderPage() {
  const { folderId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const [params, setParams] = useSearchParams();
  const selected = params.getAll('tag');
  const q = params.get('q') || '';

  const toggleTag = (name) => {
    const next = new URLSearchParams(params);
    next.delete('tag');
    (selected.includes(name) ? selected.filter((t) => t !== name) : [...selected, name]).forEach((t) => next.append('tag', t));
    setParams(next, { replace: true });
  };
  const setSearch = (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value); else next.delete('q');
    setParams(next, { replace: true });
  };

  const { data, isPending, error } = useQuery({ queryKey: ['folder', folderId], queryFn: () => api.folder(folderId) });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['folder', folderId] });
    queryClient.invalidateQueries({ queryKey: ['folders'] });
  };

  const upload = useMutation({
    mutationFn: (files) => api.uploadImages(folderId, files),
    onSuccess: ({ failed }) => {
      setNotice(failed.length ? `Couldn’t process: ${failed.join(', ')}` : '');
      refresh();
    },
    onError: (err) => setNotice(err.message),
  });

  const rename = useMutation({
    mutationFn: (values) => api.updateFolder(folderId, values),
    onSuccess: () => {
      setEditing(false);
      refresh();
    },
  });

  const remove = useMutation({
    mutationFn: () => api.deleteFolder(folderId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['folder', folderId] });
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      navigate('/', { replace: true });
    },
  });

  if (isPending) return <p className="status">Loading folder…</p>;
  if (error) {
    return (
      <div className="empty">
        <h1 className="empty__title">{error.status === 404 ? 'Folder not found' : 'Couldn’t load this folder'}</h1>
        <Link className="button" to="/">Back to folders</Link>
      </div>
    );
  }

  const { folder, images, tags } = data;
  // Images must have every selected tag and match the search text.
  const visible = images.filter(
    (i) => selected.every((t) => i.tags.includes(t)) && i.title.toLowerCase().includes(q.trim().toLowerCase()),
  );

  const confirmDelete = () => {
    const message = images.length
      ? `Delete “${folder.name}” and its ${images.length} ${images.length === 1 ? 'image' : 'images'}? This can’t be undone.`
      : `Delete “${folder.name}”?`;
    if (window.confirm(message)) remove.mutate();
  };

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb"><Link to="/">Folders</Link></nav>
      <div className="page__head">
        <div>
          <h1 className="page__title">{folder.name}</h1>
          {folder.description && <p className="page__lead">{folder.description}</p>}
        </div>
        <div className="page__actions">
          <button className="button button--quiet" onClick={() => setEditing(true)}>Edit</button>
          <button className="button button--danger" onClick={confirmDelete} disabled={remove.isPending}>Delete</button>
        </div>
      </div>

      {notice && <p className="status status--error" role="alert">{notice}</p>}

      {images.length === 0 ? (
        <Dropzone busy={upload.isPending} onFiles={(files) => upload.mutate(files)} />
      ) : (
        <>
          <Dropzone compact busy={upload.isPending} onFiles={(files) => upload.mutate(files)} />
          <FilterBar tags={tags} q={q} selected={selected} onSearch={setSearch} onToggle={toggleTag} onClear={() => setParams({}, { replace: true })} />
          {visible.length === 0 ? (
            <p className="status">No images match these filters.</p>
          ) : (
            <Masonry images={visible} />
          )}
        </>
      )}

      {editing && (
        <Modal title="Edit folder" onClose={() => setEditing(false)}>
          <FolderForm
            initial={folder}
            submitLabel="Save changes"
            pending={rename.isPending}
            error={rename.error?.message}
            onSubmit={(values) => rename.mutate(values)}
            onCancel={() => setEditing(false)}
          />
        </Modal>
      )}
    </>
  );
}
