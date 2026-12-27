// The engine, and the two faces that signs in the streets are painted with. Nothing on
// the page itself is set in them, so nobody else would ask for them.
async function engine(...how) {
  const faces = ['900 40px Barlow', 'italic 900 40px Barlow'].map((face) => document.fonts.load(face).catch(() => {}))
  const [{ createRenderer }] = await Promise.all([import('./render.js'), ...faces])
  return createRenderer(...how)
}

// Sets up a place behind the start screen while somebody is still choosing. There is
// room for one place at a time, so whoever asks last gets the stage, and work on an
// earlier wish is called off.
export function backstage({ canvas, lost, report = () => {}, create = engine }) {
  let render = null,
    course = null,
    stop = new AbortController(),
    queue = Promise.resolve(),
    waiting = 0,
    reached = 0
  async function open() {
    render ??= await create(canvas(), {
      onLost() {
        render?.dispose()
        render = course = null
        lost()
      },
    })
    return render
  }
  return {
    get render() {
      return render
    },
    // The place that stands here, or is being set up.
    get course() {
      return course
    },
    // Resolves with the renderer when `race` can be drawn without a stutter. The
    // race says which place, and what else is needed to show it.
    want(race, options) {
      if (course !== race.course) {
        stop.abort()
        stop = new AbortController()
        course = race.course
        report((reached = 0))
      } else if (!waiting) reached = 0
      const { signal } = stop
      // Pressing start asks for the same place once more, which must not set anything back.
      const tell = (share) => {
        if (share > reached && !signal.aborted) report((reached = share))
      }
      // The shares are those of the time each part takes on a first visit.
      const work = async () => {
        signal.throwIfAborted()
        const stage = render ?? (await open())
        signal.throwIfAborted()
        tell(0.1)
        await stage.setCourse(race.course, signal, (share) => tell(0.1 + 0.3 * share))
        await stage.prepare(race, options, (share) => tell(0.4 + 0.6 * share))
        signal.throwIfAborted()
        tell(1)
        return stage
      }
      // Whatever became of the work before, this one has its turn after it.
      const mine = queue.then(work, work)
      queue = mine
      waiting++
      // Whoever waits for it hears of a failure, and nobody else needs to.
      mine
        .catch(() => {
          // Asked for again, it starts from the beginning.
          if (queue === mine && course === race.course) course = null
        })
        .finally(() => waiting--)
      return mine
    },
  }
}
