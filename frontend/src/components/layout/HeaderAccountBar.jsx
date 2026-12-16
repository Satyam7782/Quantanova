import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../contexts/AuthContext';
import { ADMIN_ROLE_PERMISSIONS } from '../../utils/constants';
import { RoleBadge } from '../ui/RoleBadge';
import { UserAvatar } from '../ui/UserAvatar';
import { NotificationBell } from './NotificationBell';

export function HeaderAccountBar({ compact = false, onProfileNavigate }) {
  const auth = useContext(AuthContext);
  const user = auth?.user;

  if (!user) {
    return null;
  }

  const isAdminRole = Boolean(user.role && ADMIN_ROLE_PERMISSIONS[user.role]);
  const profilePath = isAdminRole ? '/admin/profile' : '/portal/profile';
  const fullName = user.fullName || 'Account';

  return (
    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
      <NotificationBell />

      <Link
        to={profilePath}
        onClick={onProfileNavigate}
        aria-label={`Open profile for ${fullName}`}
        className="flex items-center gap-2.5 rounded-full border border-[#D4AF37]/25 bg-[#0A0A0A] pl-3 pr-1.5 py-1 hover:border-[#D4AF37]/60 transition-colors min-w-0"
      >
        <div className={`min-w-0 text-right ${compact ? 'flex items-center gap-2' : 'hidden sm:flex sm:items-center sm:gap-2'}`}>
          <span className="truncate max-w-[130px] text-xs font-medium text-[#F5F5F5]">
            {fullName}
          </span>
          <RoleBadge role={user.role} />
        </div>
        <UserAvatar fullName={fullName} avatarUrl={user.avatarUrl} size="sm" />
      </Link>
    </div>
  );
}
