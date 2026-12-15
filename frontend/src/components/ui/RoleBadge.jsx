import { Badge } from './Badge';

export function RoleBadge({ role, className = '' }) {
  if (!role) return null;
  return (
    <Badge
      variant="blue"
      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wider uppercase ${className}`}
    >
      {role}
    </Badge>
  );
}
