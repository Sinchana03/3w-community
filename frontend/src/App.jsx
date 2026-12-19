import { useCallback, useEffect, useState } from 'react';
import { House, SquarePen, UserRound, ChevronRight, Clock3, HeartHandshake, MessageCircle, ShieldCheck, Sparkles, RefreshCw, ArrowDown, Globe2 } from 'lucide-react';
import { api } from './api';
import { Avatar, Composer, PostCard } from './components';
import { CommunityDialog } from './Dialog';
import { CommunityArt, EmptyArt } from './Artwork';
import './styles.css';

const TOKEN_KEY = '3w-community-token';
function readToken() {
  try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
}
function storeToken(token) {
  try { token ? sessionStorage.setItem(TOKEN_KEY, token) : sessionStorage.removeItem(TOKEN_KEY); } catch { /* Storage can be unavailable in private browsing. */ }
}
function Brand() {
  return <div className="brand"><img src="/mark.svg" alt="" /><div><strong>3W Community</strong><span>Social space</span></div></div>;
}
function Navigation({ onFeed, onCreate, onAccount, mobile = false }) {
  return <nav className={mobile ? 'mobile-nav' : 'side-nav'} aria-label={mobile ? 'Mobile navigation' : 'Main navigation'}>
    <button className="nav-item active" onClick={onFeed} aria-current="page"><House size={21} /><span>Feed</span></button>
    <button className="nav-item" onClick={onCreate}><SquarePen size={21} /><span>Create post</span></button>
    <button className="nav-item" onClick={onAccount}><UserRound size={21} /><span>Account</span></button>
  </nav>;
}
function CommunitySidebar() {
  return <aside className="right-rail" aria-label="Community information">
    <section className="welcome-card">
      <CommunityArt />
      <div className="welcome-content"><span className="welcome-label"><Sparkles size={13} /> 3W COMMUNITY</span>
        <h2>A space to connect.</h2>
        <p>Share ideas, start conversations and discover what others are posting.</p>
      </div>
    </section>
    <section className="tips-card surface">
      <h2>Community tips</h2>
      <div className="tip"><span className="tip-icon mint"><HeartHandshake size={19} /></span><div><strong>Be respectful</strong><p>Keep conversations kind and welcoming.</p></div></div>
      <div className="tip"><span className="tip-icon apricot"><MessageCircle size={19} /></span><div><strong>Join in</strong><p>Share thoughts and connect through comments.</p></div></div>
      <div className="tip"><span className="tip-icon lilac"><ShieldCheck size={19} /></span><div><strong>Share thoughtfully</strong><p>Post content you have permission to share.</p></div></div>
    </section>
  </aside>;
}

