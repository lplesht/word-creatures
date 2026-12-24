export const artUrl = (name: string) => `${import.meta.env.BASE_URL}art/${name}.png`;

/** An illustration from public/art. Word pictures are named after the word's id. */
export function Pic({ name, class: cls = '' }: { name: string; class?: string }) {
  return <img class={`pic ${cls}`} src={artUrl(name)} alt="" draggable={false} />;
}
