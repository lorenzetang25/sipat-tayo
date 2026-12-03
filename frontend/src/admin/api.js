export async function adminRequest(path, method = "GET", body, signal) {
  let response;
  try {
    response = await fetch("/api/admin/" + path, {
      method, signal,
      ...(body === undefined ? {} : {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      })
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Cannot connect to the admin server.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw Object.assign(new Error(result?.error ?? "Admin server unavailable."), { status: response.status });
  return result;
}
