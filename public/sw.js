const cache = "fretwise-static-1";
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method === "GET" &&
    url.origin === location.origin &&
    url.pathname.startsWith("/assets/")
  ) {
    event.respondWith(
      caches.open(cache).then(async (c) => {
        const hit = await c.match(event.request);
        if (hit) return hit;
        const response = await fetch(event.request);
        if (response.ok) await c.put(event.request, response.clone());
        return response;
      }),
    );
  }
});
