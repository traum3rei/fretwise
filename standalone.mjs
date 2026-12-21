import { build } from "vite";
import { writeFileSync } from "node:fs";
const result = await build({
  logLevel: "error",
  define: {
    "import.meta.env.VITE_SUPABASE_URL": '""',
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": '""',
  },
  build: {
    cssCodeSplit: false,
    cssMinify: false,
    write: false,
    rolldownOptions: { output: { codeSplitting: false, format: "iife" } },
  },
});
const files = result.output;
const css = files.find((f) => f.fileName.endsWith(".css")).source;
const js = files
  .find((f) => f.isEntry)
  .code.replaceAll("</script", "<\\/script");
writeFileSync(
  "Fretwise.html",
  '<!doctype html><meta charset="utf-8"><title>Fretwise</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}' +
    css +
    '</style><div id="root"></div><script>' +
    js +
    "</script>",
);
