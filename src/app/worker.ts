const fetch = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);

  if (url.pathname !== "/api/wb/cards/v4/detail") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405, headers: { Allow: "GET, HEAD" } },
    );
  }

  const upstreamUrl = new URL("https://card.wb.ru/cards/v4/detail");
  upstreamUrl.search = url.search;

  try {
    const response = await globalThis.fetch(upstreamUrl, {
      method: request.method,
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });

    return new Response(response.body, {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error(
      JSON.stringify({
        message: "Wildberries card request failed",
        errorName: error instanceof Error ? error.name : "UnknownError",
        error: error instanceof Error ? error.message : "Unknown error",
      }),
    );
    return Response.json({ error: "Не удалось получить карточку" }, { status: 502 });
  }
};

export default { fetch } satisfies ExportedHandler;
