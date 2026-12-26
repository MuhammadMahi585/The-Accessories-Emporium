"use client";
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { FiCheck, FiExternalLink } from "react-icons/fi";
import { RANGES } from "@/app/lib/analytics";
import { FALLBACK_IMAGE, photoOf, rupees } from "@/app/lib/format";
import { duration } from "@/app/lib/traffic";
import { Bars, Card, Empty, Tile, Trend } from "./charts";

const PAGES = { "/": "Home", "/shop": "Shop", "/help": "Help", "/components/customerComponents/cart": "Cart", "/components/customerComponents/order": "Orders", "/components/customerComponents/payment": "Payments", "/components/customerComponents/profile": "Profile", "/components/customerComponents/wishlist": "Wishlist", "/components/authentication/login": "Sign in", "/components/authentication/signup": "Sign up", "/components/authentication/forgot-password": "Forgot password", "/components/authentication/reset-password": "Reset password", "/components/dashboard/customer": "Home, signed in" };
const visitsOf = (value) => `${value} ${value === 1 ? "visit" : "visits"}`;
const when = (value) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const cell = "border-b border-[var(--line)] py-3 pr-5 text-left align-top";
const right = `${cell} whitespace-nowrap`;

function Table({ label, heads, children }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="max-h-[30rem] overflow-auto">
      <table className="w-full text-[15px]">
        <thead><tr>{heads.map((name) => <th key={name} scope="col" className="sticky top-0 whitespace-nowrap border-b border-[var(--line)] bg-white py-2.5 pr-5 text-left font-semibold">{name}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

// How many visits a kind of source sent, for the two boxes in the dark header.
function Sent({ title, value, before, compare }) {
  return (
    <div className="rounded-2xl bg-[var(--sun)] p-5 text-[#111] sm:p-6">
      <p className="font-semibold">{title}</p>
      <p className="display mt-2 text-5xl sm:text-6xl">{value.toLocaleString("en-US")}</p>
      <p className="mt-2">{value === 1 ? "visit" : "visits"}{before === null ? "" : `, ${before} in the ${compare} before`}</p>
    </div>
  );
}

export default function VisitorsPanel({ products }) {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [metric, setMetric] = useState("visitors");
  const [term, setTerm] = useState("");

  const load = useCallback(async (quiet) => {
    if (!quiet) setFailed(false);
    try {
      setData((await axios.get("/api/visits", { params: { range } })).data);
    } catch {
      if (!quiet) setFailed(true);
    }
  }, [range]);
  useEffect(() => {
    load();
    // Keeps "on the site now" true while the page is open.
    const clock = setInterval(() => !document.hidden && load(true), 60000);
    return () => clearInterval(clock);
  }, [load]);

  if (failed) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center">
        <p role="alert" className="text-lg font-bold">The visitor figures didn't load.</p>
        <button type="button" onClick={() => load()} className="brand-button mt-4 h-11 rounded-full px-6 font-semibold">Try again</button>
      </div>
    );
  }
  if (!data) return <p role="status" className="rounded-2xl bg-white p-10 text-center">Loading visitor figures</p>;

  const { current, previous, search, ai } = data;
  const compare = RANGES[range][0];
  const nameOf = (path) => {
    const id = path.match(/^\/product\/.*?([a-f\d]{24})$/)?.[1];
    return PAGES[path] || products?.find((item) => String(item._id) === id)?.name || path;
  };
  const wanted = term.trim().toLowerCase();
  const accounts = data.accounts.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(wanted));

  // What search engines and AI tools can read about each product.
  const thin = (products || []).filter((item) => (item.description || "").trim().length < 80);
  const bare = (products || []).filter((item) => photoOf(item) === FALLBACK_IMAGE);
  const checks = [
    [thin, "has only a few words of description", "have only a few words of description", "Every product has a real description"],
    [bare, "has no photo", "have no photo", "Every product has a photo"],
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="admin-hero grid gap-8 rounded-3xl p-5 text-white sm:p-9 xl:grid-cols-[1.1fr_1fr] xl:items-end" style={{ "--tone": "#ffd21f" }}>
        <div className="min-w-0">
          <div role="group" aria-label="Period" className="no-scrollbar flex w-fit max-w-full overflow-x-auto rounded-full bg-white/10 p-1">
            {Object.entries(RANGES).map(([key, [label]]) => <button key={key} type="button" aria-pressed={range === key} onClick={() => setRange(key)} className={`h-10 shrink-0 whitespace-nowrap rounded-full px-4 font-semibold ${range === key ? "bg-[var(--sun)] text-[#111]" : "hover:bg-white/15"}`}>{label}</button>)}
          </div>
          <h2 className="mt-9 text-lg font-semibold text-white/85">{range === "all" ? "Visitors since counting began" : `Visitors in the last ${compare}`}</h2>
          <p className="display mt-1 text-6xl leading-none sm:text-7xl">{current.visitors.toLocaleString("en-US")}</p>
          <p className="mt-4 text-lg text-white/85"><strong className="text-white">{data.live}</strong> on the site now{current.visitors > 0 && <>, <strong className="text-white">{data.returning}</strong> came back after an earlier visit</>}</p>
          <p className="mt-1 text-white/85">{data.since ? `Counted since ${when(data.since)}. Your own visits are left out.` : "Counting starts with the next visitor to the live site. Your own visits are left out."}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Sent title="From Google and other search" value={search.now} before={search.before} compare={compare} />
          <Sent title="From ChatGPT and other AI" value={ai.now} before={ai.before} compare={compare} />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Tile label="Visits" value={current.visits.toLocaleString("en-US")} now={current.visits} before={previous?.visits} compare={compare} none="None" />
        <Tile label="Time per visit" value={duration(current.seconds)} now={current.seconds} before={previous?.seconds} compare={compare} none="None" />
        <Tile label="Pages per visit" value={current.pages.toFixed(1)} now={current.pages} before={previous?.pages} compare={compare} none="None" />
        <Tile label="New accounts" value={current.accounts.toLocaleString("en-US")} now={current.accounts} before={previous?.accounts} compare={compare} none="None" />
      </div>

      <Card
        title={metric === "visitors" ? "Visitors over time" : "Visits over time"}
        action={
          <div role="group" aria-label="Show" className="flex rounded-full bg-[var(--surface-2)] p-1">
            {[["visitors", "Visitors"], ["visits", "Visits"]].map(([key, label]) => <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)} className={`h-10 rounded-full px-4 font-semibold ${metric === key ? "bg-[var(--ink)] text-white" : "hover:bg-[var(--line)]"}`}>{label}</button>)}
          </div>
        }
      >
        {current.visits ? <Trend data={data.trend} metric={metric} whole name={metric === "visitors" ? "Visitors" : "Visits"} show={(value) => (metric === "visits" ? visitsOf(value) : `${value} ${value === 1 ? "visitor" : "visitors"}`)} more={(point) => (metric === "visits" ? `${point.visitors} ${point.visitors === 1 ? "visitor" : "visitors"}` : visitsOf(point.visits))} /> : <Empty>No visits in this period yet.</Empty>}
      </Card>

      <Card title="Where visitors came from" note="With the accounts and orders each place led to">
        {data.sources.length ? (
          <Table label="Where visitors came from" heads={["Place", "Kind", "Visits", "Time per visit", "Accounts", "Orders", "Sales"]}>
            {data.sources.map((row) => (
              <tr key={row.key}>
                <th scope="row" className={`${cell} min-w-36 font-semibold [overflow-wrap:anywhere]`}>{row.name}</th>
                <td className={right}>{row.channel === "direct" ? "" : row.type}</td><td className={right}>{row.visits}</td><td className={right}>{duration(row.seconds)}</td><td className={right}>{row.accounts}</td><td className={right}>{row.orders}</td><td className={right}>{rupees(row.sales)}</td>
              </tr>
            ))}
          </Table>
        ) : <Empty>This fills up as people visit.</Empty>}
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Who reads your site" note="Search engines and AI tools must read it before they can recommend it">
          {data.readers.length ? (
            <Table label="Search engines and AI tools that read the site" heads={["Reader", "Kind", "Pages read", "Last read"]}>
              {data.readers.map((row) => <tr key={row.key}><th scope="row" className={`${cell} font-semibold`}>{row.about}</th><td className={right}>{row.kind === "ai" ? "AI tool" : "Search engine"}</td><td className={right}>{row.count}</td><td className={right}>{when(row.last)}</td></tr>)}
            </Table>
          ) : <Empty>None has read the site in this period.</Empty>}
        </Card>
        <Card title="What to improve for Google and AI">
          <ul className="flex flex-col gap-5">
            {products && checks.map(([list, one, many, good]) => (
              <li key={good}>
                {list.length ? (
                  <>
                    <p className="font-semibold">{list.length} of {products.length} products {list.length === 1 ? one : many}</p>
                    <p className="mt-1 text-[var(--ink-soft)] [overflow-wrap:anywhere]">{list.slice(0, 4).map((item) => item.name).join(", ")}{list.length > 4 && ` and ${list.length - 4} more`}</p>
                  </>
                ) : <p className="flex items-center gap-2 font-semibold"><FiCheck aria-hidden="true" className="text-xl text-[#0a7a3f]" />{good}</p>}
              </li>
            ))}
            <li className="border-t border-[var(--line)] pt-5">
              <p>Your place in Google and the words people searched for are only shown in Google Search Console.</p>
              <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">Open Search Console<FiExternalLink aria-hidden="true" /></a>
            </li>
          </ul>
        </Card>

        <Card title="Most opened pages">
          {data.pages.length ? (
            <Table label="Most opened pages" heads={["Page", "Opened", "First page", "Time"]}>
              {data.pages.map((row) => <tr key={row.key}><th scope="row" className={`${cell} font-semibold [overflow-wrap:anywhere]`}>{nameOf(row.path)}</th><td className={right}>{row.count}</td><td className={right}>{row.first}</td><td className={right}>{duration(row.seconds)}</td></tr>)}
            </Table>
          ) : <Empty>No pages opened in this period yet.</Empty>}
        </Card>
        <Card title="Devices and towns">
          {data.devices.length ? (
            <div className="flex flex-col gap-8">
              <Bars rows={data.devices} value={(row) => row.count} show={visitsOf} />
              {data.cities.length > 0 && <Bars rows={data.cities} value={(row) => row.count} show={visitsOf} limit={5} />}
            </div>
          ) : <Empty>No visits in this period yet.</Empty>}
        </Card>
      </div>

      <Card
        title={`Customer accounts: ${data.accounts.length}`}
        note="Newest first. Visits and time cover everything counted so far."
        action={data.accounts.length > 5 && <input type="search" aria-label="Find an account" placeholder="Name or email" value={term} onChange={(event) => setTerm(event.target.value)} className="h-11 w-full rounded-full border border-[#8a8a86] px-4 text-base sm:w-64" />}
      >
        {accounts.length ? (
          <Table label="Customer accounts" heads={["Customer", "Joined", "Came from", "Visits", "Time spent", "Orders", "Last visit"]}>
            {accounts.map((user) => (
              <tr key={user.id}>
                <th scope="row" className={`${cell} min-w-48 font-semibold [overflow-wrap:anywhere]`}>{user.name}<span className="block font-normal text-[var(--ink-soft)]">{user.email}</span></th>
                <td className={right}>{when(user.joined)}</td><td className={right}>{user.source || "Not known"}</td><td className={right}>{user.visits}</td><td className={right}>{duration(user.seconds)}</td><td className={right}>{user.orders}</td><td className={right}>{user.last ? when(user.last) : "None counted"}</td>
              </tr>
            ))}
          </Table>
        ) : <Empty>{data.accounts.length ? "No account matches." : "No accounts yet."}</Empty>}
      </Card>
    </div>
  );
}
