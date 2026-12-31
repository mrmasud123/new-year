# New Year Surprise 2027

A personal, interactive New Year gift in the form of a website. Stars gather into "2027", a midnight message types itself out in 3D, a full-screen video plays, fireworks over a bridge turn into a photo, and then a reply form appears that sends the answers to you. Sending it unwraps a 3D bar of chocolate that can be turned around and eaten piece by piece. Below it are a letter and a gift box to open.

It is fully static: HTML, Tailwind CSS 4, vanilla JavaScript, GSAP, Three.js and Canvas, built with Vite and hosted on Netlify. Replies are saved to a Supabase table; there is no server to run.

## Make it yours

Everything personal is in **`src/js/config.js`**.

| Setting | What it changes |
| --- | --- |
| `recipientName` | Their name, in the opening and the letter. Leave empty to skip it. |
| `senderName` | Your name, signed under the letter. Leave empty to skip it. |
| `scrollHint` | What the little waving character says. |
| `greeting` | The line shown under the stars during the opening. |
| `photoGreeting` | The gold words over the full-page photo. |
| `message` | The letter. Wrap words in `*asterisks*` to make them glow. |
| `gift` | The hidden message inside the box. |
| `music` | Your own track, or the built-in music box. |
| `story.lines` | The message typed out in 3D after the opening. |
| `supabase` | Where replies are saved. See below. |
| `footer` | The last line on the page. |

### Photo

The full-page photo after the video is `public/images/portrait.jpg`. Replace that file to change it, and update its `alt` in `index.html`. If the face sits elsewhere in the new picture, adjust `object-position` on `#portrait-image` in `src/input.css`.

The falling petals and hearts are 3D models rendered in Blender; `blender/petals.py` makes the frames that are packed into `public/effects/petals.webp`.

### Language

The whole site is in Bangla, set in Noto Sans Bengali. Personal text is in `src/js/config.js`; section headings and form labels are in `index.html`. Text can be in any language.

### Music

With `music.src` empty, the site plays a soft music box generated in the browser. To use a song, put it in `public/audio/` and set `src: '/audio/our-song.mp3'`. Music never starts by itself; the visitor has to press the button.

### Video

The video is in `public/video/`, in two cuts: upright (9:16) for phones and wide (16:9) for laptops. To use another one, put it there and change `data-portrait` and `data-landscape` on `#film-video` in `index.html`. Both can point to the same file.

### Link preview

`public/images/share.jpg` (1200 x 630) is the picture shown when the link is shared on WhatsApp or Messenger. The preview text is in the `<head>` of `index.html`.

## Connect Supabase to receive replies

**The reply form shows an error until this is done.** It takes a few minutes and works on the free plan.

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor > New query**, paste everything from `supabase/setup.sql`, and press **Run**.
3. Open **Connect** (or **Project Settings > API Keys**) and copy the **Project URL** and the **publishable** key. The older **anon** key works too.
4. Paste both into `supabase` in `src/js/config.js`.
5. Send yourself a test reply, then open **Table Editor > new_year_responses** in Supabase to read it.

The URL and publishable key are meant to be public. The table only lets visitors add a reply, never read one. A **secret** or **service_role** key is different: it opens everything, so never put it in this project. The site refuses to build if you do.

If sending fails, the visitor sees an error and keeps what they wrote. The reason is in the browser console: status 401 means a wrong key, and 404 means the SQL hasn't been run. Supabase pauses free projects that sit unused, so open your dashboard shortly before you share the link.

## See which parts were visited

1. In Supabase, open **SQL Editor > New query**, paste everything from `supabase/visits.sql`, and press **Run**.
2. After a visit, open **Table Editor > visit_summary**. Each row is one visit, with true or false for every part. `visit_logs` holds the same entries with the exact time of each.

| Column | True when they |
| --- | --- |
| `site_opened` | opened the link |
| `surprise_opened` | pressed the first button |
| `message_seen` | saw the typed message to its end |
| `video_started` | started the video |
| `video_finished` | watched the video to its end |
| `photo_seen` | saw the full-page photo |
| `form_seen` | reached the reply form |
| `reply_sent` | sent a reply |
| `letter_read` | stopped at the end of the letter |
| `gift_seen` | reached the gift box |
| `gift_opened` | opened the gift box |

Opening the link again starts a new row, and so do your own visits, including those from `npm run dev`. Delete your test rows from `visit_logs` before sharing the link. Only a random id, the part and the time are stored. If logging fails, the visitor notices nothing.

## Run it locally

Needs Node.js 22.12 or newer.

```bash
npm install
npm run dev      # development server, prints a local address
npm run build    # production files in dist/
npm run preview  # serve the production build
```

### Try it on your phone

```bash
npm run dev:phone
```

Open the `Network` address it prints on a phone connected to the same Wi-Fi. Anyone on that Wi-Fi can open it while the command is running.

## Deploy to Netlify

1. Push this folder to a GitHub repository, with `package.json` at the top level.

   ```bash
   git init
   git add .
   git commit -m "New Year surprise"
   git branch -M main
   git remote add origin <your-repository-url>
   git push -u origin main
   ```

   If the repository will hold private photos or messages, make it private.

2. In Netlify, choose to add a new project from an existing repository and pick this one. The build settings come from `netlify.toml` (`npm run build`, publishing `dist`).

## Where things are

```
index.html            Page structure and the form
src/input.css         Tailwind theme and the few custom styles
src/js/
  config.js           Everything personal
  main.js             Starts everything
  content.js          Puts the config on the page
  story.js            3D typewriter message, video, form entrance
  animations.js       Opening, scroll effects, gift box, cursor
  sky.js              Stars and the "2027" constellation
  fireworks.js        Fireworks, confetti, hearts, sparkles
  audio.js            Music button and built-in music box
  fireshow.js         Fireworks whose last sparks become the photo
  portrait.js         Full-page 3D photo and falling petals
  form.js             Validation and sending
  chocolate.js        3D chocolate bar shown after a reply (loaded only then)
  supabase.js         Adds a row to a Supabase table
  visits.js           Logs which parts were visited
  navigation.js       Menu and back-to-top
  utils.js            Small shared helpers
supabase/setup.sql    Creates the replies table
supabase/visits.sql   Creates the visit log and its summary
public/               Images, audio, video and favicon, copied as they are
```

## Good to know

- Nothing checks the clock, so share the link after midnight.
- Visitors who ask their device for reduced motion get a calm version with everything still readable.
- The page is public to anyone who has the link.
