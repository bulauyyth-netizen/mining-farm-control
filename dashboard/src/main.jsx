import React from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function App() {
  const [api, setApi] = React.useState("Проверка…");
  const [nodes, setNodes] = React.useState([]);

  React.useEffect(() => {
    const base = import.meta.env.VITE_API_URL || "";
    fetch(`${base}/api/health`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then(() => setApi("Доступен"))
      .catch(() => setApi("Не подключён"));
    fetch(`${base}/api/nodes`)
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => setNodes(data.nodes || []))
      .catch(() => setNodes([]));
  }, []);

  return <main className="shell">
    <header className="topbar">
      <div className="brand"><div className="mark">MF</div><div><strong>Mining Farm Control</strong><small>Центр управления вычислительной фермой</small></div></div>
      <span className="pill">Режим разработки</span>
    </header>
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
    <footer>Версия 0.1.0 · Только мониторинг · Удалённое выполнение команд отключено</footer>
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
