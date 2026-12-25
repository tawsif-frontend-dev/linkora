import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../../Components/Header.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import * as api from "../../api/discuss.js";
import "./Discuss.css";

const TOPICS = ["general", "help", "code", "showcase"];

const Byline = ({ p }) => (
  <p className="muted dc-by">
    <Link to={`/user/${p.username}`}>{p.displayName || p.username}</Link>
    <time>{new Date(p.createdAt).toLocaleDateString()}</time>
  </p>
);

function useLoad(fn) {
  const [state, setState] = useState({});
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    fn(c.signal)
      .then((data) => setState({ data }))
      .catch((e) => e.name !== "AbortError" && setState({ error: e.message }));
    return () => c.abort();
  }, [fn, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

function Form({ onSend, label, withTitle }) {
  const { token } = useAuth();
  const [v, setV] = useState({ title: "", body: "", topic: "general" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!token) return <p className="muted"><Link to="/signin">Sign in</Link> to join the discussion.</p>;
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSend(v, token);
      setV({ ...v, title: "", body: "" });
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };
  return (
    <form className="dc-form" onSubmit={submit}>
      {withTitle && (
        <>
          <input aria-label="Title" placeholder="What do you want to ask or share?" maxLength={150} required value={v.title} onChange={set("title")} />
          <select aria-label="Topic" value={v.topic} onChange={set("topic")}>
            {TOPICS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </>
      )}
      <textarea aria-label="Details" placeholder="Write the details" rows={4} maxLength={withTitle ? 5000 : 3000} required value={v.body} onChange={set("body")} />
      {error && <p role="alert" className="dc-error">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Sending…" : label}</button>
    </form>
  );
}

function Thread({ id, onBack }) {
  const { account, token } = useAuth();
  const load = useCallback((s) => api.getDiscussion(id, s), [id]);
  const { data, error, reload } = useLoad(load);
  const [failed, setFailed] = useState("");
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  const { item, replies } = data;
  const remove = async () => {
    if (!window.confirm("Delete this discussion and its replies?")) return;
    try {
      await api.deleteDiscussion(id, token);
      onBack();
    } catch (e) {
      setFailed(e.message);
    }
  };
  return (
    <>
      <button className="btn btn-ghost" onClick={onBack}>All discussions</button>
      <article>
        <h1>{item.title}</h1>
        <Byline p={item} />
        <p className="dc-text">{item.body}</p>
        {account?.id === item.authorId && <button className="btn btn-ghost" onClick={remove}>Delete</button>}
        {failed && <p role="alert" className="dc-error">{failed}</p>}
      </article>
      <h2>Replies ({replies.length})</h2>
      {replies.map((x) => (
        <div className="dc-reply" key={x.id}>
          <Byline p={x} />
          <p className="dc-text">{x.body}</p>
        </div>
      ))}
      <Form label="Post reply" onSend={async (v, t) => { await api.addReply(id, v.body, t); reload(); }} />
    </>
  );
}

function List({ onOpen }) {
  const [topic, setTopic] = useState("");
  const [page, setPage] = useState(0);
  const load = useCallback((s) => api.listDiscussions(topic, page, s), [topic, page]);
  const { data, error, reload } = useLoad(load);
  return (
    <>
      <h1>Discuss</h1>
      <Form withTitle label="Start discussion" onSend={async (v, t) => { await api.createDiscussion(v, t); setPage(0); reload(); }} />
      <nav className="dc-tabs" aria-label="Topics">
        {["", ...TOPICS].map((t) => (
          <button key={t} aria-pressed={topic === t} onClick={() => { setTopic(t); setPage(0); }}>{t || "all"}</button>
        ))}
      </nav>
      {error && <p role="alert">{error}</p>}
      {data?.items.length === 0 && <p className="muted">Nothing here yet. Start the first discussion.</p>}
      {data?.items.map((p) => (
        <button className="dc-row" key={p.id} onClick={() => onOpen(p.id)}>
          <strong>{p.title}</strong>
          <span className="muted">{p.topic}, {p.replyCount} replies, by {p.displayName || p.username}</span>
        </button>
      ))}
      <div className="dc-tabs">
        {page > 0 && <button onClick={() => setPage(page - 1)}>Newer</button>}
        {data?.items.length === 20 && <button onClick={() => setPage(page + 1)}>Older</button>}
      </div>
    </>
  );
}

export default function Discuss() {
  const [params, setParams] = useSearchParams();
  const id = params.get("id");
  return (
    <>
      <Header />
      <main className="dc">
        {id ? <Thread key={id} id={id} onBack={() => setParams({})} /> : <List onOpen={(x) => setParams({ id: x })} />}
      </main>
    </>
  );
}
