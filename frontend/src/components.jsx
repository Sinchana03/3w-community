import { useEffect, useState } from 'react';
import { Heart, MessageCircle, Send, ImagePlus, X } from 'lucide-react';
import { api, API_URL } from './api';
import { relativeTime } from './format';

const colors = ['sage', 'peach', 'lavender', 'blue', 'sand'];
export function Avatar({ name, size = 'normal' }) {
  const label = name || 'Guest';
  const color = colors[Array.from(label).reduce((sum, char) => sum + char.charCodeAt(0), 0) % colors.length];
  return <span className={'avatar ' + color + ' ' + size} aria-hidden="true">{label.slice(0, 2).toUpperCase()}</span>;
}
export function Composer({ user, token, onLogin, onCreated, onExpired }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    setText(''); setFile(null); setError('');
  }, [user?.id]);
  function pick(event) {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type) || selected.size > 2 * 1024 * 1024) {
      setError('Choose a JPEG, PNG or WebP image up to 2 MB.');
      return;
    }
    setError(''); setFile(selected);
  }
  async function submit(event) {
    event.preventDefault();
    if (!user) { onLogin(); return; }
    if (!text.trim() && !file) { setError('Add some text or an image first.'); return; }
    setBusy(true); setError('');
    const body = new FormData();
    body.append('text', text.trim());
    if (file) body.append('image', file);
    try {
      const result = await api('/api/posts', { token, method: 'POST', body });
      onCreated(result.post);
      setText(''); setFile(null);
    } catch (err) {
      if (err.status === 401) onExpired();
      setError(err.message);
    } finally { setBusy(false); }
  }
  return (
    <form className="composer surface" onSubmit={submit} id="composer">
      <div className="composer-main">
        <Avatar name={user?.username} />
        {user ? <textarea id="post-text" aria-label="Post text" placeholder="What would you like to share?" value={text} onChange={e => setText(e.target.value)} maxLength={2000} rows={2} />
          : <button type="button" className="guest-prompt" onClick={onLogin}>What would you like to share?</button>}
      </div>
      {preview && <div className="image-preview"><img src={preview} alt="Selected post preview" /><button type="button" className="icon-button" aria-label="Remove image" onClick={() => setFile(null)}><X size={16} /></button></div>}
      <div className="composer-footer">
        {user ? <label className="attach-button"><ImagePlus size={19} /> Add image<input className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} /></label>
          : <button type="button" className="attach-button" onClick={onLogin}><ImagePlus size={19} /> Add image</button>}
        <button className="button primary" type="submit" disabled={busy}>{busy ? 'Posting…' : 'Create post'} <Send size={16} /></button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

export function PostCard({ post, user, token, onUpdate, onLogin, onExpired }) {
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  async function loadComments() {
    setLoading(true); setError('');
    try {
      const result = await api('/api/posts/' + post.id + '/comments');
      setComments(result.comments);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  function toggleComments() {
    setOpen(!open);
    if (!open && comments === null && !loading) loadComments();
  }
  async function like() {
    if (!user) { onLogin(); return; }
    if (busy) return;
    const previous = post;
    setBusy(true); setError('');
    onUpdate({ ...post, liked: !post.liked, likesCount: post.likesCount + (post.liked ? -1 : 1) });
    try {
      const result = await api('/api/posts/' + post.id + '/like', { token, method: post.liked ? 'DELETE' : 'PUT' });
      onUpdate(result.post);
    } catch (err) {
      onUpdate(previous);
      if (err.status === 401) onExpired();
      setError(err.message);
    } finally { setBusy(false); }
  }
  async function addComment(event) {
    event.preventDefault();
    if (!user) { onLogin(); return; }
    const text = draft.trim();
    if (!text || busy) return;
    const previous = post;
    const previousComments = comments || [];
    const temporary = { id: 'pending', username: user.username, text, createdAt: new Date().toISOString() };
    setBusy(true); setError(''); setDraft('');
    setComments([...previousComments, temporary]);
    onUpdate({ ...post, commentsCount: post.commentsCount + 1 });
    try {
      const result = await api('/api/posts/' + post.id + '/comments', { token, method: 'POST', body: { text } });
      setComments([...previousComments, result.comment]);
      onUpdate(result.post);
    } catch (err) {
      setComments(previousComments); setDraft(text); onUpdate(previous);
      if (err.status === 401) onExpired();
      setError(err.message);
    } finally { setBusy(false); }
  }
  return (
    <article className="post-card surface">
      <div className="post-header">
        <Avatar name={post.author.username} />
        <div><h3>{post.author.username}</h3><time dateTime={post.createdAt}>{relativeTime(post.createdAt)}</time></div>
      </div>
      {post.text && <p className="post-text">{post.text}</p>}
      {post.imageUrl && <img className="post-image" src={API_URL + post.imageUrl} alt={'Image shared by ' + post.author.username} loading="lazy" />}
      <div className="post-actions">
        <button className={post.liked ? 'action liked' : 'action'} aria-pressed={post.liked} onClick={like} disabled={busy}><Heart size={19} fill={post.liked ? 'currentColor' : 'none'} /> {post.likesCount} <span>likes</span></button>
        <button className="action" aria-expanded={open} onClick={toggleComments}><MessageCircle size={19} /> {post.commentsCount} <span>comments</span></button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {open && <div className="comments">
        {loading && <p className="muted">Loading comments…</p>}
        {!loading && comments === null && <button className="text-button" onClick={loadComments}>Retry loading comments</button>}
        {comments?.length === 0 && <p className="muted">No comments yet. Start the conversation.</p>}
        {comments?.map(comment => <div className="comment" key={comment.id}>
          <Avatar name={comment.username} size="small" />
          <div><strong>{comment.username}</strong><time dateTime={comment.createdAt}>{relativeTime(comment.createdAt)}</time><p>{comment.text}</p></div>
        </div>)}
        {user ? <form className="comment-form" onSubmit={addComment}>
          <input aria-label="Write a comment" placeholder="Write a comment…" value={draft} onChange={e => setDraft(e.target.value)} maxLength={1000} required />
          <button className="button primary" disabled={busy || !draft.trim()} aria-label="Send comment"><Send size={16} /></button>
        </form> : <button className="text-button" onClick={onLogin}>Log in to comment</button>}
      </div>}
    </article>
  );
}
