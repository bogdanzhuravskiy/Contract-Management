import { redirect } from "react-router-dom";
import { request } from "./api";
import { today } from "./utils";

const loadPage = (path, url, fixedParams = {}) => {
  const params = new URL(url).searchParams;
  Object.entries(fixedParams).forEach(([name, value]) => params.set(name, value));
  return request("GET", `${path}?${params}`);
};

export const loadUser = async () => {
  const { user } = await request("GET", "/auth");
  return user || redirect("/login");
};

export const loadLogin = async () => {
  const { user, isFirstRun, isReplaced } = await request("GET", "/auth");
  return user ? redirect("/") : { isFirstRun, isReplaced };
};

export const loadDashboard = () => request("GET", "/dashboard");

export const loadList =
  (path) =>
  ({ request: { url } }) =>
    loadPage(path, url);

export const loadClient = async ({ params: { id }, request: { url } }) => {
  const [client, contracts] = await Promise.all([
    request("GET", `/clients/${id}`),
    loadPage("/contracts", url, { clientId: id }),
  ]);
  return { client, contracts };
};

// Без параметрів акт складається з початку року до сьогодні
export const loadAct = async ({ params: { id }, request: { url } }) => {
  const params = new URL(url).searchParams;
  const to = params.get("to") || today();
  const from = params.get("from") || `${today().slice(0, 4)}-01-01`;
  const [client, act] = await Promise.all([
    request("GET", `/clients/${id}`),
    from <= to ? request("GET", `/clients/${id}/act?${new URLSearchParams({ from, to })}`) : null,
  ]);
  return { client, act, from, to };
};

export const loadContract = async ({ params: { id }, request: { url } }) => {
  const [contract, payments] = await Promise.all([
    request("GET", `/contracts/${id}`),
    loadPage("/payments", url, { contractId: id }),
  ]);
  return { contract, payments };
};
