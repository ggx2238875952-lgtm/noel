// Usage: node build.mjs output.html
import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const font = readFileSync(
  new URL("GreatVibes-Regular.ttf", import.meta.url),
).toString("base64");
const css = read("style.css").replace(
  "GreatVibes-Regular.ttf",
  "data:font/ttf;base64," + font,
);
const page = read("index.html")
  .replace(
    /<link rel="stylesheet" href="style.css"\s*\/?>/,
    () => "<style>" + css + "</style>\n<!--\n" + read("OFL.txt") + "\n-->",
  )
  .replace(
    /<script src="([a-z]+\.js)"><\/script>/g,
    (_, file) => "<script>\n" + read(file) + "\n</script>",
  );
const audio = process.argv[3]
  ? readFileSync(process.argv[3]).toString("base64")
  : "";
writeFileSync(
  process.argv[2] || "offline.html",
  audio
    ? page.replace(
        "<body>",
        () =>
          '<body><audio loop preload="auto" id="localTrack" src="data:audio/mpeg;base64,' +
          audio +
          '"></audio>',
      )
    : page,
);
