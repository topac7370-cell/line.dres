import { Link } from 'react-router-dom';

/** حالت خالی یکسان برای لیست‌ها */
export default function EmptyState({ icon: Icon, title, description, action, actionTo }) {
  return (
    <div className="empty-state fade-up">
      {Icon && <Icon size={52} strokeWidth={1.4} />}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && actionTo && (
        <Link to={actionTo} className="btn btn-primary">
          {action}
        </Link>
      )}
    </div>
  );
}
