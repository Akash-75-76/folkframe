import { Studio } from "@/components/Studio";

export default function Page() {
  return (
    <>
      <header>
        <p className="brand">FolkFrame</p>
        <a href="https://github.com/Akash-75-76/folkframe">Code on GitHub</a>
      </header>
      <main>
        <div className="intro">
          <h1>Turn your photo into Indian folk art</h1>
          <p>The painting happens inside your browser. Your photo is never uploaded.</p>
        </div>
        <Studio />
        <section className="how">
          <h2>How it paints</h2>
          <p>
            A neural network reads your photo and notes its shapes. It reads the style picture and notes how its
            colours and lines are spread. The method, called AdaIN, gives your photo&apos;s shapes the style&apos;s spread, and a second
            network turns that back into a picture. Because only a few numbers describe a style, two styles can be mixed with one slider.
          </p>
          <p>
            The network is a ready-made one from <a href="https://github.com/naoto0804/pytorch-AdaIN">pytorch-AdaIN</a> (MIT licence), based on the{" "}
            <a href="https://arxiv.org/abs/1703.06868">2017 paper by Huang and Belongie</a>. I converted it to run in the browser and built the mixing, colour
            and folk-art parts around it. The style pictures are drawn by code and inspired by each tradition; they are not works by folk artists.
          </p>
        </section>
      </main>
      <footer>
        Built by <a href="https://akash-deshmukh.vercel.app">Akash Deshmukh</a>
      </footer>
    </>
  );
}
