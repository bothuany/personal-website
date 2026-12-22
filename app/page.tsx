import Chip from "@/components/chip";
import { ascii, contact, hero, insilode, site, stack, tag } from "@/content/site";

export default function Page() {
  return (
    <>
      <Chip />
      <header className="bar">
        <a href="#top" aria-label="RBD, back to top">RBD</a>
        <a href={`mailto:${site.email}`}>Email me</a>
      </header>
      <main id="top">
        <section className="hero" data-scene>
          <div className="pin">
            <h1 data-depth="0.12">
              <b>{site.name}</b> <span>{hero.rest}</span>
            </h1>
            <p data-depth="0.3">{hero.text}</p>
          </div>
        </section>

        <section className="tag" data-scene>
          <div className="pin">
            <h2 data-depth="0.12">{tag.title}</h2>
            <p data-depth="0.3">{tag.text}</p>
          </div>
        </section>

        <section className="stack" data-scene>
          <div className="pin">
            <h2 data-depth="0.12">{stack.title}</h2>
            <ol>
              {stack.layers.map((l) => (
                <li key={l.place} data-layer>
                  <h3>{l.place}</h3>
                  <span>{l.when}</span>
                  <p>{l.what}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="insilode" data-scene>
          <div className="pin">
            <h2 data-depth="0.12">{insilode.title}</h2>
            <p data-depth="0.3">{insilode.text}</p>
          </div>
        </section>

        <section className="ascii" data-scene>
          <div className="pin">
            <h2 data-depth="0.12">{ascii.title}</h2>
            <p data-depth="0.25">{ascii.text}</p>
          </div>
        </section>

        <section className="contact" data-scene>
          <div className="pin">
            <h2 data-depth="0.12">{contact.title}</h2>
            <p data-depth="0.25"><a className="mail" href={`mailto:${site.email}`}>{site.email}</a></p>
            <p className="links" data-depth="0.35">
              {site.links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
