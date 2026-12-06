import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function App() {
  const [configured, setConfigured] = React.useState(null);
  const [authenticated, setAuthenticated] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [api, setApi] = React.useState("Проверка…");
  const [nodes, setNodes] = React.useState([]);

  const refresh = React.useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" });
      const data = await response.json();
      setConfigured(data.configured);
      setAuthenticated(data.authenticated);
      setApi("Доступен");
      if (data.authenticated) {
        const nodeResponse = await fetch("/api/nodes", { credentials: "same-origin", cache: "no-store" });
        if (nodeResponse.ok) {
          const nodeData = await nodeResponse.json();
          setNodes(nodeData.nodes || []);
        } else {
          setAuthenticated(false);
        }
      }
    } catch {
      setApi("Не подключён");
    }
  }, []);

  React.useEffect(() => { refresh(); }, [refresh]);

  async function login(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Не удалось войти.");
      setPassword("");
      await refresh();
    } catch (e) {
      setError(e.message || "Ошибка входа.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    setAuthenticated(false);
    setNodes([]);
  }

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><div className="mark">MF</div><div><strong>Mining Farm Control</strong><small>Центр управления вычислительной фермой</small></div></div>
      {authenticated ? <button className="logout" onClick={logout}>Выйти</button> : <span className="pill">Защищённый доступ</span>}
    </header>
    {!authenticated ? <section className="login-wrap">
      <form className="login-card" onSubmit={login}>
        <p className="eyebrow">ADMINISTRATOR ACCESS</p>
        <h1>Вход в панель</h1>
        <p className="muted">Введите пароль администратора для доступа к мониторингу фермы.</p>
        {configured === false ? <div className="notice warning">Авторизация ещё не настроена. Добавьте ADMIN_PASSWORD и SESSION_SECRET в Render → Environment, затем перезапустите сервис.</div> : null}
        {configured === true ? <>
          <label htmlFor="admin-password">Пароль администратора</label>
          <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={1} />
          {error ? <div className="notice error">{error}</div> : null}
          <button className="primary" type="submit" disabled={busy || !password}>{busy ? "Проверка…" : "Войти"}</button>
        </> : null}
        {configured === null ? <p className="muted">Проверяем настройки авторизации…</p> : null}
        <small className="login-foot">Соединение: {api} · Сессия защищена HttpOnly cookie</small>
      </form>
    </section> : <>
      <section className="hero">
        <div><p className="eyebrow">ОБЗОР ФЕРМЫ</p><h1>Панель управления</h1><p className="muted">Централизованный мониторинг устройств и параметров.</p></div>
        <div className="status"><span className="dot"></span><div><strong>Майнинг выключен</strong><small>Безопасное состояние по умолчанию</small></div></div>
      </section>
      <section className="cards">
        <article className="card"><span>Компьютеры</span><strong>{nodes.length}</strong><small>Зарегистрировано устройств</small></article>
        <article className="card"><span>API</span><strong className="small-value">{api}</strong><small>Состояние сервера</small></article>
        <article className="card"><span>Майнинг</span><strong className="small-value">Выключен</strong><small>Запуск пока не реализован</small></article>
      </section>
      <section className="panel">
        <div className="panel-head"><div><h2>Подключённые компьютеры</h2><p className="muted">Устройства появятся после безопасной регистрации агента.</p></div><span className="count">{nodes.length} устройств</span></div>
        {nodes.length === 0 ? <div className="empty"><div className="empty-icon">⌘</div><strong>Пока нет подключённых компьютеров</strong><p>На следующем этапе добавим регистрацию агента и сбор телеметрии.</p></div> : <div className="node-list">{nodes.map((node) => <div className="node" key={node.id}>{node.name || node.id}</div>)}</div>}
      </section>
      <footer>Версия 0.2.0 · Только мониторинг · Удалённое выполнение команд отключено</footer>
    </>}
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