export default function App() {
  const [token, setToken] = useState(readToken);
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState(null);
  const [posts, setPosts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const expire = useCallback(() => {
    storeToken(''); setToken(''); setUser(null);
  }, []);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    api('/api/auth/me', { token, signal: controller.signal }).then(result => setUser(result.user)).catch(err => {
      if (err.status === 401) expire();
    });
    return () => controller.abort();
  }, [token, expire]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    api('/api/posts', { token, signal: controller.signal }).then(result => {
      setPosts(result.posts); setCursor(result.nextCursor);
    }).catch(err => {
      if (err.name === 'AbortError') return;
      if (err.status === 401) expire();
      else setError(err.message);
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, reload, expire]);
  function authenticated(result) {
    storeToken(result.token); setToken(result.token); setUser(result.user);
  }
  function goFeed() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function create() {
    if (!user) { setMode('login'); return; }
    document.getElementById('composer')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.getElementById('post-text')?.focus({ preventScroll: true });
  }
  function account() { setMode(user ? 'account' : 'login'); }
  function updatePost(next) { setPosts(current => current.map(post => post.id === next.id ? next : post)); }
  function created(post) {
    setPosts(current => [post, ...current.filter(item => item.id !== post.id)]);
    setError('');
  }
  async function loadMore() {
    if (!cursor || moreLoading) return;
    setMoreLoading(true); setError('');
    try {
      const result = await api('/api/posts?cursor=' + encodeURIComponent(cursor), { token });
      setPosts(current => [...current, ...result.posts.filter(item => !current.some(post => post.id === item.id))]);
      setCursor(result.nextCursor);
    } catch (err) {
      if (err.status === 401) expire();
      setError(err.message);
    } finally { setMoreLoading(false); }
  }
  return <div className="app-shell">
    <aside className="sidebar">
      <Brand />
      <div className="nav-caption">WORKSPACE</div>
      <Navigation onFeed={goFeed} onCreate={create} onAccount={account} />
      <div className="sidebar-bottom">
        <div className="sidebar-divider" />
        {user ? <button className="profile-button" onClick={account}><Avatar name={user.username} size="small" /><span><strong>{user.username}</strong><small>View account</small></span><ChevronRight size={16} /></button>
          : <button className="profile-button" onClick={account}><span className="guest-avatar"><UserRound size={19} /></span><span><strong>Guest account</strong><small>Log in to participate</small></span><ChevronRight size={16} /></button>}
      </div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="desktop-crumb"><span>Community</span><ChevronRight size={15} /><strong>Feed</strong></div>
        <div className="mobile-brand"><Brand /></div>
        <div className="header-actions">{user ? <button className="header-account" onClick={account}><Avatar name={user.username} size="small" /> <span>{user.username}</span></button>
          : <><button className="login-button" onClick={() => setMode('login')}>Log in</button><button className="button primary" onClick={() => setMode('signup')}>Sign up</button></>}</div>
      </header>
      <main className="content-layout">
        <div className="feed-column">
          <section className="page-heading">
            <div className="eyebrow"><span /> COMMUNITY SPACE</div>
            <h1>Community feed</h1>
            <p>Discover updates, share ideas and join the conversation.</p>
          </section>
          <Composer user={user} token={token} onLogin={() => setMode('login')} onCreated={created} onExpired={expire} />
          <section className="feed-section" aria-label="Community posts">
            <div className="feed-heading"><div className="feed-title"><h2>Latest posts</h2><span className="public-tag"><Globe2 size={13} /> Public</span></div><div className="feed-controls"><span className="sort-label"><Clock3 size={15} /> Newest first</span><button className="refresh-button" aria-label="Refresh feed" title="Refresh feed" onClick={() => setReload(v => v + 1)} disabled={loading}><RefreshCw size={15} /></button></div></div>
            {loading ? <div className="surface state-card" role="status">Loading community posts…</div> : <>
              {error && <div className="surface state-card" role="alert"><p>{error}</p><button className="button secondary" onClick={() => cursor && posts.length ? loadMore() : setReload(v => v + 1)}><RefreshCw size={15} /> Retry</button></div>}
              {!error && posts.length === 0 && <div className="surface empty-state">
                <EmptyArt /><h3>No posts yet</h3><p>Be the first to share something with the community.</p>
                <button className="button secondary" onClick={create}><SquarePen size={16} /> Write a post</button>
              </div>}
              <div className="post-list">{posts.map(post => <PostCard key={post.id} post={post} user={user} token={token} onUpdate={updatePost} onLogin={() => setMode('login')} onExpired={expire} />)}</div>
              {cursor && !error && <button className="button secondary load-more" onClick={loadMore} disabled={moreLoading}><ArrowDown size={16} /> {moreLoading ? 'Loading…' : 'Load more posts'}</button>}
            </>}
          </section>
        </div>
        <CommunitySidebar />
      </main>
    </div>
    <Navigation mobile onFeed={goFeed} onCreate={create} onAccount={account} />
    <CommunityDialog mode={mode} setMode={setMode} user={user} onAuthenticated={authenticated} onLogout={expire} />
  </div>;
}
