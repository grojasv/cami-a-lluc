// Every text the app may say, for the recording tool (kit/tools/speech.mjs). A text that is not here is read by the phone's voice.
// lines(vars) is every line of data/lines.json; a line with {name} is said once per name given.
export default function phrases({ json, lines }) {
  // The town lines: once per stop Petja can reach (every stop but the start). Town names are never translated.
  const towns = json('data/route.json').stops.filter((s) => s.n > 0).map((s) => s.name);
  return lines({ name: { es: towns, ca: towns, en: towns } });
}
