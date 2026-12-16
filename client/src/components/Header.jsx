import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import Logo from './Logo';

export default function Header({ user }) {
  const queryClient = useQueryClient();
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      queryClient.clear();
      queryClient.setQueryData(['me'], null);
    },
  });

  return (
    <header className="header">
      <div className="header__inner">
        <Link to="/" className="header__brand">
          <Logo />
          <span className="header__name">IMAGE<b>HAUS</b></span>
        </Link>
        <div className="header__user">
          <span className="header__greeting">{user.displayName}</span>
          <button className="button button--quiet" onClick={() => logout.mutate()} disabled={logout.isPending}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
