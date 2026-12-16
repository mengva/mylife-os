export function resolveApiBaseUrl(apiUrl, apiBaseUrl) {
  return apiUrl || apiBaseUrl || "http://localhost:8001";
}
