import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import Modal from '../components/Modal';
import FolderForm from '../components/FolderForm';

function FolderCard({ folder }) {
  const covers = folder.covers;
  return (
    <li>
      <Link to={`/folders/${folder.id}`} className="folder-card">
        <div className={`folder-card__arch folder-card__arch--${covers.length}`}>
          {covers.length === 0 && <span className="folder-card__empty">No images yet</span>}
          {covers.map((src) => (
            <img key={src} className="folder-card__img" src={src} alt="" loading="lazy" />
          ))}
        </div>
        <h2 className="folder-card__name">{folder.name}</h2>
        <p className="folder-card__count">{folder.imageCount} {folder.imageCount === 1 ? 'image' : 'images'}</p>
      </Link>
    </li>
  );
}

export default function FoldersPage() {
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isPending, error } = useQuery({ queryKey: ['folders'], queryFn: api.folders });

  const create = useMutation({
    mutationFn: api.createFolder,
    onSuccess: ({ folder }) => {
      queryClient.invalidateQueries({ queryKey: ['folders'] });
      navigate(`/folders/${folder.id}`);
    },
  });

  return (
    <>
      <div className="page__head">
        <h1 className="page__title">Your folders</h1>
        <button className="button" onClick={() => setCreating(true)}>New folder</button>
      </div>

      {isPending && <p className="status">Loading your folders…</p>}
      {error && <p className="status status--error" role="alert">{error.message}</p>}

      {data && data.folders.length === 0 && (
        <div className="empty">
          <h2 className="empty__title">Start with a folder</h2>
          <p className="empty__text">Folders keep related images together. Create one, then add images to it.</p>
          <button className="button" onClick={() => setCreating(true)}>Create your first folder</button>
        </div>
      )}

      {data && data.folders.length > 0 && (
        <ul className="folder-grid">
          {data.folders.map((folder) => <FolderCard key={folder.id} folder={folder} />)}
        </ul>
      )}

      {creating && (
        <Modal title="New folder" onClose={() => setCreating(false)}>
          <FolderForm
            submitLabel="Create folder"
            pending={create.isPending}
            error={create.error?.message}
            onSubmit={(values) => create.mutate(values)}
            onCancel={() => setCreating(false)}
          />
        </Modal>
      )}
    </>
  );
}
