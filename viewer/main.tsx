import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Site, Person } from "../src/model.ts";
import { Tree } from "./Tree";
import { FamilyMap } from "./Map";
import { relationship } from "./kinship";
import "./style.css";

function Avatar({ person }: { person: Person }) {
  return person.photo ? (
    <img className="avatar" src={person.photo} alt="" />
  ) : (
    <span className="avatar mono">{person.initials}</span>
  );
}
const tabs = ["People", "Tree", "Map"] as const;
type Tab = (typeof tabs)[number];
function route(data: Site) {
  const q = new URLSearchParams(location.hash.slice(1));
  const tab = tabs.find((t) => t.toLowerCase() === q.get("view")) || "Tree";
  const person = data.people.find((p) => p.id === q.get("person"))?.id || "";
  return { tab, person };
}
function App({ data }: { data: Site }) {
  const initial = route(data);
  const [tab, setTab] = useState<Tab>(initial.tab),
    [id, setId] = useState(initial.person),
    [focus, setFocus] = useState(initial.person ? 1 : 0);
  const [query, setQuery] = useState(""),
    [viewer, setViewer] = useState(() => {
      try {
        return localStorage.getItem("viewer:" + data.title) || "";
      } catch {
        return "";
      }
    });
  const [showProfile, setProfile] = useState(Boolean(initial.person)),
    [copied, setCopied] = useState("");
  const person = data.people.find((p) => p.id === id),
    self = data.people.find((p) => p.id === viewer);
  function navigate(next: Tab, who: string, inspect = false) {
    setTab(next);
    setId(who);
    setProfile(inspect);
    setQuery("");
    setCopied("");
    if (inspect) setFocus((n) => n + 1);
    const params = new URLSearchParams({ view: next.toLowerCase() });
    if (who) params.set("person", who);
    if (location.hash !== "#" + params)
      history.pushState(null, "", "#" + params);
  }
  useEffect(() => {
    document.title = data.title;
    function restore() {
      const r = route(data);
      setTab(r.tab);
      setId(r.person);
      setProfile(!!r.person);
      setFocus((n) => n + 1);
      setQuery("");
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [data]);
  const search = data.people.filter((p) =>
    (p.name + " " + p.id)
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );
  function inspect(who: string) {
    navigate("Tree", who, true);
  }
  const relatives = person
    ? new Set(
        data.families
          .filter((f) => [...f.parents, ...f.children].includes(person.id))
          .flatMap((f) => [...f.parents, ...f.children])
          .filter((k) => k !== person.id),
      )
    : new Set<string>();
  return (
    <>
      <header>
        <span className="mark" aria-hidden="true">
          ❧
        </span>
        <strong>{data.title}</strong>
        <label className="viewAs">
          <span>Viewing as</span>
          <select
            aria-label="Viewing as"
            value={self?.id || ""}
            onChange={(e) => {
              setViewer(e.target.value);
              try {
                localStorage.setItem("viewer:" + data.title, e.target.value);
              } catch {}
            }}
          >
            <option value="">Choose person</option>
            {data.people.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name} · {p.id}
              </option>
            ))}
          </select>
        </label>
      </header>
      <main className={"screen " + tab.toLowerCase()}>
        <div className="heading">
          <h1>
            {tab === "Tree"
              ? "Family tree"
              : tab === "Map"
                ? "Family map"
                : "People"}
          </h1>
          {tab !== "Map" && (
            <div className="search">
              <input
                type="search"
                aria-label="Search people"
                placeholder="Search people"
                value={query}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setQuery("");
                  if (e.key === "Enter" && query && search.length)
                    inspect(search[0].id);
                }}
                onChange={(e) => setQuery(e.target.value)}
              />
              {tab === "Tree" && query && (
                <div className="results">
                  {search.length ? (
                    search.slice(0, 40).map((p) => (
                      <button key={p.id} onClick={() => inspect(p.id)}>
                        {p.name}
                        <small>
                          {p.birth || p.id} · {p.id}
                        </small>
                      </button>
                    ))
                  ) : (
                    <p>No people found.</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        {tab === "Tree" && (
          <>
            <Tree data={data} selected={id} focus={focus} onSelect={inspect} />
            {person && showProfile && (
              <aside className="profile">
                <Avatar person={person} />
                <div className="bio">
                  <h2>{person.name}</h2>
                  <p>
                    {[
                      self ? relationship(data, self.id, person.id) : "",
                      person.birth ? "Born " + person.birth : "",
                      person.death ? "Died " + person.death : "",
                      person.city,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <details>
                    <summary>Family and sharing</summary>
                    <div className="relatives">
                      {data.people
                        .filter((p) => relatives.has(p.id))
                        .map((p) => (
                          <button key={p.id} onClick={() => inspect(p.id)}>
                            {p.name}
                          </button>
                        ))}
                    </div>
                    <button
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(location.href);
                          setCopied("Link copied");
                        } catch {
                          setCopied(location.href);
                        }
                      }}
                    >
                      Copy person link
                    </button>{" "}
                    <small role="status">{copied}</small>
                  </details>
                </div>
                <button
                  className="close"
                  aria-label="Close profile"
                  onClick={() => navigate("Tree", "")}
                >
                  ×
                </button>
              </aside>
            )}
          </>
        )}
        {tab === "People" && (
          <section className="directory">
            {search.map((p) => (
              <button className="card" key={p.id} onClick={() => inspect(p.id)}>
                <Avatar person={p} />
                <strong>{p.name}</strong>
                <small>{p.city}</small>
              </button>
            ))}
            {!search.length && <p>No people found.</p>}
          </section>
        )}
        {tab === "Map" && <FamilyMap data={data} onSelect={inspect} />}
      </main>
      <nav aria-label="Main navigation">
        {tabs.map((t, i) => (
          <button
            key={t}
            aria-current={tab === t ? "page" : undefined}
            onClick={() => navigate(t, id, t === "Tree" && !!id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={
                  [
                    "M16 20H3v-2a6.5 6.5 0 0 1 13 0ZM13 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM16 5a3 3 0 0 1 0 6m2 2a5 5 0 0 1 3 5",
                    "M10 2h4v4h-4zM2 17h5v5H2zM17 17h5v5h-5zM12 6v5M4.5 17v-6h15v6",
                    "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
                  ][i]
                }
              />
            </svg>
            {t}
          </button>
        ))}
      </nav>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
fetch("./archive.json")
  .then((r) => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then((data) => root.render(<App data={data} />))
  .catch(() => root.render(<p>Could not load the family archive.</p>));
