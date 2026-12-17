"use client";
import { useState, useEffect } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { request, useLive } from "../../widgets";
import { Ticket, Badge, Rows, statuses, priorities } from "../../ui";
import { createTicket } from "./actions";
import Link from "next/link";
function Toast({ text }: { text: string }) {
  const [visible, set] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => set(false), 3000);
    return () => clearTimeout(timer);
  }, []);
  return visible ? (
    <div role="status" className="toast">
      {text}
    </div>
  ) : null;
}
function Options({ values }: { values: string[] }) {
  return values.map((v) => (
    <option key={v} value={v}>
      {v.replace("_", " ")}
    </option>
  ));
}
export function useTickets(query: string) {
  return useQuery<{ items: Ticket[]; total: number }>({
    queryKey: ["list", query],
    queryFn: () => request("tickets?" + query),
  });
}
export function Queue() {
  useLive();
  const client = useQueryClient();
  const [filters, set] = useState({ status: "", priority: "", search: "" }),
    [page, go] = useState(1),
    [show, toggle] = useState(false),
    [error, msg] = useState(""),
    [success, done] = useState(0);
  const { data, isError } = useTickets(
    new URLSearchParams({ ...filters, page: String(page) }).toString(),
  );
  return (
    <>
      <div className="bar">
        <h1>Tickets</h1>
        <button onClick={() => toggle(!show)}>
          {show ? "Cancel" : "+ New ticket"}
        </button>
      </div>
      {show && (
        <form
          className="panel mb-4"
          action={async (form) => {
            try {
              if (!(await createTicket(form)))
                return msg("Enter a title and description.");
              toggle(false);
              msg("");
              set({ status: "", priority: "", search: "" });
              go(1);
              client.invalidateQueries();
              done(Date.now());
            } catch {
              msg("Could not create ticket. Please try again.");
            }
          }}
        >
          <label>
            Title
            <input name="title" required maxLength={120} />
          </label>
          <label>
            Description
            <textarea name="description" required maxLength={3000} />
          </label>
          <label>
            Priority
            <select name="priority" defaultValue="medium">
              <Options values={priorities} />
            </select>
          </label>
          {error && <span role="alert">{error}</span>}
          <button>Create ticket</button>
        </form>
      )}
      {!!success && <Toast key={success} text="Ticket created" />}
      <div className="bar mb-5">
        <label className="grow">
          Search
          <input
            placeholder="Search tickets"
            value={filters.search}
            onChange={(e) => {
              set({ ...filters, search: e.target.value });
              go(1);
            }}
          />
        </label>
        {(["status", "priority"] as const).map((k) => (
          <label key={k} className="capitalize">
            {k}
            <select
              value={filters[k]}
              onChange={(e) => {
                set({ ...filters, [k]: e.target.value });
                go(1);
              }}
            >
              <option value="">
                All {k === "status" ? "statuses" : "priorities"}
              </option>
              <Options values={k === "status" ? statuses : priorities} />
            </select>
          </label>
        ))}
      </div>
      {data ? (
        <>
          <Rows items={data.items} />
          <div className="bar mt-4">
            <button disabled={page === 1} onClick={() => go(page - 1)}>
              Previous
            </button>
            Page {page} · {data.total} tickets
            <button
              disabled={page * 5 >= data.total}
              onClick={() => go(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      ) : isError ? (
        <p role="alert">Could not load tickets.</p>
      ) : (
        <div className="panel animate-pulse h-48">Loading…</div>
      )}
    </>
  );
}
export function Detail({ initial, role }: { initial: Ticket; role: string }) {
  useLive();
  const client = useQueryClient(),
    path = "tickets/" + initial.id,
    key = [path];
  const { data: t } = useQuery<Ticket>({
    queryKey: key,
    queryFn: () => request(path),
    initialData: initial,
  });
  const [message, set] = useState(""),
    [success, done] = useState(0);
  const change = useMutation({
    mutationFn: (status: string) => request(path, "PATCH", { status }),
    onMutate: async (status) => {
      set("");
      await client.cancelQueries({ queryKey: key });
      const old = client.getQueryData<Ticket>(key)!;
      client.setQueryData(key, { ...old, status });
      return old;
    },
    onError: (e, _, old) => {
      client.setQueryData(key, old);
      set(e.message);
    },
    onSuccess: () => done(Date.now()),
    onSettled: () => client.invalidateQueries(),
  });
  return (
    <>
      <Link href="/tickets">← Tickets / #{t.id}</Link>
      <h1>{t.title}</h1>
      <section className="panel">
        <div className="bar">
          <Badge value={t.status} />
          <small>{t.priority} priority</small>
          {role !== "customer" && (
            <label>
              Change status
              <select
                disabled={change.isPending}
                value={t.status}
                onChange={(e) => change.mutate(e.target.value)}
              >
                <Options values={statuses} />
              </select>
            </label>
          )}
        </div>
        {message && <span role="alert">{message}</span>}
        <p>{t.description}</p>
      </section>
      <h2 className="my-4">Comments ({t.comments.length})</h2>
      {t.comments.map((c) => (
        <div className="panel mb-3" key={c.id}>
          <strong>{c.author}</strong> · {c.body}
        </div>
      ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          try {
            await request(path + "/comments", "POST", {
              body: new FormData(form).get("body"),
            });
            form.reset();
            set("");
            client.invalidateQueries();
            done(Date.now());
          } catch (e) {
            set((e as Error).message);
          }
        }}
      >
        <label>
          Add a comment
          <textarea name="body" required maxLength={3000} />
        </label>
        <button>Post comment</button>
      </form>
      {!!success && <Toast key={success} text="Ticket updated" />}
    </>
  );
}
type User = { id: number; name: string; email: string; role: string };
export function Roles({ users, self }: { users: User[]; self: number }) {
  const [rows, set] = useState(users),
    [error, msg] = useState(""),
    [saved, done] = useState(0);
  return (
    <div className="panel">
      {rows.map((u) => (
        <div className="row" key={u.id}>
          <strong>{u.name}</strong>
          <small className="grow">{u.email}</small>
          <select
            className="max-w-44"
            aria-label={"Role for " + u.name}
            disabled={self === u.id}
            value={u.role}
            onChange={async (e) => {
              const role = e.target.value;
              try {
                await request("users/" + u.id + "/role", "PATCH", { role });
                set(rows.map((v) => (v.id === u.id ? { ...u, role } : v)));
                msg("");
                done(Date.now());
              } catch (e) {
                msg((e as Error).message);
              }
            }}
          >
            <Options values={["admin", "agent", "customer"]} />
          </select>
        </div>
      ))}
      {error && <span role="alert">{error}</span>}
      {!!saved && <Toast key={saved} text="Role updated" />}
    </div>
  );
}
