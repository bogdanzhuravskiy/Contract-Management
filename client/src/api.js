export const request = async (method, path, body) => {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Сервер недоступний");
  }

  if (response.status === 401) {
    window.location.replace("/login");
    return new Promise(() => {});
  }
  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.message || "Сервер недоступний");
  }
  return data;
};

// Пошук варіантів для випадаючого списку
export const searchOptions = (path, params, toOption) => async (search) => {
  const { items, total } = await request("GET", `${path}?${new URLSearchParams({ ...params, search })}`);
  return { options: items.map(toOption), hasMore: total > items.length };
};
