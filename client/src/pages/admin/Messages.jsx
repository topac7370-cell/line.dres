import { useEffect, useState } from 'react';
import { Mail, MailOpen, Inbox } from 'lucide-react';
import { api } from '../../lib/api';
import { useSeo } from '../../lib/seo';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate, truncate } from '../../lib/format';
import { safeText } from '../../lib/sanitize';

export default function AdminMessages() {
  useSeo('پیام‌های تماس');
  const { toast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/messages')
      .then((d) => setItems(d.items || []))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const markRead = async (m) => {
    if (m.isRead) return;
    try {
      await api.patch(`/admin/messages/${m.id}/read`, {});
      setItems((list) => list.map((x) => (x.id === m.id ? { ...x, isRead: true } : x)));
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const unread = items.filter((m) => !m.isRead).length;

  if (loading) {
    return (
      <div className="loading-block">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="fade-up">
      <div className="admin-head">
        <h1>پیام‌های تماس با ما</h1>
        {unread > 0 && (
          <span className="status-badge status-PENDING">خوانده‌نشده: {unread.toLocaleString('fa-IR')}</span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          <Inbox size={48} />
          <h3>پیامی وجود ندارد</h3>
          <p>پیام‌های فرم «تماس با ما» اینجا نمایش داده می‌شوند.</p>
        </div>
      ) : (
        <div className="flex" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
          {items.map((m) => (
            <div
              key={m.id}
              className="card card-pad fade-up"
              style={{
                borderColor: m.isRead ? 'var(--border-soft)' : 'var(--gold-border)',
                background: m.isRead ? 'var(--bg-2)' : 'rgba(201,164,76,0.04)',
              }}
              onClick={() => markRead(m)}
            >
              <div className="flex-between">
                <div className="flex" style={{ gap: 10 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      background: 'var(--gold-soft)',
                      color: 'var(--gold)',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 800,
                    }}
                  >
                    {safeText(m.name).charAt(0)}
                  </div>
                  <div>
                    <div style={{ color: 'var(--cream)', fontWeight: 700, fontSize: 14.5 }}>
                      {safeText(m.name)}
                      {!m.isRead && (
                        <span className="badge badge-new" style={{ marginInlineStart: 8 }}>
                          جدید
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
                      <span style={{ direction: 'ltr', display: 'inline-block' }}>{m.mobile}</span>
                      {m.email && ` • ${m.email}`} • {formatDate(m.createdAt, true)}
                    </div>
                  </div>
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    markRead(m);
                  }}
                >
                  {m.isRead ? <MailOpen size={15} /> : <Mail size={15} />}
                  {m.isRead ? 'خوانده شده' : 'علامت‌گذاری'}
                </button>
              </div>
              {m.subject && (
                <div style={{ marginTop: 12, color: 'var(--gold-2)', fontWeight: 700, fontSize: 14 }}>
                  {safeText(m.subject)}
                </div>
              )}
              <p style={{ marginTop: 8, color: 'var(--text-2)', fontSize: 14, lineHeight: 2.1 }}>
                {safeText(m.message)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
