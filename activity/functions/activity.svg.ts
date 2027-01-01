export const onRequest: PagesFunction = async () => {
  const response = await fetch("https://github-contributions-api.jogruber.de/v4/omkhalane?y=last");
  if (!response.ok) return new Response("Contribution data unavailable", { status: 502 });
  const payload = await response.json() as { contributions?: Array<{ date: string; count: number }> };
  const contributions = payload.contributions ?? [];
  const counts = new Map(contributions.map(day => [day.date, day.count]));
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 364);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());
  const cells: string[] = [];
  const colors = ["#242321", "#0e4429", "#006d32", "#26a641", "#39d353"];
  let total = 0;
  let active = 0;
  for (let week = 0; week < 53; week++) {
    for (let weekday = 0; weekday < 7; weekday++) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + week * 7 + weekday);
      if (date > end) continue;
      const key = date.toISOString().slice(0, 10);
      const count = counts.get(key) ?? 0;
      total += count;
      if (count) active++;
      const level = count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4;
      const x = 44 + week * 14;
      const y = 31 + weekday * 14;
      cells.push(`<rect x="${x}" y="${y}" width="10" height="10" rx="2" fill="${colors[level]}"><title>${key}: ${count} contributions</title></rect>`);
    }
  }
  const months: string[] = [];
  let previous = "";
  for (let week = 0; week < 53; week++) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + week * 7);
    const label = date.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    if (label !== previous) {
      months.push(`<text x="${44 + week * 14}" y="20" fill="#8b949e" font-size="10">${label}</text>`);
      previous = label;
    }
  }
  const body = `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="150" viewBox="0 0 820 150"><rect width="820" height="150" rx="12" fill="#0d1117"/><text x="16" y="18" fill="#e6edf3" font-size="12" font-weight="600">GitHub contributions · ${total.toLocaleString()} total · ${active} active days</text>${months.join("")}${cells.join("")}<text x="44" y="145" fill="#8b949e" font-size="10">Less</text>${colors.map((color, i) => `<rect x="${77 + i * 14}" y="136" width="10" height="10" rx="2" fill="${color}"/>`).join("")}<text x="156" y="145" fill="#8b949e" font-size="10">More</text></svg>`;
  return new Response(body, { headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=3600", "Access-Control-Allow-Origin": "*" } });
};
